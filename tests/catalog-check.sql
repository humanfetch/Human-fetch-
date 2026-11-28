-- Run as database administrator on isolated staging after all four migrations.
-- No writes. Raises on failed inventory/privilege checks.
do $$ declare t record; begin
 if (select count(*) from hf_private.worlds)<>8 or (select count(*) from hf_private.topics)<>55 or (select count(*) from public.hf_exercises)<>152 or (select count(*) from hf_private.asset_slots)<>1216 or (select count(*) from hf_private.dependency_candidates)<>401 then raise exception 'inventory mismatch'; end if;
 if (select count(*) from hf_private.publications)<>0 or (select count(*) from hf_private.practice_sessions)<>0 or (select count(*) from hf_private.graduations)<>0 then raise exception 'release lock violation'; end if;
 for t in select n.nspname,c.relname,c.relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where c.relkind='r' and (n.nspname='hf_private' or (n.nspname='public' and left(c.relname,3)='hf_')) loop
  if not t.relrowsecurity then raise exception 'missing RLS: %',t.relname; end if;
  if has_table_privilege('authenticated',format('%I.%I',t.nspname,t.relname),'INSERT,UPDATE,DELETE,TRUNCATE,TRIGGER,REFERENCES') or has_table_privilege('anon',format('%I.%I',t.nspname,t.relname),'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,TRIGGER,REFERENCES') then raise exception 'unsafe grant: %',t.relname; end if;
  if t.nspname='hf_private' and has_table_privilege('authenticated',format('%I.%I',t.nspname,t.relname),'SELECT') then raise exception 'private read grant: %',t.relname; end if;
 end loop;
 if exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and left(p.proname,3)='hf_' and p.prosecdef) then raise exception 'public definer'; end if;
end $$;
select 'catalog check passed' as result;
