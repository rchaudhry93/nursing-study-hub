-- NSH-ARCADE-SYNC-01: Student accounts and saved study activity
-- Tables:
--   1. public.arcade_round_progress      (per-round Arcade Core + Hard Mode states & flags)
--   2. public.assessment_attempts        (append-only practice assessment attempt history)
--   3. public.assessment_question_flags  (assessment question flags independent of Arcade rounds)
--
-- Security model:
--   - Ownership is bound to auth.uid() (immutable Supabase Auth user UUID).
--   - Row-Level Security (RLS) is enabled on every student-data table.
--   - Anonymous (anon) and PUBLIC roles have zero privileges on tables and RPCs.
--   - All RPC functions use SECURITY INVOKER with fixed search_path so RLS is
--     always enforced at the database layer for every caller.
--
-- Future features (notes / to-do):
--   Follow the same ownership pattern when adding later student-data tables:
--     user_id uuid not null default auth.uid() references auth.users(id) on delete cascade
--   Enable RLS with (select auth.uid()) = user_id policies for authenticated,
--   REVOKE ALL from anon and PUBLIC, and use scoped mutations or version checks.

begin;

-- ============================================================================
-- Shared trigger helper for updated_at timestamps
-- ============================================================================

create or replace function public.nsh_set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ============================================================================
-- 1. Arcade round progress (Core + Hard Mode)
-- ============================================================================
-- Scoped conflict model:
--   Study progress (missed, practiced, mastered) and round flags (flagged)
--   carry independent monotonic versions (study_version, flag_version) and
--   last mutation IDs (last_study_mutation_id, last_flag_mutation_id).
--   - Mutations touch only one round_key and one axis (study OR flag).
--   - A stale retry with incoming_version <= stored_version is ignored and
--     returns the current authoritative row without overwriting newer state.
--   - Retrying an already-applied mutation_id is an idempotent no-op.

create table if not exists public.arcade_round_progress (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  round_key text not null check (length(btrim(round_key)) > 0 and length(round_key) <= 160),
  missed boolean not null default false,
  practiced boolean not null default false,
  mastered boolean not null default false,
  flagged boolean not null default false,
  study_version bigint not null default 0 check (study_version >= 0),
  flag_version bigint not null default 0 check (flag_version >= 0),
  last_study_mutation_id uuid,
  last_flag_mutation_id uuid,
  study_updated_at timestamptz,
  flag_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, round_key)
);

create index if not exists arcade_round_progress_user_updated_idx
  on public.arcade_round_progress (user_id, updated_at desc);

drop trigger if exists arcade_round_progress_updated_at on public.arcade_round_progress;
create trigger arcade_round_progress_updated_at
  before update on public.arcade_round_progress
  for each row
  execute function public.nsh_set_updated_at();

alter table public.arcade_round_progress enable row level security;

revoke all on table public.arcade_round_progress from public, anon;
grant select, insert, update, delete on table public.arcade_round_progress to authenticated;

