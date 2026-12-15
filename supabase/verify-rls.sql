-- NSH-ARCADE-SYNC-01: Database-level RLS & conflict verification script
--
-- Usage against a local Supabase Postgres instance (after running migrations):
--   psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f supabase/verify-rls.sql
--
-- Runs inside a single transaction and ends with ROLLBACK so zero synthetic
-- users or rows remain in the database.

begin;

-- 1. Seed three synthetic users inside this rolled-back transaction.
insert into auth.users (id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('11111111-1111-4111-8111-111111111111', 'authenticated', 'authenticated', 'rls-student-a@example.test', '{}', '{}', now(), now()),
  ('22222222-2222-4222-8222-222222222222', 'authenticated', 'authenticated', 'rls-student-b@example.test', '{}', '{}', now(), now()),
  ('33333333-3333-4333-8333-333333333333', 'authenticated', 'authenticated', 'pending@example.test', '{}', '{}', now(), now());

-- ============================================================================
-- 2. Act as authenticated User A: write Arcade progress, assessment attempt, flag
-- ============================================================================
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"33333333-3333-4333-8333-333333333333","role":"authenticated","amr":[{"method":"otp"}]}', true);
do $$
begin
  if public.nsh_password_ready(auth.uid()) then raise exception 'Pending user active'; end if;
  begin
    insert into public.arcade_round_progress(round_key) values ('pending');
    raise exception 'Pending user wrote data';
  exception when insufficient_privilege then null; end;
  begin
    perform public.import_arcade_progress(auth.uid(), '[]');
    raise exception 'Pending user called RPC';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","amr":[{"method":"password"}]}', true);

do $$
declare
  v_res record;
  v_count integer;
begin
  -- Flag and answer an Arcade round
  begin
    update public.assessment_attempts set score = 1;
    raise exception 'Attempts mutable';
  exception when insufficient_privilege then null; end;
  begin
    delete from public.assessment_attempts;
    raise exception 'Attempts deletable';
  exception when insufficient_privilege then null; end;
  select * into v_res from public.apply_arcade_round_mutation(auth.uid(),
    'cases-lunch-is-untouched', 'mark_missed', 1000, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'::uuid, null
  );
  assert v_res.applied and v_res.missed and not v_res.flagged, 'User A mark_missed failed';

  select * into v_res from public.apply_arcade_round_mutation(auth.uid(),
    'cases-lunch-is-untouched', 'set_flag', 1000, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2'::uuid, true
  );
  assert v_res.applied and v_res.flagged and v_res.missed, 'User A set_flag failed';

  -- Unflag at version 2000, then retry stale flag at version 1000 (different mutation_id)
  select * into v_res from public.apply_arcade_round_mutation(auth.uid(),
    'cases-lunch-is-untouched', 'set_flag', 2000, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3'::uuid, false
  );
  assert v_res.applied and not v_res.flagged, 'User A unflag failed';

  select * into v_res from public.apply_arcade_round_mutation(auth.uid(),
    'cases-lunch-is-untouched', 'set_flag', 1000, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4'::uuid, true
  );
  assert v_res.stale and not v_res.applied and not v_res.flagged, 'Stale flag must not resurrect removed flag';

  -- Duplicate retry of applied mutation_id is deduplicated
  select * into v_res from public.apply_arcade_round_mutation(auth.uid(),
    'cases-lunch-is-untouched', 'set_flag', 2000, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3'::uuid, false
  );
  assert v_res.deduplicated and not v_res.applied and not v_res.flagged, 'Duplicate mutation_id must deduplicate';

  -- Non-destructive import must not re-flag an already-unflagged cloud round
  perform * from public.import_arcade_progress(auth.uid(),
    '[{"round_key":"cases-lunch-is-untouched","missed":true,"practiced":false,"mastered":false,"flagged":true}]'::jsonb
  );
  select count(*) into v_count from public.arcade_round_progress
   where round_key = 'cases-lunch-is-untouched' and flagged = false;
  assert v_count = 1, 'Import must not overwrite existing unflag';

  -- Save assessment attempt and retry with same attempt_id (no duplicate)
  select * into v_res from public.save_assessment_attempt(auth.uid(),
    '38670228-b043-4566-b5d5-a269a46a1338'::uuid,
    'demo-assessment', '1', 1, 2, '2026-12-11T17:00:00Z'::timestamptz, '{}'::jsonb
  );
  assert not v_res.deduplicated, 'First assessment save should insert';

  select * into v_res from public.save_assessment_attempt(auth.uid(),
    '38670228-b043-4566-b5d5-a269a46a1338'::uuid,
    'demo-assessment', '1', 1, 2, '2026-12-11T17:00:00Z'::timestamptz, '{}'::jsonb
  );
  assert v_res.deduplicated, 'Retry of same attempt_id should deduplicate';

  select count(*) into v_count from public.assessment_attempts;
  assert v_count = 1, 'User A should have exactly 1 attempt row';

  -- Flag an assessment question
  select * into v_res from public.set_assessment_question_flag(auth.uid(),
    'demo-assessment', 'demo-q02', true, 1000, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa5'::uuid
  );
  assert v_res.applied and v_res.flagged, 'User A assessment flag failed';
