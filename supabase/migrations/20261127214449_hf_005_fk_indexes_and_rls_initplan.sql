begin;
alter policy hf_exercise_metadata on public.hf_exercises using ((select hf_private.is_self(auth.uid())));
do $$
declare r record;
begin
 for r in
  select f.oid,f.conname,n.nspname,t.relname,
    (select string_agg(quote_ident(at.attname),', ' order by k.ord)
      from unnest(f.conkey) with ordinality k(attnum,ord)
      join pg_attribute at on at.attrelid=f.conrelid and at.attnum=k.attnum) cols
  from pg_constraint f join pg_class t on t.oid=f.conrelid
  join pg_namespace n on n.oid=t.relnamespace
  where f.contype='f' and (n.nspname='hf_private' or (n.nspname='public' and left(t.relname,3)='hf_'))
    and not exists(select 1 from pg_index i where i.indrelid=f.conrelid and i.indisvalid and i.indisready and i.indpred is null and i.indnkeyatts>=cardinality(f.conkey)
    and array(select k.attnum from unnest(i.indkey) with ordinality k(attnum,ord) where k.ord<=cardinality(f.conkey) order by k.ord)=f.conkey)
 loop
  execute format('create index %I on %I.%I (%s)','hf_fk_'||substr(md5(r.nspname||'.'||r.conname),1,20),r.nspname,r.relname,r.cols);
 end loop;
end $$;
commit;
