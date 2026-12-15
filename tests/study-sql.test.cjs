// Contract checks only. Run supabase/verify-rls.sql against local Postgres for enforcement.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const migration = file => fs.readFileSync(path.join(__dirname,"../supabase/migrations",file),"utf8");
const base = migration("20261211000001_student_study_activity.sql");
const sql = migration("20261215000001_bind_study_account.sql");

test("each staged RPC loses its old signature and checks expected UUID before any writes", () => {
  const grants = [...base.matchAll(/grant execute on function public\.(\w+)\(([^)]*)\) to authenticated;/g)];
  assert.equal(grants.length,4);
  for (const [,name,types] of grants) {
    assert(sql.includes(`drop function if exists public.${name}(${types});`));
    const signature = `public.${name}(uuid, ${types})`;
    assert(sql.includes(`revoke all on function ${signature} from public, anon;`));
    assert(sql.includes(`grant execute on function ${signature} to authenticated;`));
    const body = sql.split(`create or replace function public.${name}(p_expected_user_id uuid,`)[1].split("$$;")[0];
    assert.match(body,/security invoker\s+set search_path = public, pg_temp/);
    assert.match(body,/v_uid uuid := auth.uid\(\);/);
    assert.match(body.split(/\binsert into\b|\bupdate public\./)[0],
      /begin\s+if v_uid is null or v_uid is distinct from p_expected_user_id\s+or not public.nsh_password_ready\(v_uid\) then\s+raise exception .*'42501'/);
  }
});

test("restrictive policies complement ownership for every table and attempts stay append-only", () => {
  assert(sql.includes("auth.uid() = p_expected_user_id"));
  assert(sql.includes(`(auth.jwt()->'amr') @> '[{"method":"password"}]'::jsonb`));
  for (const table of ["arcade_round_progress","assessment_attempts","assessment_question_flags"]) {
    assert(base.includes(`alter table public.${table} enable row level security;`));
    const policy = sql.split(`create policy nsh_password_required on public.${table}`)[1].split(";")[0];
    assert.match(policy,/as restrictive for all to authenticated/);
    assert.equal(policy.match(/nsh_password_ready\(auth.uid\(\)\)/g).length,2);
  }
  assert.match(sql,/revoke all on public.assessment_attempts from public, anon, authenticated;\s+grant select, insert on public.assessment_attempts to authenticated;/);
});
