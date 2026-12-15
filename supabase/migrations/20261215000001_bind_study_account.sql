-- Apply after 20261211000001. Replace old signatures atomically, preserving data.
begin;
-- Invite verification may create a random temporary password. Require the
-- authenticated subject to have actually signed in with a password. Neither
-- user_metadata nor a successful OTP grant satisfies this policy.
create or replace function public.nsh_password_ready(p_expected_user_id uuid)
returns boolean language sql stable security invoker set search_path = ''
as $$
  select coalesce(auth.uid() = p_expected_user_id
    and (auth.jwt()->'amr') @> '[{"method":"password"}]'::jsonb, false);
$$;
revoke all on function public.nsh_password_ready(uuid) from public, anon;
grant execute on function public.nsh_password_ready(uuid) to authenticated;

revoke all on public.assessment_attempts from public, anon, authenticated;
grant select, insert on public.assessment_attempts to authenticated;

create policy nsh_password_required on public.assessment_attempts
  as restrictive for all to authenticated
  using ((select public.nsh_password_ready(auth.uid())))
  with check ((select public.nsh_password_ready(auth.uid())));

create policy nsh_password_required on public.assessment_question_flags
  as restrictive for all to authenticated
  using ((select public.nsh_password_ready(auth.uid())))
  with check ((select public.nsh_password_ready(auth.uid())));

create policy nsh_password_required on public.arcade_round_progress
  as restrictive for all to authenticated
  using ((select public.nsh_password_ready(auth.uid())))
  with check ((select public.nsh_password_ready(auth.uid())));

drop function if exists public.apply_arcade_round_mutation(text, text, bigint, uuid, boolean);
create or replace function public.apply_arcade_round_mutation(p_expected_user_id uuid,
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
  if v_uid is null or v_uid is distinct from p_expected_user_id
     or not public.nsh_password_ready(v_uid) then
    raise exception 'Active matching account required' using errcode = '42501';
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

revoke all on function public.apply_arcade_round_mutation(uuid, text, text, bigint, uuid, boolean) from public, anon;
grant execute on function public.apply_arcade_round_mutation(uuid, text, text, bigint, uuid, boolean) to authenticated;

drop function if exists public.import_arcade_progress(jsonb);
create or replace function public.import_arcade_progress(p_expected_user_id uuid, p_rows jsonb)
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
  if v_uid is null or v_uid is distinct from p_expected_user_id
     or not public.nsh_password_ready(v_uid) then
    raise exception 'Active matching account required' using errcode = '42501';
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

revoke all on function public.import_arcade_progress(uuid, jsonb) from public, anon;
grant execute on function public.import_arcade_progress(uuid, jsonb) to authenticated;

drop function if exists public.save_assessment_attempt(uuid, text, text, numeric, numeric, timestamptz, jsonb);
create or replace function public.save_assessment_attempt(p_expected_user_id uuid,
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
  if v_uid is null or v_uid is distinct from p_expected_user_id
     or not public.nsh_password_ready(v_uid) then
    raise exception 'Active matching account required' using errcode = '42501';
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

revoke all on function public.save_assessment_attempt(uuid, uuid, text, text, numeric, numeric, timestamptz, jsonb) from public, anon;
grant execute on function public.save_assessment_attempt(uuid, uuid, text, text, numeric, numeric, timestamptz, jsonb) to authenticated;

drop function if exists public.set_assessment_question_flag(text, text, boolean, bigint, uuid);
create or replace function public.set_assessment_question_flag(p_expected_user_id uuid,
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
  if v_uid is null or v_uid is distinct from p_expected_user_id
     or not public.nsh_password_ready(v_uid) then
    raise exception 'Active matching account required' using errcode = '42501';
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

revoke all on function public.set_assessment_question_flag(uuid, text, text, boolean, bigint, uuid) from public, anon;
grant execute on function public.set_assessment_question_flag(uuid, text, text, boolean, bigint, uuid) to authenticated;

notify pgrst, 'reload schema';
commit;
