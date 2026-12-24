"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const Sync = require(path.join(__dirname, "..", "assets", "study-sync.js"));

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(String(k), String(v));
    },
    removeItem(k) {
      map.delete(String(k));
    },
    dump() {
      return Object.fromEntries(map.entries());
    }
  };
}

function createMockLocationAndHistory(urlString) {
  const parsed = new URL(urlString);
  const loc = {
    origin: parsed.origin,
    protocol: parsed.protocol,
    pathname: parsed.pathname,
    search: parsed.search,
    hash: parsed.hash,
    get href() {
      return this.origin + this.pathname + this.search + this.hash;
    }
  };
  const historyCalls = [];
  const hist = {
    replaceState(state, title, nextUrl) {
      historyCalls.push({ state, title, nextUrl });
      const resolved = new URL(nextUrl, loc.origin);
      loc.pathname = resolved.pathname;
      loc.search = resolved.search;
      loc.hash = resolved.hash;
    }
  };
  return { loc, hist, historyCalls };
}

function createMockSupabaseEnv(options) {
  const opts = options || {};
  const calls = {
    createClient: [],
    getSession: 0,
    signInWithPassword: [],
    signOut: 0,
    verifyOtp: [],
    updateUser: [],
    resetPasswordForEmail: [],
    fetchArcadeProgress: 0
  };
  let main, isolated;
  function makeClient(privateSetup, recovery) {
    let authListener = null;
    let currentSession = privateSetup ? (recovery ? opts.recovery : null) : opts.initialSession || null;

    const mockClient = {
      auth: {
        async getSession() {
          calls.getSession += 1;
          if (opts.getSessionImpl) return opts.getSessionImpl(authListener);
          return { data: { session: currentSession }, error: null };
        },
        onAuthStateChange(cb) {
          authListener = cb;
          if (opts.emitInitialSession) {
            cb("INITIAL_SESSION", currentSession);
          }
          return {
            data: {
              subscription: {
                unsubscribe() {
                  authListener = null;
                }
              }
            }
          };
        },
        async signInWithPassword(payload) {
          calls.signInWithPassword.push(payload);
          if (privateSetup) {
            assert.equal(payload.email, currentSession.user.email);
            return {data:{session:currentSession}};
          }
          if (opts.signInImpl) return opts.signInImpl(payload, authListener);
          const user = { id: "11111111-1111-4111-8111-111111111111", email: payload.email };
          currentSession = { user };
          if (authListener) authListener("SIGNED_IN", currentSession);
          return { data: { session: currentSession, user }, error: null };
        },
        async setSession() {
          currentSession = isolated.session;
          if (authListener) authListener("SIGNED_IN", currentSession);
          return { data: { session: currentSession } };
        },
        async signOut(options) {
          assert.equal(options.scope, "local");
          if (opts.signOutImpl) return opts.signOutImpl();
          calls.signOut += 1;
          currentSession = null;
          if (authListener) authListener("SIGNED_OUT", null);
          return { error: null };
        },
        async resetPasswordForEmail(email, resetOpts) {
          calls.resetPasswordForEmail.push({ email, resetOpts });
          return { data: {}, error: null };
        },
        async verifyOtp(payload) {
          calls.verifyOtp.push(payload);
          if (opts.verifyOtpImpl) {
            const res = await opts.verifyOtpImpl(payload, authListener);
            if (res && !res.error && res.data && (res.data.session || res.data.user)) {
              currentSession = res.data.session || { user: res.data.user };
            }
            return res;
          }
          const user = { id: "22222222-2222-4222-8222-222222222222", email: "invitee@example.invalid" };
          currentSession = { user };
          if (authListener) authListener("SIGNED_IN", currentSession);
          return { data: { session: currentSession, user }, error: null };
        },
        async updateUser(payload) {
          calls.updateUser.push(payload);
          if (opts.updateUserImpl) return opts.updateUserImpl(payload, authListener, currentSession);
          const user = (currentSession && currentSession.user) || {
            id: "22222222-2222-4222-8222-222222222222",
            email: "invitee@example.invalid"
          };
          if (authListener) authListener("USER_UPDATED", { user });
          return { data: { user }, error: null };
        }
      },
      get session() { return currentSession; },
      set session(value) { currentSession = value; },
      emit(event) { if (authListener) authListener(event, currentSession); },
      async rpc(name, params) {
        assert.equal(name, "nsh_password_ready");
        return { data: opts.ready !== false && currentSession?.user.id === params.p_expected_user_id };
      },
      from() {
        return {
          select() {
            calls.fetchArcadeProgress += 1;
            return { eq() { return Promise.resolve({ data: [], error: null }); } };
          }
        };
      }
    };

  return mockClient;
  }
  const sdk = {
    createClient(url, key, clientOpts) {
      calls.createClient.push({ url, key, clientOpts });
      if (clientOpts.auth.persistSession) return main = makeClient(false);
      return isolated = makeClient(true, clientOpts.auth.detectSessionInUrl);
    }
  };

  const adapter = Sync.createSupabaseStudyAdapter({
    config: {
      url: "https://synthetic-project.supabase.invalid",
      publishableKey: "sb_publishable_synthetic_key_only"
    },
    globalObj: { supabase: sdk, URLSearchParams, location: {hash: opts.recovery ? "#type=recovery&access_token=synthetic" : ""} }
  });

  return {
    calls,
    adapter,
    get shared() { return main.session; },
    triggerAuthEvent(event, session) {
      main.session = session;
      main.emit(event);
    },
    setSession(session) { main.session = session; }
  };
}

// ============================================================================
// 1. Provider template & HTTPS redirect configuration
// ============================================================================

test("provider invite template avoids ConfirmationURL, uses SiteURL fragment TokenHash and Token fallback", () => {
  const templatePath = path.join(__dirname, "..", "supabase", "templates", "invite.html");
  const html = fs.readFileSync(templatePath, "utf8");

  assert.equal(html.includes("ConfirmationURL"), false, "template must never use ConfirmationURL");
  assert.equal(
    html.includes("{{ .SiteURL }}#invite_token_hash={{ .TokenHash }}&type=invite"),
    true,
    "template must use SiteURL fragment with TokenHash and type=invite"
  );
  assert.equal(html.includes("{{ .Token }}"), true, "template must provide 6-digit Token fallback");

  const configPath = path.join(__dirname, "..", "supabase", "invite-redirect-config.example.toml");
  const toml = fs.readFileSync(configPath, "utf8");
  assert.equal(toml.includes("https://"), true, "staging redirect config must use HTTPS");
  assert.equal(toml.includes("./templates/invite.html"), true);
});

