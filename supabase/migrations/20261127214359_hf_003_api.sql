begin;
-- Internal privileged functions are in the non-exposed hf_private schema.
-- No user metadata claims are used to grant roles.
create function hf_private.identity() returns uuid language plpgsql stable security definer set search_path='' as $$
declare u uuid := auth.uid(); begin
 if u is null or coalesce(auth.jwt()->>'is_anonymous','false') <> 'false' or not exists(select 1 from auth.users where id=u) then raise exception 'authentication required' using errcode='42501'; end if;
 return u;
end $$;
create function hf_private.actor() returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid := hf_private.identity(); begin
 perform 1 from public.hf_accounts where user_id=u and active for share;
 if not found then raise exception 'active adult account required' using errcode='42501'; end if; return u;
end $$;
create function hf_private.is_self(p_user uuid) returns boolean language sql stable security definer set search_path='' as $$
 select p_user=auth.uid() and coalesce(auth.jwt()->>'is_anonymous','false')='false' and exists(select 1 from public.hf_accounts where user_id=p_user and active)
$$;
create function hf_private.is_member(p_household uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.hf_members m join public.hf_accounts a on a.user_id=m.user_id where m.household_id=p_household and m.user_id=auth.uid() and m.active and a.active) and coalesce(auth.jwt()->>'is_anonymous','false')='false'
$$;
create function hf_private.require_member(p_household uuid,p_owner boolean default false) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=hf_private.actor(); begin
 perform 1 from public.hf_members where household_id=p_household and user_id=u and active and (not p_owner or role='owner') for share;
 if not found then raise exception 'not authorized' using errcode='42501'; end if; return u;