end;
$$;

-- ============================================================================
-- 3. Act as authenticated User B: verify complete isolation from User A
-- ============================================================================
select set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated","amr":[{"method":"password"}]}', true);

do $$
declare
  v_count integer;
  v_denied boolean;
begin
  -- B must see zero of A's rows on all three tables
  begin
    perform public.save_assessment_attempt('11111111-1111-4111-8111-111111111111'::uuid,auth.uid(),'x','1',1,1,now(),'{}');
    raise exception 'Wrong expected user allowed';
  exception when insufficient_privilege then null; end;
  begin
    perform public.set_assessment_question_flag('11111111-1111-4111-8111-111111111111'::uuid,'x','y',true,1,auth.uid());
    raise exception 'Wrong expected user allowed';
  exception when insufficient_privilege then null; end;
  begin
    perform public.apply_arcade_round_mutation('11111111-1111-4111-8111-111111111111'::uuid, 'x','mark_missed',1,auth.uid(),null);
    raise exception 'Wrong expected user allowed';
  exception when insufficient_privilege then null; end;
  begin
    perform public.import_arcade_progress('11111111-1111-4111-8111-111111111111'::uuid, '[]');
    raise exception 'Wrong expected user allowed';
  exception when insufficient_privilege then null; end;
  select count(*) into v_count from public.arcade_round_progress;
  assert v_count = 0, 'User B must see 0 arcade_round_progress rows';

  select count(*) into v_count from public.assessment_attempts;
  assert v_count = 0, 'User B must see 0 assessment_attempts rows';

  select count(*) into v_count from public.assessment_question_flags;
  assert v_count = 0, 'User B must see 0 assessment_question_flags rows';

  -- B attempting direct UPDATE on A's rows affects 0 rows
  update public.arcade_round_progress
     set flagged = true
   where user_id = '11111111-1111-4111-8111-111111111111'::uuid;
  get diagnostics v_count = row_count;
  assert v_count = 0, 'User B must not update User A arcade rows';

  update public.assessment_question_flags
     set flagged = false
   where user_id = '11111111-1111-4111-8111-111111111111'::uuid;
  get diagnostics v_count = row_count;
  assert v_count = 0, 'User B must not update User A assessment flag rows';

  -- B attempting direct DELETE on A's rows affects 0 rows
  delete from public.arcade_round_progress
   where user_id = '11111111-1111-4111-8111-111111111111'::uuid;
  get diagnostics v_count = row_count;
  assert v_count = 0, 'User B must not delete User A arcade rows';

  -- B attempting direct INSERT forged with A's user_id must fail RLS (42501)
  v_denied := false;
  begin
    insert into public.arcade_round_progress (user_id, round_key, flagged)
    values ('11111111-1111-4111-8111-111111111111'::uuid, 'forged-round', true);
  exception when insufficient_privilege then
    v_denied := true;
  end;
  assert v_denied, 'User B forged insert into arcade_round_progress must be rejected by RLS';

  v_denied := false;
  begin
    insert into public.assessment_attempts (user_id, attempt_id, assessment_id, assessment_version, score, max_score, completed_at)
    values ('11111111-1111-4111-8111-111111111111'::uuid, '44444444-4444-4444-8444-444444444444'::uuid, 'demo-assessment', '1', 2, 2, now());
  exception when insufficient_privilege then
    v_denied := true;
  end;
  assert v_denied, 'User B forged insert into assessment_attempts must be rejected by RLS';

  v_denied := false;
  begin
    insert into public.assessment_question_flags (user_id, assessment_id, question_id, flagged)
    values ('11111111-1111-4111-8111-111111111111'::uuid, 'demo-assessment', 'demo-q01', true);
  exception when insufficient_privilege then
    v_denied := true;
  end;
  assert v_denied, 'User B forged insert into assessment_question_flags must be rejected by RLS';
