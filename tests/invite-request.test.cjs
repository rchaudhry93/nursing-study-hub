const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Sync = require("../assets/study-sync.js");
const Fake = require("../dev/fake-study-adapter.js");

const ROOT = path.resolve(__dirname, "..");

test("invite_requests SQL migration enforces RLS, revokes table grants, and hardens submit_invite_request RPC", () => {
  const sql = fs.readFileSync(
    path.join(ROOT, "supabase/migrations/20261215000002_invite_requests.sql"),
    "utf8"
  );
  assert(sql.includes("alter table public.invite_requests enable row level security;"));
  assert(sql.includes("revoke all on table public.invite_requests from public, anon, authenticated;"));
  assert.match(sql, /create or replace function public\.submit_invite_request\(/);
  assert.match(sql, /security definer\s+set search_path = public, pg_temp/);
  assert(sql.includes("if v_honeypot <> '' then"));
  assert(sql.includes("interval '10 minutes'"));
  assert(sql.includes("v_recent_count >= 30"));
  assert(sql.includes("revoke all on function public.submit_invite_request(text, text, text, text) from public;"));
  assert(sql.includes("grant execute on function public.submit_invite_request(text, text, text, text) to anon, authenticated;"));
});

test("controller.submitInviteRequest validates input, stores request, handles honeypot, and deduplicates within cooldown", async () => {
  let clock = 1_700_000_000_000;
  const backend = Fake.createFakeStudyBackend({ now: () => clock });
  const storage = Fake.createMemoryStorage();
  const adapter = backend.createClientAdapter({ storage });
  const controller = Sync.createStudySyncController({ adapter, storage });
  await controller.init();

  // Rejects blank name & invalid email before RPC
  const badName = await controller.submitInviteRequest({ fullName: "   ", email: "alex@school.edu" });
  assert.equal(badName.ok, false);
  assert.equal(badName.code, "INVALID_NAME");

  const badEmail = await controller.submitInviteRequest({ fullName: "Alex Rivera", email: "not-an-email" });
  assert.equal(badEmail.ok, false);
  assert.equal(badEmail.code, "INVALID_EMAIL");

  // Honeypot silently succeeds without writing a row
  const bot = await controller.submitInviteRequest({
    fullName: "Spam Bot",
    email: "bot@spam.test",
    note: "hi",
    website: "https://spam.invalid"
  });
  assert.equal(bot.ok, true);
  assert.equal(backend.getInviteRequests().length, 0);

  // Valid request succeeds and stores trimmed/lowercased fields
  const res1 = await controller.submitInviteRequest({
    fullName: "  Alex Rivera ",
    email: "  Alex.Rivera@School.EDU ",
    note: "  N2 Spring 2027  "
  });
  assert.equal(res1.ok, true);
  assert.equal(backend.getInviteRequests().length, 1);
  assert.deepEqual(
    {
      fullName: backend.getInviteRequests()[0].fullName,
      email: backend.getInviteRequests()[0].email,
      note: backend.getInviteRequests()[0].note,
      status: backend.getInviteRequests()[0].status
    },
    {
      fullName: "Alex Rivera",
      email: "alex.rivera@school.edu",
      note: "N2 Spring 2027",
      status: "pending"
    }
  );

  // Rapid duplicate within 10-minute cooldown deduplicates without creating a second row
  clock += 60_000;
  const res2 = await controller.submitInviteRequest({
    fullName: "Alex Rivera",
    email: "alex.rivera@school.edu",
    note: "Updated note"
  });
  assert.equal(res2.ok, true);
  assert.equal(res2.deduplicated, true);
  assert.equal(backend.getInviteRequests().length, 1);
  assert.equal(backend.getInviteRequests()[0].note, "N2 Spring 2027");
});

test("controller.submitInviteRequest returns graceful UNAVAILABLE message when Supabase is unconfigured", async () => {
  const storage = Fake.createMemoryStorage();
  const adapter = Sync.createSupabaseStudyAdapter({ config: { url: "", publishableKey: "" } });
  const controller = Sync.createStudySyncController({ adapter, storage });
  await controller.init();

  const res = await controller.submitInviteRequest({
    fullName: "Alex Rivera",
    email: "alex@school.edu",
    note: "N1 Fall 2026"
  });
  assert.equal(res.ok, false);
  assert.equal(res.code, "UNAVAILABLE");
  assert.match(res.message, /unavailable/i);
});

test("account-ui.js exposes Request an invite button and form fields cleanly", () => {
  const uiCode = fs.readFileSync(path.join(ROOT, "assets/account-ui.js"), "utf8");
  assert(uiCode.includes('data-nsh-view="request-invite">Request an invite</button>'));
  assert(uiCode.includes('id="nsh-request-invite-form"'));
  assert(uiCode.includes('name="fullName"'));
  assert(uiCode.includes('name="note"'));
  assert(uiCode.includes('class="nsh-hp"'));
  assert(uiCode.includes("controller.submitInviteRequest("));
});