drop policy if exists "arcade_round_progress_select_own" on public.arcade_round_progress;
create policy "arcade_round_progress_select_own"
  on public.arcade_round_progress
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "arcade_round_progress_insert_own" on public.arcade_round_progress;
create policy "arcade_round_progress_insert_own"
  on public.arcade_round_progress
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "arcade_round_progress_update_own" on public.arcade_round_progress;
create policy "arcade_round_progress_update_own"
  on public.arcade_round_progress
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "arcade_round_progress_delete_own" on public.arcade_round_progress;
create policy "arcade_round_progress_delete_own"
  on public.arcade_round_progress
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Scoped, version-checked, idempotent Arcade mutation RPC (SECURITY INVOKER)
create or replace function public.apply_arcade_round_mutation(
  p_round_key text,
  p_kind text,
  p_client_version bigint,
  p_mutation_id uuid,
  p_flagged boolean default null
)
returns table (
  round_key text,
  missed boolean,
  practiced boolean,
  mastered boolean,
  flagged boolean,
  study_version bigint,
  flag_version bigint,
  applied boolean,
  deduplicated boolean,
  stale boolean
)
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.arcade_round_progress%rowtype;
  v_applied boolean := false;
  v_deduplicated boolean := false;
  v_stale boolean := false;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_round_key is null or length(btrim(p_round_key)) = 0 or length(p_round_key) > 160 then
    raise exception 'Invalid round_key' using errcode = '22023';
  end if;

  if p_client_version is null or p_client_version < 1 then
    raise exception 'client_version must be >= 1' using errcode = '22023';
  end if;

  if p_mutation_id is null then
    raise exception 'mutation_id is required' using errcode = '22023';
  end if;

  if p_kind not in ('mark_missed', 'clear_with_mistakes', 'clear_clean', 'set_flag') then
    raise exception 'Unsupported mutation kind: %', p_kind using errcode = '22023';
  end if;

  if p_kind = 'set_flag' and p_flagged is null then
    raise exception 'flagged boolean is required for set_flag' using errcode = '22023';
  end if;

  -- Ensure a row exists for this (user_id, round_key) under RLS, then lock it.
  insert into public.arcade_round_progress (user_id, round_key)
  values (v_uid, p_round_key)
  on conflict on constraint arcade_round_progress_pkey do nothing;

  select * into v_row
  from public.arcade_round_progress as arp
  where arp.user_id = v_uid
    and arp.round_key = p_round_key
  for update;

  if p_kind = 'set_flag' then
    if v_row.last_flag_mutation_id = p_mutation_id then
      v_deduplicated := true;
    elsif p_client_version > v_row.flag_version then
      update public.arcade_round_progress as arp
      set flagged = p_flagged,
          flag_version = p_client_version,
          last_flag_mutation_id = p_mutation_id,
          flag_updated_at = now()
      where arp.user_id = v_uid
        and arp.round_key = p_round_key
      returning * into v_row;
      v_applied := true;
    else
      v_stale := true;
    end if;
  else
    if v_row.last_study_mutation_id = p_mutation_id then
      v_deduplicated := true;
    elsif p_client_version > v_row.study_version then
      if p_kind = 'mark_missed' then
        update public.arcade_round_progress as arp
        set missed = true,
            study_version = p_client_version,
            last_study_mutation_id = p_mutation_id,
            study_updated_at = now()
        where arp.user_id = v_uid
          and arp.round_key = p_round_key
        returning * into v_row;
      elsif p_kind = 'clear_with_mistakes' then
        update public.arcade_round_progress as arp
        set missed = true,
            practiced = true,
            mastered = false,
            study_version = p_client_version,
            last_study_mutation_id = p_mutation_id,
            study_updated_at = now()
        where arp.user_id = v_uid
          and arp.round_key = p_round_key
        returning * into v_row;
      elsif p_kind = 'clear_clean' then
        update public.arcade_round_progress as arp
        set missed = false,
            practiced = true,
            mastered = true,
            study_version = p_client_version,
            last_study_mutation_id = p_mutation_id,
            study_updated_at = now()
        where arp.user_id = v_uid
          and arp.round_key = p_round_key
        returning * into v_row;
      end if;
      v_applied := true;
    else
      v_stale := true;
    end if;
  end if;

  return query
  select
    v_row.round_key,
    v_row.missed,
    v_row.practiced,
    v_row.mastered,
    v_row.flagged,
    v_row.study_version,
    v_row.flag_version,
    v_applied,
    v_deduplicated,
    v_stale;
end;
$$;

revoke all on function public.apply_arcade_round_mutation(text, text, bigint, uuid, boolean) from public, anon;
grant execute on function public.apply_arcade_round_mutation(text, text, bigint, uuid, boolean) to authenticated;

-- Idempotent, non-destructive one-time browser-local import RPC (SECURITY INVOKER)
-- Never overwrites a round's study axis if study_version > 0, and never overwrites
-- a round's flag axis if flag_version > 0 (so an unflagged round or cleared missed
-- state in the cloud cannot be reverted by importing or retrying an import).
create or replace function public.import_arcade_progress(p_rows jsonb)
returns table (
  imported_study_count integer,
  imported_flag_count integer
)
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_item jsonb;
  v_round_key text;
  v_missed boolean;
  v_practiced boolean;
  v_mastered boolean;
  v_flagged boolean;
  v_has_study boolean;
  v_row public.arcade_round_progress%rowtype;
  v_study_count integer := 0;
  v_flag_count integer := 0;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_rows is null or jsonb_typeof(p_rows) <> 'array' then
    raise exception 'p_rows must be a JSON array' using errcode = '22023';
  end if;

  for v_item in select value from jsonb_array_elements(p_rows)
  loop
    v_round_key := btrim(coalesce(v_item->>'round_key', ''));
    if v_round_key = '' or length(v_round_key) > 160 then
      continue;
    end if;

    v_missed := coalesce((v_item->>'missed')::boolean, false);
    v_practiced := coalesce((v_item->>'practiced')::boolean, false);
    v_mastered := coalesce((v_item->>'mastered')::boolean, false);
    v_flagged := coalesce((v_item->>'flagged')::boolean, false);
    v_has_study := v_missed or v_practiced or v_mastered;

    if not v_has_study and not v_flagged then
      continue;
    end if;

    insert into public.arcade_round_progress (user_id, round_key)
    values (v_uid, v_round_key)
    on conflict on constraint arcade_round_progress_pkey do nothing;

    select * into v_row
    from public.arcade_round_progress as arp
    where arp.user_id = v_uid
      and arp.round_key = v_round_key
    for update;

    if v_has_study and v_row.study_version = 0 then
      update public.arcade_round_progress as arp
      set missed = v_missed,
          practiced = v_practiced,
          mastered = v_mastered,
          study_version = 1,
          study_updated_at = now()
      where arp.user_id = v_uid
        and arp.round_key = v_round_key;
      v_study_count := v_study_count + 1;
    end if;

    if v_flagged and v_row.flag_version = 0 then
      update public.arcade_round_progress as arp
      set flagged = true,
          flag_version = 1,
          flag_updated_at = now()
      where arp.user_id = v_uid
        and arp.round_key = v_round_key;
      v_flag_count := v_flag_count + 1;
    end if;
  end loop;

  return query select v_study_count, v_flag_count;
