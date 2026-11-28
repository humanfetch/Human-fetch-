-- HUMAN, FETCH! 08.02C: read-only staging baseline regression.
-- Run against the approved staging database only. All 11 rows must be true.
-- No credentials, user records, writes, or release changes.
-- This is not a migration or a substitute for real-account Auth/REST tests.
with hf_tables as (select c.oid,c.relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where c.relkind='r' and (n.nspname='hf_private' or (n.nspname='public' and left(c.relname,3)='hf_'))), hf_api as (select p.oid,p.proname,p.prosecdef from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and left(p.proname,3)='hf_'), checks as (
select '44 RLS-enabled tables' as check_name, count(*)=44 and bool_and(relrowsecurity) as passed from hf_tables
union all select 'no client table writes', not exists(select 1 from hf_tables t cross join (values ('anon'),('authenticated')) r(role_name) cross join (values ('INSERT'),('UPDATE'),('DELETE'),('TRUNCATE')) v(priv) where has_table_privilege(r.role_name,t.oid,v.priv))
union all select '16 public invoker RPCs', count(*)=16 and not bool_or(prosecdef) from hf_api
union all select 'only safe anonymous RPCs', count(*) filter(where has_function_privilege('anon',oid,'EXECUTE'))=2 and bool_and(not has_function_privilege('anon',oid,'EXECUTE') or proname in ('hf_stage_identity','hf_practice_gate')) from hf_api
union all select '55 topics',count(*)=55 from hf_private.topics
union all select '152 exercise slots',count(*)=152 from public.hf_exercises
union all select '1216 visual slots',count(*)=1216 from hf_private.asset_slots
union all select 'no publications',count(*)=0 from hf_private.publications
union all select 'no staff',count(*)=0 from hf_private.staff
union all select 'no practice sessions',count(*)=0 from hf_private.practice_sessions
union all select 'no graduation',count(*)=0 from hf_private.graduations
) select * from checks order by check_name;
