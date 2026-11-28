-- HF-08.02 migration draft. Dedicated empty staging only. Apply in numeric order.
begin;
-- Fail if this is not an empty application schema. Not a substitute for project identity verification.
do $$ begin
 if exists(select 1 from pg_tables where schemaname='public') or exists(select 1 from pg_namespace where nspname='hf_private') then raise exception 'Refusing nonempty public application schema'; end if;
end $$;
create schema hf_private;
revoke all on schema hf_private from public, anon, authenticated;
grant usage on schema hf_private to authenticated;
alter default privileges in schema hf_private revoke execute on functions from public;
create table public.hf_accounts (
 user_id uuid primary key references auth.users(id) on delete cascade,
 adult_attested_at timestamptz not null, active boolean not null default true,
 language text not null default 'en' check(language in ('en','ar')),
 created_at timestamptz not null default now());
create table public.hf_households(id uuid primary key default gen_random_uuid(), label text not null check(char_length(label) between 1 and 80), created_at timestamptz not null default now());
create table public.hf_members(household_id uuid references public.hf_households on delete cascade, user_id uuid references public.hf_accounts on delete cascade, role text not null check(role in ('owner','member')), active boolean not null default true, primary key(household_id,user_id));
create unique index hf_one_owner on public.hf_members(household_id) where role='owner';
create index hf_member_user on public.hf_members(user_id,household_id) where active;
create table public.hf_invites(id uuid primary key default gen_random_uuid(), household_id uuid not null references public.hf_households on delete cascade, target_id uuid not null references public.hf_accounts on delete cascade, issued_by uuid not null references public.hf_accounts on delete cascade, expires_at timestamptz not null default now()+interval '24 hours', accepted_at timestamptz, revoked_at timestamptz);
create table public.hf_dogs(id uuid primary key default gen_random_uuid(), household_id uuid not null references public.hf_households on delete cascade, name text not null check(char_length(name) between 1 and 40), preset text not null, appearance jsonb not null check(jsonb_typeof(appearance)='object' and octet_length(appearance::text)<=4096), revision bigint not null default 0 check(revision>=0), created_at timestamptz not null default now(), unique(id,household_id));
create index hf_dogs_household on public.hf_dogs(household_id);
create table public.hf_journal(id uuid primary key, dog_id uuid not null, household_id uuid not null, author_id uuid references public.hf_accounts on delete set null, body text not null check(char_length(body) between 1 and 1000), created_at timestamptz not null default now(), foreign key(dog_id,household_id) references public.hf_dogs(id,household_id) on delete cascade);
create index hf_journal_dog on public.hf_journal(dog_id,created_at);
create table hf_private.worlds(id text primary key);
create table hf_private.topics(id text primary key, world_id text not null references hf_private.worlds, title text not null, mission text not null, allocation_status text not null);
create table public.hf_exercises(id text primary key, world_id text not null references hf_private.worlds, topic_id text references hf_private.topics, title text, provenance text not null, allocation_status text not null, check(id ~ '^CTIE-[FMOCBHEK][0-9]{3}$'));
create table hf_private.asset_slots(id text primary key, exercise_id text not null references public.hf_exercises, kind text not null, provenance text not null);
create table hf_private.dependency_candidates(id bigint generated always as identity primary key, from_id text not null references public.hf_exercises, to_id text not null references public.hf_exercises, relationship text not null, provenance text not null, semantic_status text not null check(semantic_status='REVIEW_REQUIRED'));
create table hf_private.staff(user_id uuid references auth.users on delete cascade, scope text not null check(scope in ('author','evidence','trainer','vet','behavior','instructional','media','localization','publisher')), primary key(user_id,scope));
create table hf_private.protocol_versions(id uuid primary key default gen_random_uuid(), exercise_id text not null references public.hf_exercises, version text not null, author_id uuid not null references auth.users, payload jsonb not null, content_sha256 text not null check(content_sha256 ~ '^[a-f0-9]{64}$'), created_at timestamptz not null default now(), unique(exercise_id,version));
create table hf_private.required_reviews(version_id uuid references hf_private.protocol_versions, scope text not null check(scope in ('evidence','trainer','vet','behavior','instructional','media','localization')), primary key(version_id,scope));
create table hf_private.evidence_sources(id text primary key, url text, passage text, provenance text not null);
create table hf_private.approval_candidates(exercise_id text primary key references public.hf_exercises, review_scope text not null, review_states jsonb not null);
create table hf_private.evidence_links(version_id uuid references hf_private.protocol_versions, source_id text references hf_private.evidence_sources, adaptation text not null, primary key(version_id,source_id));
create table hf_private.reviews(version_id uuid references hf_private.protocol_versions, scope text not null, reviewer uuid not null references auth.users, verdict text not null check(verdict in ('approve','reject')), rationale text not null check(length(trim(rationale))>0), reviewed_at timestamptz not null default now(), primary key(version_id,scope), foreign key(version_id,scope) references hf_private.required_reviews(version_id,scope));
create table hf_private.verified_dependencies(source_version uuid references hf_private.protocol_versions, target_version uuid references hf_private.protocol_versions, kind text not null check(kind in ('required','canonical','alternative','education')), primary key(source_version,target_version,kind), check(source_version<>target_version));
create table hf_private.publications(version_id uuid primary key references hf_private.protocol_versions, publisher uuid not null references auth.users, published_at timestamptz not null default now(), expires_at timestamptz not null check(expires_at>published_at));
create table hf_private.withdrawals(version_id uuid primary key references hf_private.publications, actor uuid not null references auth.users, reason text not null check(length(trim(reason))>0), withdrawn_at timestamptz not null default now());
-- No client write grants or publication endpoint. Explicit release migration is required.
create table hf_private.practice_sessions(id uuid primary key default gen_random_uuid(), dog_id uuid not null, household_id uuid not null, learner uuid not null references public.hf_accounts, canonical_version uuid not null references hf_private.publications, wrapper_version uuid references hf_private.publications, context jsonb not null, status text not null check(status in ('open','ended','stopped')), created_at timestamptz not null default now(), foreign key(dog_id,household_id) references public.hf_dogs(id,household_id));
create table hf_private.practice_observations(id uuid primary key default gen_random_uuid(), session_id uuid not null references hf_private.practice_sessions, observation jsonb not null, evidence_level text not null check(evidence_level in ('E2','E3')), created_at timestamptz not null default now());
create table hf_private.welfare_events(id uuid primary key default gen_random_uuid(), session_id uuid not null references hf_private.practice_sessions, reason text not null, created_at timestamptz not null default now());
create table hf_private.human_modules(id text primary key, version text not null);
create table hf_private.assessment_items(id uuid primary key default gen_random_uuid(), module_id text not null references hf_private.human_modules, concept text not null, critical boolean not null, item_version text not null, prompt jsonb not null, answer jsonb not null);
create table hf_private.assessment_attempts(id uuid primary key default gen_random_uuid(), learner uuid not null references public.hf_accounts, item_id uuid not null references hf_private.assessment_items, response jsonb not null, first_attempt boolean not null, previous_attempt uuid references hf_private.assessment_attempts, created_at timestamptz not null default now());
create table hf_private.graduations(learner uuid references public.hf_accounts, edition text not null, awarded_at timestamptz not null default now(), primary key(learner,edition));
create table hf_private.breeds(id text primary key, defaults jsonb not null);
create table hf_private.cosmetics(id text primary key, slot text not null check(slot in ('collar','tag','garment','head','frame')));
create table hf_private.chapters(idx integer primary key check(idx between 0 and 3), id text unique not null, title jsonb not null, reward jsonb not null);
create table hf_private.clues(chapter integer references hf_private.chapters, id text, primary key(chapter,id));
create table hf_private.choices(chapter integer references hf_private.chapters, id text, valid boolean not null, route text not null, required_selector integer check(required_selector between 0 and 2), primary key(chapter,id));
-- Normalized progress, clues, chapter resolutions and unique fictional rewards.
create table public.hf_adventures(dog_id uuid primary key, household_id uuid not null, chapter integer not null default 0 check(chapter between 0 and 3), selector integer not null default 0 check(selector between 0 and 2), revision bigint not null default 0 check(revision>=0), last text, finished boolean not null default false, foreign key(dog_id,household_id) references public.hf_dogs(id,household_id) on delete cascade, unique(dog_id,household_id));
create table public.hf_discoveries(dog_id uuid, household_id uuid not null, chapter integer, clue_id text, primary key(dog_id,chapter,clue_id), foreign key(dog_id,household_id) references public.hf_adventures(dog_id,household_id) on delete cascade, foreign key(chapter,clue_id) references hf_private.clues(chapter,id));
create table public.hf_chapter_progress(dog_id uuid, household_id uuid not null, chapter integer references hf_private.chapters, attempts bigint not null default 0 check(attempts>=0), route text, primary key(dog_id,chapter), foreign key(dog_id,household_id) references public.hf_adventures(dog_id,household_id) on delete cascade);
create table public.hf_rewards(dog_id uuid, household_id uuid not null, chapter integer references hf_private.chapters, earned_at timestamptz not null default now(), primary key(dog_id,chapter), foreign key(dog_id,household_id) references public.hf_adventures(dog_id,household_id) on delete cascade);
create table hf_private.adventure_events(dog_id uuid references public.hf_adventures on delete cascade, event_id uuid, actor uuid not null, request jsonb not null, resulting_revision bigint not null, created_at timestamptz not null default now(), primary key(dog_id,event_id));
create table hf_private.audit_log(id bigint generated always as identity primary key, actor uuid, action text not null, object_id text not null, created_at timestamptz not null default now());
-- Additional gated future responsibilities; no client APIs until reviewed implementation.
create table hf_private.contexts(id uuid primary key default gen_random_uuid(), dog_id uuid not null references public.hf_dogs on delete cascade, context_type text not null, details jsonb not null);
create table hf_private.resource_versions(id uuid primary key default gen_random_uuid(), resource_key text not null, version text not null, specification jsonb not null, unique(resource_key,version));
create table hf_private.plans(id uuid primary key default gen_random_uuid(), dog_id uuid not null references public.hf_dogs on delete cascade, kind text not null, version integer not null check(version>0), details jsonb not null);
create table hf_private.localization_versions(version_id uuid references hf_private.protocol_versions, language text check(language in ('en','ar')), revision integer check(revision>0), payload jsonb not null, primary key(version_id,language,revision));
create table hf_private.media_versions(id uuid primary key default gen_random_uuid(), version_id uuid not null references hf_private.protocol_versions, asset_slot text not null references hf_private.asset_slots, storage_key text not null, checksum text not null);
-- Deny default grants in the same transaction as table creation.
do $$ declare t record; begin
 for t in select schemaname,tablename from pg_tables where schemaname='hf_private' or (schemaname='public' and left(tablename,3)='hf_') loop
  execute format('alter table %I.%I enable row level security',t.schemaname,t.tablename);
  execute format('revoke all on table %I.%I from public, anon, authenticated',t.schemaname,t.tablename);
 end loop;
end $$;
commit;