end;
$$;

revoke all on function public.import_arcade_progress(jsonb) from public, anon;
grant execute on function public.import_arcade_progress(jsonb) to authenticated;

-- ============================================================================
-- 2. Assessment attempts (personal practice attempt history)
-- ============================================================================
-- Note: This stores personal practice attempts submitted by the signed-in user.
-- Future graded assessments will need an authoritative server-side scoring path
-- (e.g., an Edge Function or RPC that grades answers against a protected key
-- table) rather than trusting client-supplied scores.

create table if not exists public.assessment_attempts (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  attempt_id uuid not null,
  assessment_id text not null check (length(btrim(assessment_id)) > 0 and length(assessment_id) <= 160),
  assessment_version text not null check (length(btrim(assessment_version)) > 0 and length(assessment_version) <= 64),
  score numeric(10, 2) not null check (score >= 0),
  max_score numeric(10, 2) not null check (max_score > 0),
  completed_at timestamptz not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  check (score <= max_score),
  primary key (user_id, attempt_id)
);

create index if not exists assessment_attempts_user_history_idx
  on public.assessment_attempts (user_id, assessment_id, completed_at desc, attempt_id);

alter table public.assessment_attempts enable row level security;

revoke all on table public.assessment_attempts from public, anon, authenticated;
-- Completed practice attempts are append-only history: SELECT and INSERT only.
grant select, insert on table public.assessment_attempts to authenticated;

drop policy if exists "assessment_attempts_select_own" on public.assessment_attempts;
create policy "assessment_attempts_select_own"
  on public.assessment_attempts
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "assessment_attempts_insert_own" on public.assessment_attempts;
create policy "assessment_attempts_insert_own"
  on public.assessment_attempts
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- Idempotent attempt save RPC (SECURITY INVOKER)
-- Retrying the same attempt_id returns the existing stored record without creating a duplicate.
create or replace function public.save_assessment_attempt(
  p_attempt_id uuid,
  p_assessment_id text,
  p_assessment_version text,
  p_score numeric,
  p_max_score numeric,
  p_completed_at timestamptz,
  p_metadata jsonb default '{}'::jsonb
)
returns table (
  attempt_id uuid,
  assessment_id text,
  assessment_version text,
  score numeric,
  max_score numeric,
  completed_at timestamptz,
  metadata jsonb,
  created_at timestamptz,
  deduplicated boolean
)
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.assessment_attempts%rowtype;
  v_inserted boolean := false;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  insert into public.assessment_attempts (
    user_id,
    attempt_id,
    assessment_id,
    assessment_version,
    score,
    max_score,
    completed_at,
    metadata
  )
  values (
    v_uid,
    p_attempt_id,
    btrim(p_assessment_id),
    btrim(p_assessment_version),
    p_score,
    p_max_score,
    p_completed_at,
    coalesce(p_metadata, '{}'::jsonb)
  )
  on conflict on constraint assessment_attempts_pkey do nothing
  returning * into v_row;

  if found then
    v_inserted := true;
  else
    select * into v_row
    from public.assessment_attempts as aa
    where aa.user_id = v_uid
      and aa.attempt_id = p_attempt_id;
  end if;

  return query
  select
    v_row.attempt_id,
    v_row.assessment_id,
    v_row.assessment_version,
    v_row.score,
    v_row.max_score,
    v_row.completed_at,
    v_row.metadata,
    v_row.created_at,
    (not v_inserted);
end;
$$;

revoke all on function public.save_assessment_attempt(uuid, text, text, numeric, numeric, timestamptz, jsonb) from public, anon;
grant execute on function public.save_assessment_attempt(uuid, text, text, numeric, numeric, timestamptz, jsonb) to authenticated;