end $$;
create function hf_private.dog_house(p_dog uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare h uuid; begin
 select household_id into h from public.hf_dogs where id=p_dog;
 if h is null then raise exception 'not authorized' using errcode='42501'; end if;
 perform hf_private.require_member(h); return h;
end $$;
create function hf_private.enroll(p_adult boolean,p_language text) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=hf_private.identity(); begin
 if p_adult is distinct from true or p_language is null or p_language not in ('en','ar') then raise exception 'adult attestation and language required' using errcode='22023'; end if;
 insert into public.hf_accounts(user_id,adult_attested_at,language) values(u,now(),p_language) on conflict(user_id) do nothing;
 perform hf_private.actor(); return u;
end $$;
create function hf_private.create_household(p_label text) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=hf_private.actor(); h uuid; begin
 insert into public.hf_households(label) values(trim(p_label)) returning id into h;
 insert into public.hf_members values(h,u,'owner',true); return h;
end $$;
create function hf_private.invite(p_household uuid,p_target uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=hf_private.require_member(p_household,true); i uuid; begin
 perform 1 from public.hf_households where id=p_household for update;
 if p_target=u or not exists(select 1 from public.hf_accounts where user_id=p_target and active) then raise exception 'invite unavailable' using errcode='22023'; end if;
 insert into public.hf_invites(household_id,target_id,issued_by) values(p_household,p_target,u) returning id into i; return i;
end $$;
create function hf_private.accept_invite(p_invite uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=hf_private.actor(); i public.hf_invites%rowtype; begin
 select * into i from public.hf_invites where id=p_invite and target_id=u;
 if not found then raise exception 'invite unavailable' using errcode='42501'; end if;
 perform 1 from public.hf_households where id=i.household_id for update;
 select * into i from public.hf_invites where id=p_invite and target_id=u and accepted_at is null and revoked_at is null and expires_at>now() for update;
 if not found then raise exception 'invite unavailable' using errcode='42501'; end if;
 if not exists(select 1 from public.hf_members m join public.hf_accounts a on a.user_id=m.user_id where m.household_id=i.household_id and m.user_id=i.issued_by and m.active and m.role='owner' and a.active) then raise exception 'invite unavailable' using errcode='42501'; end if;
 insert into public.hf_members values(i.household_id,u,'member',true) on conflict(household_id,user_id) do update set active=true where public.hf_members.role='member';
 update public.hf_invites set accepted_at=now() where id=i.id; return i.household_id;
end $$;
create function hf_private.revoke_member(p_household uuid,p_target uuid) returns boolean language plpgsql security definer set search_path='' as $$
begin
 perform hf_private.require_member(p_household,true);
 perform 1 from public.hf_households where id=p_household for update;
 update public.hf_members set active=false where household_id=p_household and user_id=p_target and role='member';
 update public.hf_invites set revoked_at=now() where household_id=p_household and target_id=p_target and accepted_at is null and revoked_at is null;
 return true;
end $$;
create function hf_private.appearance(p_preset text,p_appearance jsonb) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare r jsonb; k text; v text; spec jsonb := '{"size":["small","medium","large"],"body":["compact","regular","long"],"depth":["slim","regular","deep"],"legs":["short","regular","long"],"muzzle":["short","regular","long"],"ears":["upright","semi","drop","asymmetric"],"tail":["short","straight","plume","curl"],"tailLength":["short","regular","long"],"coat":["smooth","medium","long","curly"],"markings":["none","chest","saddle","mask","points"]}'; begin
 select defaults into r from hf_private.breeds where id=case when p_preset='custom' then 'baladi' else p_preset end;
 if r is null or p_appearance is null or jsonb_typeof(p_appearance)<>'object' or octet_length(p_appearance::text)>4096 then raise exception 'invalid appearance' using errcode='22023'; end if;
 r:=r-'id'-'en'-'ar'-'family';
 for k in select jsonb_object_keys(spec) loop
  if p_appearance ? k then v:=p_appearance->>k; if v is null or not ((spec->k) ? v) then raise exception 'invalid morphology' using errcode='22023'; end if; r:=jsonb_set(r,array[k],to_jsonb(v),true); end if;
 end loop;
 foreach k in array array['base','secondary','eyes'] loop
  if p_appearance ? k then v:=p_appearance->>k; if v is null or v !~ '^#[0-9a-fA-F]{6}$' then raise exception 'invalid color' using errcode='22023'; end if; r:=jsonb_set(r,array[k],to_jsonb(v),true); end if;
 end loop;
 foreach k in array array['collar','tag','garment','head','frame'] loop
  if p_appearance ? k then v:=p_appearance->>k; if v is null or (v<>'' and not exists(select 1 from hf_private.cosmetics where id=v and slot=k)) then raise exception 'invalid cosmetic' using errcode='22023'; end if; r:=jsonb_set(r,array[k],to_jsonb(v),true); end if;
 end loop;
 if r->>'collar'='' then r:=jsonb_set(r,'{tag}','""'::jsonb); end if;
 return r;
end $$;
create function hf_private.create_dog(p_household uuid,p_name text,p_preset text,p_appearance jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare d uuid; begin
 perform hf_private.require_member(p_household);
 insert into public.hf_dogs(household_id,name,preset,appearance) values(p_household,trim(p_name),p_preset,hf_private.appearance(p_preset,p_appearance)) returning id into d;
 insert into public.hf_adventures(dog_id,household_id) values(d,p_household);
 insert into public.hf_chapter_progress(dog_id,household_id,chapter) select d,p_household,idx from hf_private.chapters;
 return d;
end $$;
create function hf_private.update_dog(p_dog uuid,p_revision bigint,p_name text,p_preset text,p_appearance jsonb) returns bigint language plpgsql security definer set search_path='' as $$
declare rev bigint; begin
 perform hf_private.dog_house(p_dog);
 update public.hf_dogs set name=trim(p_name),preset=p_preset,appearance=hf_private.appearance(p_preset,p_appearance),revision=revision+1 where id=p_dog and revision=p_revision returning revision into rev;
 if not found then raise exception 'stale dog revision' using errcode='40001'; end if; return rev;
end $$;
create function hf_private.add_note(p_dog uuid,p_note uuid,p_body text) returns uuid language plpgsql security definer set search_path='' as $$
declare h uuid:=hf_private.dog_house(p_dog); u uuid:=hf_private.actor(); begin
 insert into public.hf_journal(id,dog_id,household_id,author_id,body) values(p_note,p_dog,h,u,p_body) on conflict(id) do nothing;
 if not exists(select 1 from public.hf_journal where id=p_note and dog_id=p_dog and author_id=u and body=p_body) then raise exception 'note conflict' using errcode='22023'; end if; return p_note;
end $$;
create function hf_private.delete_note(p_dog uuid,p_note uuid) returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=hf_private.actor(); begin
 perform hf_private.dog_house(p_dog);
 delete from public.hf_journal where id=p_note and dog_id=p_dog and author_id=u; return found;
end $$;
create function hf_private.snapshot(p_dog uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare a public.hf_adventures%rowtype; begin
 perform hf_private.dog_house(p_dog); select * into strict a from public.hf_adventures where dog_id=p_dog for share;
 return jsonb_build_object('revision',a.revision,'state',jsonb_build_object('version',1,'chapter',a.chapter,'selector',a.selector,'last',a.last,'finished',a.finished,
 'clues',(select jsonb_agg(coalesce((select jsonb_agg(d.clue_id order by d.clue_id) from public.hf_discoveries d where d.dog_id=p_dog and d.chapter=c.idx),'[]'::jsonb) order by c.idx) from hf_private.chapters c),
 'routes',(select jsonb_agg(route order by chapter) from public.hf_chapter_progress where dog_id=p_dog),
 'attempts',(select jsonb_agg(attempts order by chapter) from public.hf_chapter_progress where dog_id=p_dog),
 'rewards',coalesce((select jsonb_agg(c.id order by c.idx) from public.hf_rewards r join hf_private.chapters c on c.idx=r.chapter where r.dog_id=p_dog),'[]'::jsonb)));
end $$;
create function hf_private.adventure_action(p_dog uuid,p_event uuid,p_revision bigint,p_type text,p_id text) returns jsonb language plpgsql security definer set search_path='' as $$
declare h uuid:=hf_private.dog_house(p_dog); u uuid:=hf_private.actor(); a public.hf_adventures%rowtype; opt hf_private.choices%rowtype; event hf_private.adventure_events%rowtype; req jsonb; solved boolean; begin
 if p_event is null or p_revision is null or p_type is null or p_type not in ('inspect','rotate','choose','next') or length(coalesce(p_id,''))>100 then raise exception 'invalid action' using errcode='22023'; end if;
 req:=jsonb_build_object('revision',p_revision,'type',p_type,'id',coalesce(p_id,''));
 select * into strict a from public.hf_adventures where dog_id=p_dog for update;
 select * into event from hf_private.adventure_events where dog_id=p_dog and event_id=p_event;
 if found then
  if event.actor<>u or event.request<>req then raise exception 'idempotency conflict' using errcode='22023'; end if;
  return hf_private.snapshot(p_dog);
 end if;
 if a.revision<>p_revision then raise exception 'stale adventure revision' using errcode='40001'; end if;
 select route is not null into solved from public.hf_chapter_progress where dog_id=p_dog and chapter=a.chapter;
 case p_type
 when 'inspect' then
  if not exists(select 1 from hf_private.clues where chapter=a.chapter and id=p_id) then raise exception 'unknown clue' using errcode='22023'; end if;
  insert into public.hf_discoveries values(p_dog,h,a.chapter,p_id) on conflict do nothing;
 when 'rotate' then
  if a.chapter<>1 or solved then raise exception 'selector unavailable' using errcode='22023'; end if;
  a.selector:=(a.selector+1)%3;
 when 'choose' then
  if solved or (select count(*) from public.hf_discoveries where dog_id=p_dog and chapter=a.chapter)<>(select count(*) from hf_private.clues where chapter=a.chapter) then raise exception 'choice unavailable' using errcode='22023'; end if;
  select * into opt from hf_private.choices where chapter=a.chapter and id=p_id;
  if not found then raise exception 'unknown choice' using errcode='22023'; end if;
  update public.hf_chapter_progress set attempts=attempts+1 where dog_id=p_dog and chapter=a.chapter;
  if opt.required_selector is not null and a.selector<>opt.required_selector then a.last:='wrong_selector';
  else a.last:=p_id;
   if opt.valid then
    update public.hf_chapter_progress set route=opt.route where dog_id=p_dog and chapter=a.chapter;
    insert into public.hf_rewards(dog_id,household_id,chapter) values(p_dog,h,a.chapter) on conflict do nothing;
    a.finished:=not exists(select 1 from public.hf_chapter_progress where dog_id=p_dog and route is null);
   end if;
  end if;
 when 'next' then
  if not solved or a.chapter>=3 then raise exception 'next unavailable' using errcode='22023'; end if;
  a.chapter:=a.chapter+1; a.last:=null;
 end case;
 update public.hf_adventures set chapter=a.chapter,selector=a.selector,last=a.last,finished=a.finished,revision=a.revision+1 where dog_id=p_dog;
 insert into hf_private.adventure_events(dog_id,event_id,actor,request,resulting_revision) values(p_dog,p_event,u,req,a.revision+1);
 return hf_private.snapshot(p_dog);
end $$;
-- Future eligibility evaluator is fail-closed for ALL current builds, including staff.
create function hf_private.practice_gate(p_exercise text,p_concern text) returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('allowed',false,'code',case p_concern when 'urgent' then 'URGENT' when 'medical' then 'VET' when 'behavior' then 'SPECIALIST' when 'uncertain' then 'POSTPONE' when 'none' then 'PUBLICATION_BLOCKED' else 'POSTPONE' end)
$$;
-- Exact version availability query for future release review. No runtime consumer can open practice.
create function hf_private.version_current(p_version uuid) returns boolean language sql stable security invoker set search_path='' as $$
 with recursive dependencies(id) as (select p_version union select d.target_version from hf_private.verified_dependencies d join dependencies t on t.id=d.source_version where d.kind in ('required','canonical'))
 select p_version is not null and not exists(select 1 from dependencies d where not exists(select 1 from hf_private.publications p where p.version_id=d.id and p.expires_at>now() and not exists(select 1 from hf_private.withdrawals w where w.version_id=p.version_id)))
$$;
create function hf_private.reject_change() returns trigger language plpgsql set search_path='' as $$ begin raise exception 'immutable history' using errcode='55000'; end $$;
create trigger hf_immutable_versions before update or delete on hf_private.protocol_versions for each row execute function hf_private.reject_change();
create trigger hf_immutable_reviews before update or delete on hf_private.reviews for each row execute function hf_private.reject_change();
create trigger hf_immutable_publications before update or delete on hf_private.publications for each row execute function hf_private.reject_change();
create trigger hf_immutable_withdrawals before update or delete on hf_private.withdrawals for each row execute function hf_private.reject_change();
create trigger hf_immutable_attempts before update or delete on hf_private.assessment_attempts for each row execute function hf_private.reject_change();
-- RLS read access only; writes must use bounded RPCs.
create policy hf_own_account on public.hf_accounts for select to authenticated using(hf_private.is_self(user_id));
create policy hf_house_read on public.hf_households for select to authenticated using(hf_private.is_member(id));
create policy hf_member_read on public.hf_members for select to authenticated using(hf_private.is_member(household_id));
create policy hf_invite_read on public.hf_invites for select to authenticated using(hf_private.is_self(target_id) or hf_private.is_self(issued_by));
create policy hf_exercise_metadata on public.hf_exercises for select to authenticated using(hf_private.is_self(auth.uid()));
create policy hf_dogs_read on public.hf_dogs for select to authenticated using(hf_private.is_member(household_id));
create policy hf_journal_read on public.hf_journal for select to authenticated using(hf_private.is_member(household_id));
create policy hf_adventures_read on public.hf_adventures for select to authenticated using(hf_private.is_member(household_id));
create policy hf_discoveries_read on public.hf_discoveries for select to authenticated using(hf_private.is_member(household_id));
create policy hf_chapter_progress_read on public.hf_chapter_progress for select to authenticated using(hf_private.is_member(household_id));
create policy hf_rewards_read on public.hf_rewards for select to authenticated using(hf_private.is_member(household_id));
grant select on public.hf_accounts,public.hf_households,public.hf_members,public.hf_invites,public.hf_exercises,public.hf_dogs,public.hf_journal,public.hf_adventures,public.hf_discoveries,public.hf_chapter_progress,public.hf_rewards to authenticated;
revoke execute on all functions in schema hf_private from public,anon,authenticated;
grant execute on function hf_private.enroll(boolean,text) to authenticated;
create function public.hf_enroll(p_adult boolean,p_language text) returns uuid language sql security invoker set search_path='' as $$ select hf_private.enroll(p_adult,p_language) $$;
revoke all on function public.hf_enroll(boolean,text) from public,anon,authenticated;
grant execute on function public.hf_enroll(boolean,text) to authenticated;
grant execute on function hf_private.create_household(text) to authenticated;
create function public.hf_create_household(p_label text) returns uuid language sql security invoker set search_path='' as $$ select hf_private.create_household(p_label) $$;
revoke all on function public.hf_create_household(text) from public,anon,authenticated;
grant execute on function public.hf_create_household(text) to authenticated;
grant execute on function hf_private.invite(uuid,uuid) to authenticated;
create function public.hf_invite(p_household uuid,p_target uuid) returns uuid language sql security invoker set search_path='' as $$ select hf_private.invite(p_household,p_target) $$;
revoke all on function public.hf_invite(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hf_invite(uuid,uuid) to authenticated;
grant execute on function hf_private.accept_invite(uuid) to authenticated;
create function public.hf_accept_invite(p_invite uuid) returns uuid language sql security invoker set search_path='' as $$ select hf_private.accept_invite(p_invite) $$;
revoke all on function public.hf_accept_invite(uuid) from public,anon,authenticated;
grant execute on function public.hf_accept_invite(uuid) to authenticated;
grant execute on function hf_private.revoke_member(uuid,uuid) to authenticated;
create function public.hf_revoke_member(p_household uuid,p_target uuid) returns boolean language sql security invoker set search_path='' as $$ select hf_private.revoke_member(p_household,p_target) $$;
revoke all on function public.hf_revoke_member(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hf_revoke_member(uuid,uuid) to authenticated;
grant execute on function hf_private.create_dog(uuid,text,text,jsonb) to authenticated;
create function public.hf_create_dog(p_household uuid,p_name text,p_preset text,p_appearance jsonb) returns uuid language sql security invoker set search_path='' as $$ select hf_private.create_dog(p_household,p_name,p_preset,p_appearance) $$;
revoke all on function public.hf_create_dog(uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.hf_create_dog(uuid,text,text,jsonb) to authenticated;
grant execute on function hf_private.update_dog(uuid,bigint,text,text,jsonb) to authenticated;
create function public.hf_update_dog(p_dog uuid,p_revision bigint,p_name text,p_preset text,p_appearance jsonb) returns bigint language sql security invoker set search_path='' as $$ select hf_private.update_dog(p_dog,p_revision,p_name,p_preset,p_appearance) $$;
revoke all on function public.hf_update_dog(uuid,bigint,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.hf_update_dog(uuid,bigint,text,text,jsonb) to authenticated;
grant execute on function hf_private.add_note(uuid,uuid,text) to authenticated;
create function public.hf_add_note(p_dog uuid,p_note uuid,p_body text) returns uuid language sql security invoker set search_path='' as $$ select hf_private.add_note(p_dog,p_note,p_body) $$;
revoke all on function public.hf_add_note(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.hf_add_note(uuid,uuid,text) to authenticated;
grant execute on function hf_private.delete_note(uuid,uuid) to authenticated;
create function public.hf_delete_note(p_dog uuid,p_note uuid) returns boolean language sql security invoker set search_path='' as $$ select hf_private.delete_note(p_dog,p_note) $$;
revoke all on function public.hf_delete_note(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hf_delete_note(uuid,uuid) to authenticated;
grant execute on function hf_private.snapshot(uuid) to authenticated;
create function public.hf_snapshot(p_dog uuid) returns jsonb language sql security invoker set search_path='' as $$ select hf_private.snapshot(p_dog) $$;
revoke all on function public.hf_snapshot(uuid) from public,anon,authenticated;
grant execute on function public.hf_snapshot(uuid) to authenticated;
grant execute on function hf_private.adventure_action(uuid,uuid,bigint,text,text) to authenticated;
create function public.hf_adventure_action(p_dog uuid,p_event uuid,p_revision bigint,p_type text,p_id text) returns jsonb language sql security invoker set search_path='' as $$ select hf_private.adventure_action(p_dog,p_event,p_revision,p_type,p_id) $$;
revoke all on function public.hf_adventure_action(uuid,uuid,bigint,text,text) from public,anon,authenticated;
grant execute on function public.hf_adventure_action(uuid,uuid,bigint,text,text) to authenticated;
grant execute on function hf_private.is_member(uuid),hf_private.is_self(uuid) to authenticated;
create function public.hf_practice_gate(p_exercise text,p_concern text) returns jsonb language sql stable security invoker set search_path='' as $$ select jsonb_build_object('allowed',false,'code',case p_concern when 'urgent' then 'URGENT' when 'medical' then 'VET' when 'behavior' then 'SPECIALIST' when 'uncertain' then 'POSTPONE' when 'none' then 'PUBLICATION_BLOCKED' else 'POSTPONE' end) $$;
revoke all on function public.hf_practice_gate(text,text) from public,anon,authenticated;
grant execute on function public.hf_practice_gate(text,text) to anon,authenticated;
commit;
