/*
 * NSH-ARCADE-SYNC-01 · Live / Local Supabase Integration & RLS Verification Script
 *
 * Uses ONLY the browser publishable key and two ordinary synthetic test accounts
 * (NEVER a service-role key) so real Supabase Auth and PostgreSQL RLS policies
 * are verified end-to-end.
 *
 * Usage (Node.js 18+):
 *   SUPABASE_URL="http://127.0.0.1:54321" \
 *   SUPABASE_PUBLISHABLE_KEY="<anon-or-publishable-key>" \
 *   TEST_USER_A_EMAIL="student-a@example.test" \
 *   TEST_USER_A_PASSWORD="<password-a>" \
 *   TEST_USER_B_EMAIL="student-b@example.test" \
 *   TEST_USER_B_PASSWORD="<password-b>" \
 *   node scripts/verify-supabase-live.cjs
 */
"use strict";

const assert = require("node:assert/strict");
const crypto = require("node:crypto");

const SUPABASE_URL = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || "";
const USER_A = {
  email: process.env.TEST_USER_A_EMAIL || "",
  password: process.env.TEST_USER_A_PASSWORD || ""
};
const USER_B = {
  email: process.env.TEST_USER_B_EMAIL || "",
  password: process.env.TEST_USER_B_PASSWORD || ""
};

for (const [label, value] of [
  ["SUPABASE_URL", SUPABASE_URL],
  ["SUPABASE_PUBLISHABLE_KEY", PUBLISHABLE_KEY],
  ["TEST_USER_A_EMAIL", USER_A.email],
  ["TEST_USER_A_PASSWORD", USER_A.password],
  ["TEST_USER_B_EMAIL", USER_B.email],
  ["TEST_USER_B_PASSWORD", USER_B.password]
]) {
  if (!value) {
    console.error(`Missing required environment variable: ${label}`);
    process.exit(2);
  }
}