-- ============================================================================
-- 3. Assessment question flags (keyed independently of Arcade rounds)
-- ============================================================================
-- Stores a boolean tombstone (flagged = false) + flag_version so an unflag
-- survives stale retries from another device.

create table if not exists public.assessment_question_flags (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  assessment_id text not null check (length(btrim(assessment_id)) > 0 and length(assessment_id) <= 160),
  question_id text not null check (length(btrim(question_id)) > 0 and length(question_id) <= 160),
  flagged boolean not null default true,
  flag_version bigint not null default 0 check (flag_version >= 0),
  last_mutation_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, assessment_id, question_id)
);

create index if not exists assessment_question_flags_user_active_idx
  on public.assessment_question_flags (user_id, assessment_id)
  where flagged = true;

drop trigger if exists assessment_question_flags_updated_at on public.assessment_question_flags;
create trigger assessment_question_flags_updated_at
  before update on public.assessment_question_flags
  for each row
  execute function public.nsh_set_updated_at();

alter table public.assessment_question_flags enable row level security;

revoke all on table public.assessment_question_flags from public, anon;
grant select, insert, update, delete on table public.assessment_question_flags to authenticated;

drop policy if exists "assessment_question_flags_select_own" on public.assessment_question_flags;
create policy "assessment_question_flags_select_own"
  on public.assessment_question_flags
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "assessment_question_flags_insert_own" on public.assessment_question_flags;
create policy "assessment_question_flags_insert_own"
  on public.assessment_question_flags
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "assessment_question_flags_update_own" on public.assessment_question_flags;
create policy "assessment_question_flags_update_own"
  on public.assessment_question_flags
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "assessment_question_flags_delete_own" on public.assessment_question_flags;
create policy "assessment_question_flags_delete_own"
  on public.assessment_question_flags
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Version-checked, idempotent assessment question flag/unflag RPC (SECURITY INVOKER)
create or replace function public.set_assessment_question_flag(
  p_assessment_id text,
  p_question_id text,
  p_flagged boolean,
  p_flag_version bigint,
  p_mutation_id uuid
)
returns table (
  assessment_id text,
  question_id text,
  flagged boolean,
  flag_version bigint,
  applied boolean,
  deduplicated boolean,
  stale boolean
)
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.assessment_question_flags%rowtype;
  v_applied boolean := false;
  v_deduplicated boolean := false;
  v_stale boolean := false;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_assessment_id is null or length(btrim(p_assessment_id)) = 0 or length(p_assessment_id) > 160 then
    raise exception 'Invalid assessment_id' using errcode = '22023';
  end if;

  if p_question_id is null or length(btrim(p_question_id)) = 0 or length(p_question_id) > 160 then
    raise exception 'Invalid question_id' using errcode = '22023';
  end if;

  if p_flagged is null then
    raise exception 'flagged boolean is required' using errcode = '22023';
  end if;

  if p_flag_version is null or p_flag_version < 1 then
    raise exception 'flag_version must be >= 1' using errcode = '22023';
  end if;

  if p_mutation_id is null then
    raise exception 'mutation_id is required' using errcode = '22023';
  end if;

  insert into public.assessment_question_flags (user_id, assessment_id, question_id, flagged, flag_version)
  values (v_uid, btrim(p_assessment_id), btrim(p_question_id), false, 0)
  on conflict on constraint assessment_question_flags_pkey do nothing;

  select * into v_row
  from public.assessment_question_flags as aqf
  where aqf.user_id = v_uid
    and aqf.assessment_id = btrim(p_assessment_id)
    and aqf.question_id = btrim(p_question_id)
  for update;

  if v_row.last_mutation_id = p_mutation_id then
    v_deduplicated := true;
  elsif p_flag_version > v_row.flag_version then
    update public.assessment_question_flags as aqf
    set flagged = p_flagged,
        flag_version = p_flag_version,
        last_mutation_id = p_mutation_id
    where aqf.user_id = v_uid
      and aqf.assessment_id = btrim(p_assessment_id)
      and aqf.question_id = btrim(p_question_id)
    returning * into v_row;
    v_applied := true;
  else
    v_stale := true;
  end if;

  return query
  select
    v_row.assessment_id,
    v_row.question_id,
    v_row.flagged,
    v_row.flag_version,
    v_applied,
    v_deduplicated,
    v_stale;
end;
$$;

revoke all on function public.set_assessment_question_flag(text, text, boolean, bigint, uuid) from public, anon;
grant execute on function public.set_assessment_question_flag(text, text, boolean, bigint, uuid) to authenticated;

commit;