test("isHostedHttpsUrl accepts hosted staging HTTPS URLs and rejects loopback, HTTP, placeholders, and token URLs", () => {
  assert.equal(Sync.isHostedHttpsUrl("https://staging.example.invalid/nursing-study-hub/"), true);
  assert.equal(Sync.isHostedHttpsUrl("https://hub-staging.nursing-study.org/index.html"), true);

  assert.equal(Sync.isHostedHttpsUrl("http://staging.example.invalid/"), false);
  assert.equal(Sync.isHostedHttpsUrl("https://localhost:3000/"), false);
  assert.equal(Sync.isHostedHttpsUrl("https://127.0.0.1:54321/"), false);
  assert.equal(Sync.isHostedHttpsUrl("https://[::1]/"), false);
  assert.equal(Sync.isHostedHttpsUrl("https://0.0.0.0/"), false);
  assert.equal(Sync.isHostedHttpsUrl("https://STAGING_HOST.example.invalid/"), false);
  assert.equal(Sync.isHostedHttpsUrl("https://YOUR_PROJECT_REF.supabase.co"), false);
  assert.equal(
    Sync.isHostedHttpsUrl("https://staging.example.invalid/#invite_token_hash=secret&type=invite"),
    false
  );
});

// ============================================================================
// 2. No automatic redemption & URL scrubbing (history, referrers, caches, frames)
// ============================================================================

test("passive page load with invite URL scrubs history immediately and NEVER calls verifyOtp automatically", async () => {
  const secretHash = "synthetic-hash-never-leak-987654";
  const { loc, hist, historyCalls } = createMockLocationAndHistory(
    `https://staging.example.invalid/hub/?tab=arcade#invite_token_hash=${secretHash}&type=invite`
  );
  const storage = createMemoryStorage();
  const env = createMockSupabaseEnv({ emitInitialSession: true });
  const controller = Sync.createStudySyncController({ adapter: env.adapter, storage });

  const urlRes = controller.stageInviteFromUrl(loc, hist);
  assert.equal(urlRes.kind, "invite");
  assert.equal(urlRes.staged, true);
  assert.equal(urlRes.scrubbed, true);
  assert.equal(urlRes.cleanUrl, "/hub/?tab=arcade");
  assert.equal(historyCalls.length, 1);
  assert.equal(loc.href, "https://staging.example.invalid/hub/?tab=arcade");
  assert.equal(loc.href.includes(secretHash), false);
  assert.equal(JSON.stringify(urlRes).includes(secretHash), false, "stageInviteFromUrl must not echo tokenHash");

  // Complete init (simulating passive prefetch / initial page load)
  const state = await controller.init();
  assert.equal(state.authStatus, "invite-confirm");
  assert.equal(state.hasPendingInvite, true);
  assert.equal(state.inviteSessionConflict, false);
  assert.equal(env.calls.verifyOtp.length, 0, "verifyOtp must NOT be called without explicit user action");
  assert.equal(env.calls.updateUser.length, 0);

  // Verify secrets never appear in controller state, local storage, or iframe messages
  assert.equal(JSON.stringify(state).includes(secretHash), false);
  assert.equal(JSON.stringify(storage.dump()).includes(secretHash), false);
  assert.equal(Object.keys(storage.dump()).length, 0, "no local cache written during invite-confirm");

  const iframePayload = Sync.sanitizeStateForIframe(state, false);
  assert.equal(Sync.validateFrameMessage(iframePayload, "parent-to-iframe"), true);
  assert.equal(iframePayload.authStatus, "invite-confirm");
  assert.equal(iframePayload.userLabel, "");
  assert.equal(iframePayload.progress, null);
  assert.equal(JSON.stringify(iframePayload).includes(secretHash), false);

  // Verify frame validator explicitly rejects forbidden invite/OTP/password fields
  assert.equal(
    Sync.validateFrameMessage({ ...iframePayload, invite_token_hash: secretHash }, "parent-to-iframe"),
    false
  );
  assert.equal(
    Sync.validateFrameMessage({ ...iframePayload, token_hash: secretHash }, "parent-to-iframe"),
    false
  );
  assert.equal(
    Sync.validateFrameMessage({ ...iframePayload, otp: "123456" }, "parent-to-iframe"),
    false
  );
});

test("query-based invite links are also parsed and scrubbed while preserving unrelated params and hash", () => {
  const secretHash = "synthetic-query-hash-111222";
  const { loc, hist } = createMockLocationAndHistory(
    `https://staging.example.invalid/hub/?view=cards&invite_token_hash=${secretHash}&type=invite#section`
  );
  const parsed = Sync.parseAndScrubInviteUrl(loc, hist);
  assert.equal(parsed.kind, "invite");
  assert.equal(parsed.tokenHash, secretHash);
  assert.equal(parsed.cleanUrl, "/hub/?view=cards#section");
  assert.equal(loc.search, "?view=cards");
  assert.equal(loc.hash, "#section");
});

test("SDK script loader enforces referrerPolicy = no-referrer", async () => {
  const appended = [];
  const doc = {
    querySelector() {
      return null;
    },
    createElement(tag) {
      const listeners = {};
      return {
        tagName: tag.toUpperCase(),
        dataset: {},
        addEventListener(ev, fn) {
          listeners[ev] = fn;
        },
        trigger(ev) {
          if (listeners[ev]) listeners[ev]();
        }
      };
    },
    head: {
      appendChild(el) {
        appended.push(el);
        queueMicrotask(() => el.trigger("load"));
      }
    }
  };

  const globalObj = {};
  const adapter = Sync.createSupabaseStudyAdapter({
    config: {
      url: "https://synthetic-project.supabase.invalid",
      publishableKey: "sb_publishable_synthetic_key_only",
      sdkUrl: "https://cdn.example.invalid/supabase.js"
    },
    globalObj,
    document: doc
  });
  await adapter.init();
  assert.equal(appended.length, 1);
  assert.equal(appended[0].referrerPolicy, "no-referrer");
});

// ============================================================================
// 3. Invite activation success (token_hash link & 6-digit manual code fallback)
// ============================================================================

