begin;
-- Deliberate hard release lock. A later reviewed migration must replace this trigger.
create function hf_private.release_blocked() returns trigger language plpgsql set search_path='' as $$ begin raise exception 'HF-08.02 publication and professional evidence disabled' using errcode='42501'; end $$;
create trigger hf_no_publication before insert on hf_private.publications for each row execute function hf_private.release_blocked();
create trigger hf_no_practice before insert on hf_private.practice_sessions for each row execute function hf_private.release_blocked();
create trigger hf_no_observation before insert on hf_private.practice_observations for each row execute function hf_private.release_blocked();
create trigger hf_no_graduation before insert on hf_private.graduations for each row execute function hf_private.release_blocked();
create function hf_private.check_review() returns trigger language plpgsql set search_path='' as $$
begin
 if not exists(select 1 from hf_private.staff s where s.user_id=new.reviewer and s.scope=new.scope) or exists(select 1 from hf_private.protocol_versions v where v.id=new.version_id and v.author_id=new.reviewer) then raise exception 'independent reviewer with required scope needed' using errcode='42501'; end if; return new;
end $$;
create trigger hf_review_scope before insert on hf_private.reviews for each row execute function hf_private.check_review();
revoke execute on function hf_private.release_blocked(),hf_private.check_review() from public,anon,authenticated;
-- Staff scope is provisioned manually only after qualification/identity verification.
create function hf_private.require_staff(p_scope text) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=hf_private.actor(); begin
 perform 1 from hf_private.staff where user_id=u and scope=p_scope for share;
 if not found then raise exception 'staff scope required' using errcode='42501'; end if; return u;
end $$;
create function hf_private.draft_protocol(p_exercise text,p_version text,p_payload jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=hf_private.require_staff('author'); v uuid; begin
 if p_version is null or length(p_version) not between 1 and 40 or p_payload is null or jsonb_typeof(p_payload)<>'object' or octet_length(p_payload::text)>262144 then raise exception 'invalid draft' using errcode='22023'; end if;
 insert into hf_private.protocol_versions(exercise_id,version,author_id,payload,content_sha256) values(p_exercise,p_version,u,p_payload,encode(sha256(convert_to(p_payload::text,'UTF8')),'hex')) returning id into v;
 -- Conservative default; review scope cannot be relaxed by the client.
 insert into hf_private.required_reviews select v,s from unnest(array['evidence','trainer','vet','behavior','instructional','media','localization']) s;
 insert into hf_private.audit_log(actor,action,object_id) values(u,'draft',v::text); return v;
end $$;
create function hf_private.record_review(p_version uuid,p_scope text,p_verdict text,p_rationale text) returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=hf_private.require_staff(p_scope); begin
 if p_rationale is null or length(p_rationale) not between 1 and 12000 then raise exception 'review rationale required' using errcode='22023'; end if;
 insert into hf_private.reviews(version_id,scope,reviewer,verdict,rationale) values(p_version,p_scope,u,p_verdict,p_rationale);
 insert into hf_private.audit_log(actor,action,object_id) values(u,'review',p_version::text); return true;
end $$;
create function hf_private.withdraw_version(p_version uuid,p_reason text) returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=hf_private.require_staff('publisher'); begin
 if p_reason is null or length(trim(p_reason)) not between 1 and 12000 then raise exception 'reason required' using errcode='22023'; end if;
 insert into hf_private.withdrawals(version_id,actor,reason) values(p_version,u,p_reason) on conflict(version_id) do nothing;
 if found then insert into hf_private.audit_log(actor,action,object_id) values(u,'withdraw',p_version::text); end if; return true;
end $$;
revoke execute on function hf_private.require_staff(text) from public,anon,authenticated;
revoke execute on function hf_private.draft_protocol(text,text,jsonb) from public,anon,authenticated;
grant execute on function hf_private.draft_protocol(text,text,jsonb) to authenticated;
create function public.hf_draft_protocol(p_exercise text,p_version text,p_payload jsonb) returns uuid language sql security invoker set search_path='' as $$ select hf_private.draft_protocol(p_exercise,p_version,p_payload) $$;
revoke all on function public.hf_draft_protocol(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.hf_draft_protocol(text,text,jsonb) to authenticated;
revoke execute on function hf_private.record_review(uuid,text,text,text) from public,anon,authenticated;
grant execute on function hf_private.record_review(uuid,text,text,text) to authenticated;
create function public.hf_record_review(p_version uuid,p_scope text,p_verdict text,p_rationale text) returns boolean language sql security invoker set search_path='' as $$ select hf_private.record_review(p_version,p_scope,p_verdict,p_rationale) $$;
revoke all on function public.hf_record_review(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.hf_record_review(uuid,text,text,text) to authenticated;
revoke execute on function hf_private.withdraw_version(uuid,text) from public,anon,authenticated;
grant execute on function hf_private.withdraw_version(uuid,text) to authenticated;
create function public.hf_withdraw_version(p_version uuid,p_reason text) returns boolean language sql security invoker set search_path='' as $$ select hf_private.withdraw_version(p_version,p_reason) $$;
revoke all on function public.hf_withdraw_version(uuid,text) from public,anon,authenticated;
grant execute on function public.hf_withdraw_version(uuid,text) to authenticated;
create function public.hf_stage_identity() returns jsonb language sql stable security invoker set search_path='' as $$ select jsonb_build_object('application','HUMAN_FETCH','environment','isolated-hf-staging','schema','08.02-draft','publication_enabled',false) $$;
revoke all on function public.hf_stage_identity() from public,anon,authenticated;
grant execute on function public.hf_stage_identity() to anon,authenticated;
commit;