async function api(path, { method = "GET", token = null, body = undefined, prefer = null } = {}) {
  const headers = {
    apikey: PUBLISHABLE_KEY,
    "Content-Type": "application/json"
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (prefer) headers.Prefer = prefer;
  const res = await fetch(`${SUPABASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: res.status, ok: res.ok, data: json };
}

async function signIn(creds) {
  const res = await api("/auth/v1/token?grant_type=password", {
    method: "POST",
    body: { email: creds.email, password: creds.password }
  });
  assert(res.ok && res.data && res.data.access_token && res.data.user?.id, `Sign-in failed for ${creds.email}: ${JSON.stringify(res.data)}`);
  return { token: res.data.access_token, userId: res.data.user.id };
}

async function main() {
  console.log("1. Verifying anonymous access is denied on all student-data tables and RPCs...");
  for (const table of ["arcade_round_progress", "assessment_attempts", "assessment_question_flags"]) {
    const anonGet = await api(`/rest/v1/${table}?select=*`);
    assert(anonGet.status === 401 || anonGet.status === 403, `Expected anon denied on ${table}, got ${anonGet.status}`);
  }
  const anonRpc = await api("/rest/v1/rpc/apply_arcade_round_mutation", {
    method: "POST",
    body: {
      p_expected_user_id: crypto.randomUUID(),
      p_round_key: "cases-lunch-is-untouched",
      p_kind: "mark_missed",
      p_client_version: Date.now(),
      p_mutation_id: crypto.randomUUID(),
      p_flagged: null
    }
  });
  assert(anonRpc.status === 401 || anonRpc.status === 403, `Expected anon denied on RPC, got ${anonRpc.status}`);
  console.log("   PASS: anonymous access denied.");

  console.log("2. Signing in as synthetic User A and writing Arcade progress, attempt, and flags...");
  const a = await signIn(USER_A);
  const v1 = Date.now();
  const v2 = v1 + 100;
  const roundKey = `verify-live-${crypto.randomUUID().slice(0, 8)}`;

  const flagOn = await api("/rest/v1/rpc/apply_arcade_round_mutation", {
    method: "POST",
    token: a.token,
    body: { p_expected_user_id: a.userId, p_round_key: roundKey, p_kind: "set_flag", p_client_version: v1, p_mutation_id: crypto.randomUUID(), p_flagged: true }
  });
  assert(flagOn.ok && flagOn.data[0].flagged === true, "User A flag failed");

  const flagOff = await api("/rest/v1/rpc/apply_arcade_round_mutation", {
    method: "POST",
    token: a.token,
    body: { p_expected_user_id: a.userId, p_round_key: roundKey, p_kind: "set_flag", p_client_version: v2, p_mutation_id: crypto.randomUUID(), p_flagged: false }
  });
  assert(flagOff.ok && flagOff.data[0].flagged === false, "User A unflag failed");

  const staleRetry = await api("/rest/v1/rpc/apply_arcade_round_mutation", {
    method: "POST",
    token: a.token,
    body: { p_expected_user_id: a.userId, p_round_key: roundKey, p_kind: "set_flag", p_client_version: v1, p_mutation_id: crypto.randomUUID(), p_flagged: true }
  });
  assert(staleRetry.ok && staleRetry.data[0].stale === true && staleRetry.data[0].flagged === false, "Stale flag retry overwrote unflag");

  const attemptId = crypto.randomUUID();
  const attemptBody = {
    p_expected_user_id: a.userId,
    p_attempt_id: attemptId,
    p_assessment_id: "demo-assessment",
    p_assessment_version: "1",
    p_score: 1,
    p_max_score: 2,
    p_completed_at: new Date().toISOString(),
    p_metadata: { source: "verify-supabase-live" }
  };
  const save1 = await api("/rest/v1/rpc/save_assessment_attempt", { method: "POST", token: a.token, body: attemptBody });
  assert(save1.ok && save1.data[0].deduplicated === false, "First attempt save failed");
  const save2 = await api("/rest/v1/rpc/save_assessment_attempt", { method: "POST", token: a.token, body: attemptBody });
  assert(save2.ok && save2.data[0].deduplicated === true, "Retry attempt did not deduplicate");

  const qFlag = await api("/rest/v1/rpc/set_assessment_question_flag", {
    method: "POST",
    token: a.token,
    body: {
      p_expected_user_id: a.userId,
      p_assessment_id: "demo-assessment",
      p_question_id: "demo-q02",
      p_flagged: true,
      p_flag_version: v1,
      p_mutation_id: crypto.randomUUID()
    }
  });
  assert(qFlag.ok && qFlag.data[0].flagged === true, "User A question flag failed");
  console.log("   PASS: User A writes, stale-flag rejection, and attempt deduplication succeeded.");

  console.log("3. Signing in as synthetic User B and asserting RLS isolation against User A...");
  const b = await signIn(USER_B);

  const bReadArcade = await api(`/rest/v1/arcade_round_progress?round_key=eq.${encodeURIComponent(roundKey)}`, { token: b.token });
  assert(bReadArcade.ok && Array.isArray(bReadArcade.data) && bReadArcade.data.length === 0, "User B must not see User A arcade row");

  const bReadAttempt = await api(`/rest/v1/assessment_attempts?attempt_id=eq.${encodeURIComponent(attemptId)}`, { token: b.token });
  assert(bReadAttempt.ok && Array.isArray(bReadAttempt.data) && bReadAttempt.data.length === 0, "User B must not see User A attempt");

  const bReadFlags = await api(`/rest/v1/assessment_question_flags?user_id=eq.${encodeURIComponent(a.userId)}`, { token: b.token });
  assert(bReadFlags.ok && Array.isArray(bReadFlags.data) && bReadFlags.data.length === 0, "User B must not see User A flags");

  const bForgeInsert = await api("/rest/v1/arcade_round_progress", {
    method: "POST",
    token: b.token,
    body: { user_id: a.userId, round_key: "forged-by-b", flagged: true }
  });
  assert(!bForgeInsert.ok && (bForgeInsert.status === 401 || bForgeInsert.status === 403), `Expected RLS rejection on forged insert, got ${bForgeInsert.status}`);

  const bForgeUpdate = await api(`/rest/v1/arcade_round_progress?user_id=eq.${encodeURIComponent(a.userId)}&round_key=eq.${encodeURIComponent(roundKey)}`, {
    method: "PATCH",
    token: b.token,
    prefer: "return=representation",
    body: { flagged: true }
  });
  assert(bForgeUpdate.ok && Array.isArray(bForgeUpdate.data) && bForgeUpdate.data.length === 0, "User B must update 0 of User A's rows");
  console.log("   PASS: User B cannot read, forge-insert, or modify User A's rows.");

  console.log("4. Cleaning up User A's synthetic Arcade test row...");
  await api(`/rest/v1/arcade_round_progress?round_key=eq.${encodeURIComponent(roundKey)}`, {
    method: "DELETE",
    token: a.token
  });

  console.log("\nPASS: Live Supabase Auth, RLS isolation, conflict handling, and deduplication checks succeeded.");
}

main().catch((err) => {
  console.error("LIVE VERIFICATION FAILURE:", err && err.stack ? err.stack : err);
  process.exit(1);
});