test("explicit user submit redeems token_hash once via verifyOtp, sets initial password, and signs in", async () => {
  const secretHash = "synthetic-hash-activate-001";
  const { loc, hist } = createMockLocationAndHistory(
    `https://staging.example.invalid/hub/#invite_token_hash=${secretHash}&type=invite`
  );
  const storage = createMemoryStorage();
  const env = createMockSupabaseEnv();
  const controller = Sync.createStudySyncController({ adapter: env.adapter, storage });

  controller.stageInviteFromUrl(loc, hist);
  await controller.init();
  assert.equal(env.calls.verifyOtp.length, 0);

  // Weak password must be rejected BEFORE spending the one-time OTP token
  const weakRes = await controller.completeInviteSetup({ password: "short" });
  assert.equal(weakRes.ok, false);
  assert.equal(weakRes.code, "WEAK_PASSWORD");
  assert.equal(env.calls.verifyOtp.length, 0, "weak password must not spend OTP");

  const okRes = await controller.completeInviteSetup({ password: "StrongFirstPassword1!" });
  assert.equal(okRes.ok, true);
  assert.equal(env.calls.verifyOtp.length, 1);
  assert.deepEqual(env.calls.verifyOtp[0], { token_hash: secretHash, type: "invite" });
  assert.equal(env.calls.updateUser.length, 1);
  assert.deepEqual(env.calls.updateUser[0], { password: "StrongFirstPassword1!" });

  const state = controller.getState();
  assert.equal(state.authStatus, "signed-in");
  assert.equal(state.user.email, "invitee@example.invalid");
  assert.equal(state.hasPendingInvite, false);
  assert.equal(JSON.stringify(storage.dump()).includes(secretHash), false);
  assert.equal(JSON.stringify(storage.dump()).includes("StrongFirstPassword1!"), false);
});

test("manual 6-digit invite code fallback verifies with email + token and sets password", async () => {
  const env = createMockSupabaseEnv();
  const controller = Sync.createStudySyncController({ adapter: env.adapter });
  await controller.init();
  assert.equal(controller.getState().authStatus, "signed-out");

  const res = await controller.completeInviteSetup({
    email: "invitee@example.invalid",
    token: "654321",
    password: "ValidPassword123!"
  });
  assert.equal(res.ok, true);
  assert.equal(env.calls.verifyOtp.length, 1);
  assert.deepEqual(env.calls.verifyOtp[0], {
    email: "invitee@example.invalid",
    token: "654321",
    type: "invite"
  });
  assert.equal(env.calls.updateUser.length, 1);
  assert.equal(controller.getState().authStatus, "signed-in");
});

// ============================================================================
// 4. Retryable password failure without spending another invite
// ============================================================================

test("retryable updateUser failure after verifyOtp stays in invite-password and retries without calling verifyOtp again", async () => {
  const storage = createMemoryStorage();
  let updateAttempt = 0;
  const env = createMockSupabaseEnv({
    async updateUserImpl(payload, authListener, session) {
      updateAttempt += 1;
      if (updateAttempt === 1) {
        return {
          data: { user: null },
          error: {
            code: "weak_password",
            message: `Password rejected (${payload.password}) — choose a stronger password.`
          }
        };
      }
      if (authListener) authListener("USER_UPDATED", session);
      return { data: { user: session.user }, error: null };
    }
  });

  const controller = Sync.createStudySyncController({ adapter: env.adapter, storage });
  controller.stageInviteTokenHash("synthetic-hash-retry-002");
  await controller.init();

  const firstTry = await controller.completeInviteSetup({ password: "PasswordWeak123" });
  assert.equal(firstTry.ok, false);
  assert.equal(firstTry.stage, "password");
  assert.equal(firstTry.retryable, true);
  assert.equal(firstTry.message.includes("PasswordWeak123"), false, "error message must redact echoed password");
  assert.equal(env.calls.verifyOtp.length, 1);
  assert.equal(env.calls.updateUser.length, 1);

  const midState = controller.getState();
  assert.equal(midState.authStatus, "invite-password");
  assert.equal(midState.hasPendingInvite, false, "spent token hash must be cleared from memory");
  assert.equal(midState.arcadeSnapshot, null, "sync must remain held until first password succeeds");
  assert.equal(Object.keys(storage.dump()).length, 0, "no local cache written before password succeeds");

  // Retry via completeInvitePasswordOnly: MUST NOT call verifyOtp again
  const retryRes = await controller.completeInvitePasswordOnly("MuchStrongerPass99!");
  assert.equal(retryRes.ok, true);
  assert.equal(env.calls.verifyOtp.length, 1, "verifyOtp must NOT be called a second time on password retry");
  assert.equal(env.calls.updateUser.length, 2);
  assert.equal(controller.getState().authStatus, "signed-in");
});

// ============================================================================
// 5. Stale, expired, consumed, or malformed invite links
// ============================================================================

test("otp_expired from verifyOtp surfaces clear error, clears staged token, and never calls updateUser", async () => {
  const secretHash = "synthetic-expired-hash-404";
  const env = createMockSupabaseEnv({
    async verifyOtpImpl() {
      return {
        data: { session: null, user: null },
        error: {
          code: "otp_expired",
          message: `Email link ${secretHash} is invalid or has expired`
        }
      };
    }
  });

  const controller = Sync.createStudySyncController({ adapter: env.adapter });
  controller.stageInviteTokenHash(secretHash);
  await controller.init();

  const res = await controller.completeInviteSetup({ password: "ValidPassword123!" });
  assert.equal(res.ok, false);
  assert.equal(res.stage, "verify");
  assert.equal(res.expired, true);
  assert.equal(res.message.includes(secretHash), false, "must never echo tokenHash in error message");
  assert.equal(env.calls.verifyOtp.length, 1);
  assert.equal(env.calls.updateUser.length, 0);

  const state = controller.getState();
  assert.equal(state.authStatus, "signed-out");
  assert.equal(state.hasPendingInvite, false);
});

test("URL error redirect with otp_expired and type=invite is scrubbed and surfaced without calling verifyOtp", async () => {
  const { loc, hist } = createMockLocationAndHistory(
    "https://staging.example.invalid/hub/#type=invite&error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired"
  );
  const env = createMockSupabaseEnv();
  const controller = Sync.createStudySyncController({ adapter: env.adapter });

  const parsed = controller.stageInviteFromUrl(loc, hist);
  assert.equal(parsed.kind, "error");
  assert.equal(parsed.code, "OTP_EXPIRED");
  assert.equal(parsed.expired, true);
  assert.equal(parsed.scrubbed, true);
  assert.equal(loc.hash, "");

  const state = await controller.init();
  assert.equal(state.authStatus, "signed-out");
  assert.equal(state.inviteError.length > 0, true);
  assert.equal(env.calls.verifyOtp.length, 0);
});

