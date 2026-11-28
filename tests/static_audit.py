from pathlib import Path
import re,json
p=Path(__file__).resolve().parents[1];files=sorted((p/'sql').glob('*.sql'));s='\n'.join(x.read_text() for x in files);r=json.loads((p/'app/reference/HF_CER_registry.json').read_text());seed=(p/'sql/002_seed.sql').read_text();checks=[]
def check(label,condition):
 assert condition,label;checks.append(label);print('PASS',label)
def count_rows(t):
 m=re.search(r'insert into '+re.escape(t)+r' \([^\n]+\) values\n(.*?);\n',seed,re.S);return len(m.group(1).splitlines()) if m else 0
for table,n in [('hf_private.worlds',8),('hf_private.topics',55),('public.hf_exercises',152),('hf_private.asset_slots',1216),('hf_private.dependency_candidates',401),('hf_private.approval_candidates',152),('hf_private.evidence_sources',111),('hf_private.breeds',12),('hf_private.cosmetics',24),('hf_private.chapters',4),('hf_private.clues',12)]:check(f'{table}: {n} seed rows',count_rows(table)==n)
check('all registry exercise IDs present',all("'"+e['exercise_id']+"'" in seed for e in r['exercises']))
check('all asset IDs present',all("'"+e['asset_id']+"'" in seed for e in r['assets']))
check('all migrations transactional',all(x.read_text().lstrip().splitlines()[-1]=='commit;' and 'begin;' in x.read_text() for x in files))
check('all public RPC definitions invoker',not re.search(r'create function public\.\w+\([^;]*?security definer',s,re.I))
check('public RPC revoke statements',all('revoke all on function '+n+'(' in s for n in re.findall(r'create function (public\.\w+)\(',s)))
check('private helper search paths fixed',all("set search_path=''" in m for m in re.findall(r'create function hf_private\.\w+\([^\n]+',s)))
check('release lock triggers present',all('create trigger '+x in s for x in ['hf_no_publication','hf_no_practice','hf_no_observation','hf_no_graduation']))
check('all public HF tables have named read policies',all(re.search(r'create policy \w+ on '+re.escape(n)+r' for select to authenticated',s) for n in re.findall(r'create table (public\.\w+)',s)))
check('no broad client write grants',not re.search(r'grant\s+(?:all|insert|update|delete|truncate)\s+on\s+(?:table\s+)?(?:public|hf_private)\.',s,re.I))
check('no seed publication/practice/graduation rows',not re.search(r'insert into hf_private\.(publications|practice_sessions|graduations)\b',seed))
check('event dedupe and reward unique keys', 'primary key(dog_id,event_id)' in s and 'primary key(dog_id,chapter)' in s)
check('RLS/revoke loop and private schema exist', 'enable row level security' in s and 'revoke all on table %I.%I' in s and 'create schema hf_private' in s)
check('nonempty public schema rejected', 'Refusing nonempty public application schema' in s)
check('historical versions and reviews immutable trigger',all('create trigger '+x in s for x in ['hf_immutable_versions','hf_immutable_reviews','hf_immutable_publications','hf_immutable_withdrawals','hf_immutable_attempts']))
print(f'{len(checks)}/{len(checks)} source-level checks passed. No SQL parsed or executed by PostgreSQL; not RLS verification.')