end;
$$;

-- B can write their own rows, including an attempt UUID already used by A.
select * from public.apply_arcade_round_mutation(auth.uid(), 'only-b', 'mark_missed', 1, auth.uid());
select * from public.save_assessment_attempt(auth.uid(), '38670228-b043-4566-b5d5-a269a46a1338', 'only-b', '1', 0, 1, now());
select * from public.set_assessment_question_flag(auth.uid(), 'only-b', 'q', true, 1, auth.uid());

select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","amr":[{"method":"password"}]}', true);
do $$
begin
  assert not exists(select from public.arcade_round_progress where round_key = 'only-b');
  assert not exists(select from public.assessment_attempts where assessment_id = 'only-b');
  assert not exists(select from public.assessment_question_flags where assessment_id = 'only-b');
  assert not public.nsh_password_ready('22222222-2222-4222-8222-222222222222');
end $$;

-- Even a previously activated subject cannot use an OTP-only session.
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated","amr":[{"method":"otp"}],"user_metadata":{"method":"password"}}', true);
do $$
begin
  assert not exists(select from public.arcade_round_progress);
  assert not exists(select from public.assessment_attempts);
  assert not exists(select from public.assessment_question_flags);
end $$;

-- ============================================================================
-- 4. Act as anonymous (anon) role: verify zero access to all tables & RPCs
-- ============================================================================
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

do $$
declare
  v_denied boolean;
begin
  v_denied := false;
  begin
    perform public.import_arcade_progress(null, '[]');
    raise exception 'Anonymous import permitted';
  exception when insufficient_privilege then null; end;
  begin
    perform * from public.arcade_round_progress;
  exception when insufficient_privilege then
    v_denied := true;
  end;
  assert v_denied, 'anon must have no access to arcade_round_progress';

  v_denied := false;
  begin
    perform * from public.assessment_attempts;
  exception when insufficient_privilege then
    v_denied := true;
  end;
  assert v_denied, 'anon must have no access to assessment_attempts';

  v_denied := false;
  begin
    perform * from public.assessment_question_flags;
  exception when insufficient_privilege then
    v_denied := true;
  end;
  assert v_denied, 'anon must have no access to assessment_question_flags';

  v_denied := false;
  begin
    perform * from public.apply_arcade_round_mutation(auth.uid(),
      'cases-lunch-is-untouched', 'mark_missed', 1000, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1'::uuid, null
    );
  exception when insufficient_privilege then
    v_denied := true;
  end;
  assert v_denied, 'anon must not execute apply_arcade_round_mutation';

  v_denied := false;
  begin
    perform * from public.save_assessment_attempt(auth.uid(),
      '55555555-5555-4555-8555-555555555555'::uuid, 'demo-assessment', '1', 1, 2, now(), '{}'::jsonb
    );
  exception when insufficient_privilege then
    v_denied := true;
  end;
  assert v_denied, 'anon must not execute save_assessment_attempt';

  v_denied := false;
  begin
    perform * from public.set_assessment_question_flag(auth.uid(),
      'demo-assessment', 'demo-q02', true, 1000, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2'::uuid
    );
  exception when insufficient_privilege then
    v_denied := true;
  end;
  assert v_denied, 'anon must not execute set_assessment_question_flag';
end;
$$;

do $$
begin
  raise notice 'PASS: RLS, anon denial, conflict safety, and idempotency checks all succeeded.';
end;
$$;

rollback;