test("incomplete invite URL (type=invite with missing token hash) is scrubbed and reports invalid link", () => {
  const { loc, hist } = createMockLocationAndHistory(
    "https://staging.example.invalid/hub/?type=invite"
  );
  const parsed = Sync.parseAndScrubInviteUrl(loc, hist);
  assert.equal(parsed.kind, "error");
  assert.equal(parsed.code, "INVALID_INVITE_LINK");
  assert.equal(loc.search, "");
});

// ============================================================================
// 6. Guards against signed-in session for a different user
// ============================================================================

test("signed-in session for another user blocks invite redemption until explicit sign-out", async () => {
  const userA = { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", email: "student-a@example.invalid" };
  const userB = { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", email: "student-b@example.invalid" };
  const { loc, hist } = createMockLocationAndHistory(
    "https://staging.example.invalid/hub/#invite_token_hash=synthetic-hash-for-b&type=invite"
  );
  const env = createMockSupabaseEnv({
    initialSession: { user: userA },
    async verifyOtpImpl(payload, authListener) {
      if (authListener) authListener("SIGNED_IN", { user: userB });
      return { data: { session: { user: userB }, user: userB }, error: null };
    }
  });

  const controller = Sync.createStudySyncController({ adapter: env.adapter });
  controller.stageInviteFromUrl(loc, hist);
  const initState = await controller.init();

  // User A stays signed in; conflict is surfaced; zero verifyOtp calls
  assert.equal(initState.authStatus, "signed-in");
  assert.equal(initState.user.id, userA.id);
  assert.equal(initState.hasPendingInvite, true);
  assert.equal(initState.inviteSessionConflict, true);
  assert.equal(env.calls.verifyOtp.length, 0);

  // Direct attempt to redeem while User A is signed in MUST be blocked
  const blockedRes = await controller.completeInviteSetup({ password: "NewPassword123!" });
  assert.equal(blockedRes.ok, false);
  assert.equal(blockedRes.code, "ACTIVE_SESSION_CONFLICT");
  assert.equal(env.calls.verifyOtp.length, 0);
  assert.equal(controller.getState().user.id, userA.id);

  // Explicit signOutForInvite signs out User A and preserves staged invite for User B
  const signOutRes = await controller.signOutForInvite();
  assert.equal(signOutRes.ok, true);
  assert.equal(env.calls.signOut, 1);
  assert.equal(controller.getState().authStatus, "invite-confirm");
  assert.equal(controller.getState().user, null);
  assert.equal(controller.getState().hasPendingInvite, true);

  // Now User B explicitly activates
  const activateRes = await controller.completeInviteSetup({ password: "StudentBPassword1!" });
  assert.equal(activateRes.ok, true);
  assert.equal(env.calls.verifyOtp.length, 1);
  assert.equal(controller.getState().authStatus, "signed-in");
  assert.equal(controller.getState().user.id, userB.id);
});

test("cancelInvite while signed in as User A discards staged invite and preserves User A session", async () => {
  const userA = { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", email: "student-a@example.invalid" };
  const env = createMockSupabaseEnv({ initialSession: { user: userA } });
  const controller = Sync.createStudySyncController({ adapter: env.adapter });
  await controller.init();

  controller.stageInviteTokenHash("synthetic-hash-cancel-me");
  assert.equal(controller.getState().inviteSessionConflict, true);

  controller.cancelInvite();
  assert.equal(controller.getState().authStatus, "signed-in");
  assert.equal(controller.getState().user.id, userA.id);
  assert.equal(controller.getState().hasPendingInvite, false);
  assert.equal(controller.getState().inviteSessionConflict, false);
  assert.equal(env.calls.verifyOtp.length, 0);
});

// ============================================================================
// 7. Guards against concurrent auth events & parallel submissions
// ============================================================================

test("concurrent double-submit of completeInviteSetup blocks second call and only calls verifyOtp once", async () => {
  let releaseVerify;
  const verifyGate = new Promise((resolve) => {
    releaseVerify = resolve;
  });

  const env = createMockSupabaseEnv({
    async verifyOtpImpl(payload, authListener) {
      await verifyGate;
      const user = { id: "33333333-3333-4333-8333-333333333333", email: "invitee@example.invalid" };
      if (authListener) authListener("SIGNED_IN", { user });
      return { data: { session: { user }, user }, error: null };
    }
  });

  const controller = Sync.createStudySyncController({ adapter: env.adapter });
  controller.stageInviteTokenHash("synthetic-hash-concurrent-1");
  await controller.init();

  const firstPromise = controller.completeInviteSetup({ password: "ConcurrentPass1!" });
  const secondRes = await controller.completeInviteSetup({ password: "ConcurrentPass1!" });
  assert.equal(secondRes.ok, false);
  assert.equal(secondRes.code, "INVITE_IN_PROGRESS");

  releaseVerify();
  const firstRes = await firstPromise;
  assert.equal(firstRes.ok, true);
  assert.equal(env.calls.verifyOtp.length, 1);
  assert.equal(env.calls.updateUser.length, 1);
});

test("concurrent SIGNED_IN for a different user during invite-password aborts password setup cleanly", async () => {
  const invitee = { id: "44444444-4444-4444-8444-444444444444", email: "invitee@example.invalid" };
  const otherUser = { id: "55555555-5555-4555-8555-555555555555", email: "other@example.invalid" };
  let releaseUpdate;
  const updateGate = new Promise((resolve) => {
    releaseUpdate = resolve;
  });

  const env = createMockSupabaseEnv({
    async verifyOtpImpl(payload, authListener) {
      if (authListener) authListener("SIGNED_IN", { user: invitee });
      return { data: { session: { user: invitee }, user: invitee }, error: null };
    },
    async updateUserImpl() {
      await updateGate;
      return { data: { user: invitee }, error: null };
    }
  });

  const controller = Sync.createStudySyncController({ adapter: env.adapter });
  controller.stageInviteTokenHash("synthetic-hash-race-user");
  await controller.init();

  const setupPromise = controller.completeInviteSetup({ password: "InviteePass123!" });
  // Wait a tick so verifyOtp finishes and updatePassword is in flight
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(controller.getState().authStatus, "invite-password");

  // Simulate another browser tab signing in as a DIFFERENT user mid-setup
  env.triggerAuthEvent("SIGNED_IN", { user: otherUser });
  await new Promise(resolve => setTimeout(resolve, 5));
  releaseUpdate();

  const res = await setupPromise;
  assert.equal(res.ok, false);
  assert.equal(res.code, "STALE_SESSION");
  assert.equal(controller.getState().user.id, otherUser.id);
  assert.equal(controller.getState().authStatus, "signed-in");
});

test("concurrent SIGNED_OUT during invite-password aborts and prevents activating stale invitee", async () => {
  const invitee = { id: "66666666-6666-4666-8666-666666666666", email: "invitee@example.invalid" };
  let releaseUpdate;
  const updateGate = new Promise((resolve) => {
    releaseUpdate = resolve;
  });

  const env = createMockSupabaseEnv({
    async verifyOtpImpl(payload, authListener) {
      if (authListener) authListener("SIGNED_IN", { user: invitee });
      return { data: { session: { user: invitee }, user: invitee }, error: null };
    },
    async updateUserImpl() {
      await updateGate;
      return { data: { user: invitee }, error: null };
    }
  });

  const controller = Sync.createStudySyncController({ adapter: env.adapter });
  controller.stageInviteTokenHash("synthetic-hash-race-signout");
  await controller.init();

  const setupPromise = controller.completeInviteSetup({ password: "InviteePass123!" });
  await new Promise(resolve => setImmediate(resolve));

  env.triggerAuthEvent("SIGNED_OUT", null);
  await new Promise(resolve => setTimeout(resolve, 5));
  releaseUpdate();

  const res = await setupPromise;
  assert.equal(res.ok, false);
  assert.equal(res.code, "STALE_SESSION");
  assert.equal(controller.getState().authStatus, "signed-out");
  assert.equal(controller.getState().user, null);
});

test("updateUser returning a different user ID than verified invitee aborts with SESSION_USER_MISMATCH", async () => {
  const invitee = { id: "88888888-8888-4888-8888-888888888888", email: "invitee@example.invalid" };
  const wrongUser = { id: "99999999-9999-4999-8999-999999999999", email: "wrong@example.invalid" };
  const env = createMockSupabaseEnv({
    async verifyOtpImpl(payload, authListener) {
      if (authListener) authListener("SIGNED_IN", { user: invitee });
      return { data: { session: { user: invitee }, user: invitee }, error: null };
    },
    async updateUserImpl() {
      return { data: { user: wrongUser }, error: null };
    }
  });

  const controller = Sync.createStudySyncController({ adapter: env.adapter });
  controller.stageInviteTokenHash("synthetic-hash-mismatch-user");
  await controller.init();

  const res = await controller.completeInviteSetup({ password: "InviteePass123!" });
  assert.equal(res.ok, false);
  assert.equal(res.code, "SESSION_USER_MISMATCH");
  assert.notEqual(controller.getState().authStatus, "signed-in");
});

// ============================================================================
// 8. Regression: normal sign-in and PASSWORD_RECOVERY remain intact
// ============================================================================

test("regression: recovery URL is NOT scrubbed by invite parser and PASSWORD_RECOVERY completes via updateUser", async () => {
  const recoveryUrl = "https://staging.example.invalid/hub/#access_token=rec-tok&refresh_token=ref-tok&type=recovery";
  const { loc, hist, historyCalls } = createMockLocationAndHistory(recoveryUrl);

  const parsed = Sync.parseAndScrubInviteUrl(loc, hist);
  assert.equal(parsed.kind, "none");
  assert.equal(parsed.scrubbed, false);
  assert.equal(historyCalls.length, 0, "invite parser must leave recovery URLs untouched for detectSessionInUrl");
  assert.equal(loc.href, recoveryUrl);

  const recUser = { id: "77777777-7777-4777-8777-777777777777", email: "recovery@example.invalid" };
  const env = createMockSupabaseEnv({ recovery: {user: recUser} });
  const controller = Sync.createStudySyncController({ adapter: env.adapter });
  await controller.init();
  assert.equal(controller.getState().authStatus, "recovery");

  const res = await controller.completePasswordRecovery("RecoveredPass123!");
  assert.equal(res.ok, true);
  assert.equal(env.calls.updateUser.length, 1);
  assert.deepEqual(env.calls.updateUser[0], { password: "RecoveredPass123!" });
  assert.equal(env.calls.verifyOtp.length, 0);
  assert.equal(controller.getState().authStatus, "signed-in");
  assert.equal(controller.getState().user.id, recUser.id);
});

test("regression: normal password sign-in and sign-out remain intact", async () => {
  const env = createMockSupabaseEnv();
  const controller = Sync.createStudySyncController({ adapter: env.adapter });
  await controller.init();

  const signInRes = await controller.signIn("student@example.invalid", "ExistingPass123!");
  assert.equal(signInRes.ok, true);
  assert.equal(controller.getState().authStatus, "signed-in");
  assert.equal(env.calls.signInWithPassword.length, 1);
  assert.equal(env.calls.verifyOtp.length, 0);

  await controller.signOut();
  assert.equal(controller.getState().authStatus, "signed-out");
});

// ============================================================================
// 9. Account UI boot integration: pre-init URL scrub, dialog state & retry form
// ============================================================================

test("account-ui.js scrubs invite URL BEFORE adapter.init(), opens confirm dialog without redeeming, and retries password", async () => {
  const secretHash = "synthetic-ui-hash-777888";
  const { loc, hist } = createMockLocationAndHistory(
    `https://staging.example.invalid/hub/#invite_token_hash=${secretHash}&type=invite`
  );

  let locationSeenDuringAdapterInit = null;
  let updateAttempt = 0;
  const env = createMockSupabaseEnv({
    async updateUserImpl(payload, authListener, session) {
      updateAttempt += 1;
      if (updateAttempt === 1) {
        return { data: { user: null }, error: { code: "weak_password", message: "Try a stronger password." } };
      }
      if (authListener) authListener("USER_UPDATED", session);
      return { data: { user: session.user }, error: null };
    }
  });

  const wrappedAdapter = {
    ...env.adapter,
    async init() {
      locationSeenDuringAdapterInit = loc.href;
      return env.adapter.init();
    }
  };

  // Minimal synthetic DOM for assets/account-ui.js
  function createMockElement(tagName, id) {
    const listeners = new Map();
    const el = {
      tagName: tagName.toUpperCase(),
      id: id || "",
      className: "",
      innerHTML: "",
      textContent: "",
      title: "",
      hidden: false,
      open: false,
      dataset: {},
      attributes: {},
      children: [],
      setAttribute(k, v) {
        this.attributes[k] = String(v);
        if (k === "open") this.open = true;
      },
      removeAttribute(k) {
        delete this.attributes[k];
        if (k === "open") this.open = false;
      },
      showModal() {
        this.open = true;
      },
      close() {
        this.open = false;
      },
      appendChild(child) {
        this.children.push(child);
        return child;
      },
      prepend(child) {
        this.children.unshift(child);
        return child;
      },
      querySelector(sel) {
        if (sel === "#nsh-account-dialog-body") return dialogBody;
        return null;
      },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, []);
        listeners.get(type).push(fn);
      },
      async dispatch(type, event) {
        const list = listeners.get(type) || [];
        for (const fn of list) {
          await fn(event);
        }
      }
    };
    return el;
  }

  const trigger = createMockElement("button", "account-trigger");
  const banner = createMockElement("div", "sync-banner");
  const dialogBody = createMockElement("div", "nsh-account-dialog-body");
  let createdDialog = null;

  const mockDocument = {
    body: createMockElement("body"),
    getElementById(id) {
      if (id === "account-trigger") return trigger;
      if (id === "sync-banner") return banner;
      if (id === "nsh-account-dialog") return createdDialog;
      if (id === "nsh-account-dialog-body") return dialogBody;
      return null;
    },
    querySelector() {
      return null;
    },
    createElement(tag) {
      const el = createMockElement(tag);
      if (tag === "dialog") createdDialog = el;
      return el;
    }
  };

  const sandbox = {
    NSHStudySync: Sync,
    __NSH_TEST_ADAPTER__: wrappedAdapter,
    location: loc,
    history: hist,
    localStorage: createMemoryStorage(),
    document: mockDocument
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  const uiCode = fs.readFileSync(path.join(__dirname, "..", "assets", "account-ui.js"), "utf8");
  vm.runInNewContext(uiCode, sandbox, { filename: "assets/account-ui.js" });

  // Wait for async controller.init() inside account-ui.js to settle
  await new Promise((resolve) => setTimeout(resolve, 10));

  // 1. URL was scrubbed BEFORE adapter.init() ran (prevents Referer leak to SDK CDN)
  assert.equal(locationSeenDuringAdapterInit, "https://staging.example.invalid/hub/");
  assert.equal(locationSeenDuringAdapterInit.includes(secretHash), false);
  // 2. No automatic redemption on load; dialog opened in invite-confirm state
  assert.equal(env.calls.verifyOtp.length, 0);
  assert.equal(createdDialog.open, true);
  assert.equal(dialogBody.innerHTML.includes('id="nsh-invite-confirm-form"'), true);
  assert.equal(dialogBody.innerHTML.includes(secretHash), false);
  assert.equal(trigger.textContent, "Accept invite");

  // 3. Submit invite-confirm form -> verifyOtp succeeds, first updateUser fails -> transitions to retry form
  await dialogBody.dispatch("submit", {
    target: {
      id: "nsh-invite-confirm-form",
      elements: {
        password: { value: "WeakFirstPass1" },
        confirm: { value: "WeakFirstPass1" }
      }
    },
    preventDefault() {}
  });

  assert.equal(env.calls.verifyOtp.length, 1);
  assert.equal(env.calls.updateUser.length, 1);
  assert.equal(createdDialog.open, true);
  assert.equal(dialogBody.innerHTML.includes('id="nsh-invite-password-form"'), true);
  assert.equal(dialogBody.innerHTML.includes("Try a stronger password."), true);

  // 4. Retry password via #nsh-invite-password-form -> succeeds without calling verifyOtp again
  await dialogBody.dispatch("submit", {
    target: {
      id: "nsh-invite-password-form",
      elements: {
        password: { value: "StrongRetryPass99!" },
        confirm: { value: "StrongRetryPass99!" }
      }
    },
    preventDefault() {}
  });

  assert.equal(env.calls.verifyOtp.length, 1, "UI retry must not spend another invite");
  assert.equal(env.calls.updateUser.length, 2);
  assert.equal(createdDialog.open, false);
  assert.equal(sandbox.NSHAccountUI.controller.getState().authStatus, "signed-in");
});

test("account-ui.js surfaces signed-in session conflict and requires explicit sign-out before invite form", async () => {
  const userA = { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", email: "student-a@example.invalid" };
  const secretHash = "synthetic-ui-conflict-hash-999";
  const { loc, hist } = createMockLocationAndHistory(
    `https://staging.example.invalid/hub/#invite_token_hash=${secretHash}&type=invite`
  );
  const env = createMockSupabaseEnv({ initialSession: { user: userA } });

  function createMockElement(tagName, id) {
    const listeners = new Map();
    return {
      tagName: tagName.toUpperCase(),
      id: id || "",
      className: "",
      innerHTML: "",
      textContent: "",
      title: "",
      hidden: false,
      open: false,
      dataset: {},
      setAttribute(k) {
        if (k === "open") this.open = true;
      },
      removeAttribute(k) {
        if (k === "open") this.open = false;
      },
      showModal() {
        this.open = true;
      },
      close() {
        this.open = false;
      },
      appendChild(child) {
        return child;
      },
      prepend(child) {
        return child;
      },
      querySelector(sel) {
        if (sel === "#nsh-account-dialog-body") return dialogBody;
        return null;
      },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, []);
        listeners.get(type).push(fn);
      },
      async dispatch(type, event) {
        for (const fn of listeners.get(type) || []) {
          await fn(event);
        }
      }
    };
  }

  const trigger = createMockElement("button", "account-trigger");
  const banner = createMockElement("div", "sync-banner");
  const dialogBody = createMockElement("div", "nsh-account-dialog-body");
  let createdDialog = null;

  const mockDocument = {
    body: createMockElement("body"),
    getElementById(id) {
      if (id === "account-trigger") return trigger;
      if (id === "sync-banner") return banner;
      if (id === "nsh-account-dialog") return createdDialog;
      if (id === "nsh-account-dialog-body") return dialogBody;
      return null;
    },
    querySelector() {
      return null;
    },
    createElement(tag) {
      const el = createMockElement(tag);
      if (tag === "dialog") createdDialog = el;
      return el;
    }
  };

  const sandbox = {
    NSHStudySync: Sync,
    __NSH_TEST_ADAPTER__: env.adapter,
    location: loc,
    history: hist,
    localStorage: createMemoryStorage(),
    document: mockDocument
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  const uiCode = fs.readFileSync(path.join(__dirname, "..", "assets", "account-ui.js"), "utf8");
  vm.runInNewContext(uiCode, sandbox, { filename: "assets/account-ui.js" });
  await new Promise((resolve) => setTimeout(resolve, 10));

  assert.equal(loc.hash, "", "invite hash scrubbed before init");
  assert.equal(env.calls.verifyOtp.length, 0);
  assert.equal(createdDialog.open, true);
  assert.equal(dialogBody.innerHTML.includes('data-nsh-dialog-action="sign-out-for-invite"'), true);
  assert.equal(dialogBody.innerHTML.includes(secretHash), false);

  // Simulate user clicking "Sign out & accept invite"
  await dialogBody.dispatch("click", {
    target: {
      closest(sel) {
        if (sel === "[data-nsh-dialog-action]") {
          return { dataset: { nshDialogAction: "sign-out-for-invite" } };
        }
        return null;
      }
    }
  });

  assert.equal(env.calls.signOut, 1);
  assert.equal(env.calls.verifyOtp.length, 0, "signing out for invite must still wait for explicit activation submit");
  assert.equal(dialogBody.innerHTML.includes('id="nsh-invite-confirm-form"'), true);
});

test("lost password response never persists verification or restores a pending OTP session", async () => {
  const env = createMockSupabaseEnv({ updateUserImpl() { throw Error("Response lost"); } });
  const ctrl = Sync.createStudySyncController({adapter:env.adapter});
  await ctrl.init();
  ctrl.stageInviteTokenHash("synthetic");
  assert.equal((await ctrl.completeInviteSetup({password:"synthetic-pass"})).ok, false);
  assert.equal(env.shared, null);
  assert.equal(env.calls.fetchArcadeProgress, 0);
  assert.equal(env.calls.createClient[1].clientOpts.auth.persistSession, false);
  assert.equal(env.calls.createClient[1].clientOpts.auth.autoRefreshToken, false);
  assert.equal(env.calls.createClient[0].clientOpts.auth.detectSessionInUrl, false);
  const pending = {user:ctrl.getState().user};
  for (const initialSession of [env.shared, pending]) {
    const tab = createMockSupabaseEnv({initialSession, ready:false});
    const second = Sync.createStudySyncController({adapter:tab.adapter});
    assert.equal((await second.init()).authStatus, "signed-out");
    tab.triggerAuthEvent("SIGNED_IN", initialSession);
    await new Promise(resolve => setTimeout(resolve, 5));
    assert.equal(second.getState().user, null);
    assert.equal(tab.calls.fetchArcadeProgress, 0);
  }
});

test("failed logout, surviving SDK session and failed cancellation preserve recoverable state", async () => {
  for (const error of [null, {message:"Offline"}]) {
    const env = createMockSupabaseEnv({
      initialSession:{user:{id:"11111111-1111-4111-8111-111111111111", email:"a@example.invalid"}},
      signOutImpl: () => ({error})
    });
    const ctrl = Sync.createStudySyncController({adapter:env.adapter});
    await ctrl.init();
    ctrl.stageInviteTokenHash("staged");
    assert.equal((await ctrl.signOut()).ok, false);
    assert.equal((await ctrl.signOutForInvite()).ok, false);
    assert.equal(ctrl.getState().inviteSessionConflict, true);
    assert.equal((await ctrl.completeInviteSetup({password:"synthetic-pass"})).ok, false);
    assert.equal(env.calls.verifyOtp.length, 0);
  }
  const env = createMockSupabaseEnv({
    updateUserImpl: () => ({error:{message:"Rejected"}}),
    signOutImpl: () => ({error:{message:"Offline"}})
  });
  const ctrl = Sync.createStudySyncController({adapter:env.adapter});
  await ctrl.init();
  await ctrl.completeInviteSetup({tokenHash:"synthetic", password:"test-pass"});
  assert.equal((await ctrl.cancelInvite()).ok, false);
  assert.equal(ctrl.getState().authStatus, "invite-password");
});

test("delayed recovery dispatch owns only its private session across a silent shared switch", async () => {
  const recovery = {user:{id:"11111111-1111-4111-8111-111111111111",email:"a@example.invalid"}};
  const other = {user:{id:"22222222-2222-4222-8222-222222222222",email:"b@example.invalid"}};
  let release, ready;
  const dispatched = new Promise(r => {ready = r;});
  const gate = new Promise(r => {release = r;});
  const env = createMockSupabaseEnv({ recovery, async updateUserImpl(payload, listener, session) {
    ready();
    await gate;
    assert.equal(session.user.id, recovery.user.id);
    return {data:{user:session.user}};
  }});
  const ctrl = Sync.createStudySyncController({adapter:env.adapter});
  await ctrl.init();
  const pending = ctrl.completePasswordRecovery("synthetic-pass");
  await dispatched;
  env.setSession(other);
  release();
  assert.equal((await pending).ok, false);
  assert.equal(env.shared.user.id, other.user.id);
  assert.equal(env.calls.fetchArcadeProgress, 0);
});

test("SDK notifications leave the auth lock before session reads and ignore obsolete identities", async () => {
  const env = createMockSupabaseEnv();
  const ctrl = Sync.createStudySyncController({adapter:env.adapter});
  await ctrl.init();
  const before = env.calls.getSession;
  const first = {user:{id:"11111111-1111-4111-8111-111111111111",email:"a@example.invalid"}};
  const latest = {user:{id:"22222222-2222-4222-8222-222222222222",email:"b@example.invalid"}};
  env.triggerAuthEvent("SIGNED_IN",first);
  assert.equal(env.calls.getSession,before);
  env.setSession(latest);
  await new Promise(resolve => setTimeout(resolve,5));
  assert.equal(ctrl.getState().user.id,latest.user.id);
  assert.equal(env.calls.fetchArcadeProgress,1);
  ctrl.destroy();
});

test("account-ui.js recovery dialog stays closed and preserves feedback across unrelated emits", async () => {
  const userA = { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", email: "student-a@example.invalid" };
  const { loc, hist } = createMockLocationAndHistory("https://staging.example.invalid/hub/#dashboard");
  const env = createMockSupabaseEnv({
    recovery: { user: userA },
    updateUserImpl: () => ({ error: { message: "Password needs more complexity." } })
  });

  function createMockElement(tagName, id) {
    const listeners = new Map();
    return {
      tagName: tagName.toUpperCase(),
      id: id || "",
      className: "",
      innerHTML: "",
      textContent: "",
      title: "",
      hidden: false,
      open: false,
      isConnected: true,
      dataset: {},
      focusedCount: 0,
      focus() { this.focusedCount++; mockDocument.activeElement = this; },
      contains(other) { return other === dialogBody; },
      setAttribute(k) { if (k === "open") this.open = true; },
      removeAttribute(k) { if (k === "open") this.open = false; },
      showModal() { this.open = true; },
      close() {
        this.open = false;
        for (const fn of listeners.get("close") || []) fn();
      },
      appendChild(child) { return child; },
      prepend(child) { return child; },
      querySelector(sel) { return sel === "#nsh-account-dialog-body" ? dialogBody : null; },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, []);
        listeners.get(type).push(fn);
      },
      async dispatch(type, event) {
        for (const fn of listeners.get(type) || []) await fn(event);
      }
    };
  }

  const trigger = createMockElement("button", "account-trigger");
  const banner = createMockElement("div", "sync-banner");
  const dialogBody = createMockElement("div", "nsh-account-dialog-body");
  let createdDialog = null;

  const mockDocument = {
    activeElement: null,
    body: createMockElement("body"),
    getElementById(id) {
      if (id === "account-trigger") return trigger;
      if (id === "sync-banner") return banner;
      if (id === "nsh-account-dialog") return createdDialog;
      if (id === "nsh-account-dialog-body") return dialogBody;
      return null;
    },
    querySelector() { return null; },
    createElement(tag) {
      const el = createMockElement(tag);
      if (tag === "dialog") createdDialog = el;
      return el;
    }
  };

  const sandbox = {
    NSHStudySync: Sync,
    __NSH_TEST_ADAPTER__: env.adapter,
    location: loc,
    history: hist,
    localStorage: createMemoryStorage(),
    document: mockDocument
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  const uiCode = fs.readFileSync(path.join(__dirname, "..", "assets", "account-ui.js"), "utf8");
  vm.runInNewContext(uiCode, sandbox, { filename: "assets/account-ui.js" });
  await new Promise((resolve) => setTimeout(resolve, 10));

  assert.equal(createdDialog.open, true, "recovery transition opens dialog once");
  await dialogBody.dispatch("submit", {
    target: {
      id: "nsh-recovery-form",
      elements: {
        password: { value: "WeakPass1" },
        confirm: { value: "WeakPass1" }
      }
    },
    preventDefault() {}
  });
  assert.equal(dialogBody.innerHTML.includes("Password needs more complexity."), true);
  assert.match(dialogBody.innerHTML, /role="alert"/);

  // Unrelated state emit while open must preserve feedback
  sandbox.NSHAccountUI.controller.setExternalGuestSnapshot({ version: 2, missed: ["cases-lunch-is-untouched"], practiced: [], mastered: [], "flagged-rounds": [] });
  assert.equal(dialogBody.innerHTML.includes("Password needs more complexity."), true, "feedback must survive unrelated state emit");

  // Closing the dialog must not be undone by an unrelated state emit
  createdDialog.close();
  sandbox.NSHAccountUI.controller.setExternalGuestSnapshot({ version: 2, missed: [], practiced: ["cases-lunch-is-untouched"], mastered: [], "flagged-rounds": [] });
  assert.equal(createdDialog.open, false, "closed recovery dialog must not be reopened by unrelated state emit");

  // Custom opener focus return (e.g. embedded #arcade-frame or #sync-banner button)
  const arcadeFrame = createMockElement("iframe", "arcade-frame");
  sandbox.NSHAccountUI.openDialog({ opener: arcadeFrame });
  assert.equal(createdDialog.open, true);
  createdDialog.close();
  assert.equal(arcadeFrame.focusedCount, 1, "closing dialog opened from iframe returns focus to iframe");
});

test("account-ui.js scrubs expired non-invite password recovery error redirects before init and opens forgot-password alert", async () => {
  const { loc, hist, historyCalls } = createMockLocationAndHistory(
    "https://staging.example.invalid/hub/#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired"
  );
  let initSawCleanHash = null;
  const baseEnv = createMockSupabaseEnv();
  const origInit = baseEnv.adapter.init;
  baseEnv.adapter.init = async () => {
    initSawCleanHash = loc.hash;
    return origInit();
  };

  function makeEl(tag, id = "") {
    const listeners = new Map();
    return {
      tagName: tag.toUpperCase(),
      id,
      innerHTML: "",
      hidden: false,
      open: false,
      isConnected: true,
      dataset: {},
      focus() {},
      contains() { return false; },
      setAttribute(k) { if (k === "open") this.open = true; },
      removeAttribute(k) { if (k === "open") this.open = false; },
      showModal() { this.open = true; },
      close() { this.open = false; for (const fn of listeners.get("close") || []) fn(); },
      appendChild(c) { return c; },
      prepend(c) { return c; },
      querySelector(sel) { return sel === "#nsh-account-dialog-body" ? dialogBody : null; },
      addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, []); listeners.get(type).push(fn); },
    };
  }
  const trigger = makeEl("button", "account-trigger");
  const banner = makeEl("div", "sync-banner");
  const dialogBody = makeEl("div", "nsh-account-dialog-body");
  let createdDialog = null;
  const mockDocument = {
    activeElement: null,
    body: makeEl("body"),
    getElementById(id) {
      if (id === "account-trigger") return trigger;
      if (id === "sync-banner") return banner;
      if (id === "nsh-account-dialog") return createdDialog;
      if (id === "nsh-account-dialog-body") return dialogBody;
      return null;
    },
    querySelector() { return null; },
    createElement(tag) { const el = makeEl(tag); if (tag === "dialog") createdDialog = el; return el; },
  };
  const sandbox = {
    NSHStudySync: Sync,
    __NSH_TEST_ADAPTER__: baseEnv.adapter,
    location: loc,
    history: hist,
    localStorage: createMemoryStorage(),
    document: mockDocument,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  const uiCode = fs.readFileSync(path.join(__dirname, "..", "assets", "account-ui.js"), "utf8");
  vm.runInNewContext(uiCode, sandbox, { filename: "assets/account-ui.js" });
  await new Promise(resolve => setTimeout(resolve, 10));

  assert.equal(initSawCleanHash, "", "error hash scrubbed BEFORE adapter.init()");
  assert.ok(historyCalls.length >= 1);
  assert.equal(createdDialog.open, true, "dialog auto-opens on expired recovery redirect");
  assert.match(dialogBody.innerHTML, /id="nsh-forgot-form"/, "opens directly on forgot-password form");
  assert.match(dialogBody.innerHTML, /role="alert"/, "renders accessible error alert");
  assert.match(dialogBody.innerHTML, /password reset link has expired/i);
});

test("Hub and Arcade HTML declare document-level no-referrer meta policy", () => {
  for (const relPath of ["Nursing_Study_Hub_Layout_Revised.html", path.join("assets", "arcade.html")]) {
    const html = fs.readFileSync(path.join(__dirname, "..", relPath), "utf8");
    assert.match(html, /<meta\s+name="referrer"\s+content="no-referrer"\s*>/i, `${relPath} must declare no-referrer meta`);
  }
});
