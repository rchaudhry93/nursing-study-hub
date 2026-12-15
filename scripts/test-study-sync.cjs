/*
 * NSH-ARCADE-SYNC-01 · Dependency-free offline verification suite
 *
 * Run from project/ with Node.js:
 *   node scripts/test-study-sync.cjs
 *
 * Exercises:
 *   1. Auth lifecycle (sign-in, session restore, sign-out, password recovery, unavailable fallback)
 *   2. Multi-device sync for Account A (Core + Hard Mode rounds and flags)
 *   3. Interleaved edits, stale profile reload/retry, unflag & cleared-missed preservation
 *   4. Account isolation (A -> sign-out -> B), late fetch discard, account-scoped offline queue
 *   5. Offline / interrupted save status and data preservation
 *   6. Legacy v1/v2 guest progress preservation and opt-in idempotent import
 *   7. Assessment results (two attempts + retry deduplication) and question flags/unflags
 *   8. Both Arcade entry points (standalone HTML + Convika iframe postMessage bridge)
 *      including origin/sender/shape validation and zero-token frame message audit
 */
"use strict";

const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const Sync = require(path.join(ROOT, "assets", "study-sync.js"));
const Fake = require(path.join(ROOT, "dev", "fake-study-adapter.js"));

const FIXTURE_ATTEMPT = JSON.parse(
  fs.readFileSync(path.join(ROOT, "fixtures", "assessment-attempt.example.json"), "utf8")
);
const ARCADE_HTML = fs.readFileSync(path.join(ROOT, "assets", "arcade.html"), "utf8");
const HUB_HTML = fs.readFileSync(path.join(ROOT, "Nursing_Study_Hub_Layout_Revised.html"), "utf8");
const STUDY_SYNC_SRC = fs.readFileSync(path.join(ROOT, "assets", "study-sync.js"), "utf8");
const ACCOUNT_UI_SRC = fs.readFileSync(path.join(ROOT, "assets", "account-ui.js"), "utf8");

function toHostArray(value) {
  return Array.isArray(value) ? Array.from(value) : value;
}

function makeClock(startMs = 1_765_500_000_000) {
  let current = startMs;
  return {
    now() {
      current += 10;
      return current;
    },
    set(ms) {
      current = ms;
    }
  };
}

function makeMinimalDom() {
  const listeners = new Map();
  const byId = new Map();

  function makeEl(id, tagName = "DIV") {
    const elListeners = new Map();
    const attrs = new Map();
    const classes = new Set();
    const node = {
      id: id || "",
      tagName,
      hidden: false,
      open: false,
      disabled: false,
      innerHTML: "",
      textContent: "",
      title: "",
      value: "",
      href: "",
      style: {},
      dataset: {},
      classList: {
        toggle(name, force) {
          if (force === undefined) {
            if (classes.has(name)) classes.delete(name);
            else classes.add(name);
          } else if (force) classes.add(name);
          else classes.delete(name);
        },
        add(name) { classes.add(name); },
        remove(name) { classes.delete(name); },
        contains(name) { return classes.has(name); }
      },
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
      removeAttribute(k) { attrs.delete(k); },
      hasAttribute(k) { return attrs.has(k); },
      querySelector(sel) {
        if (sel && sel.startsWith("#")) return byId.get(sel.slice(1)) || null;
        return null;
      },
      querySelectorAll() { return []; },
      closest() { return null; },
      append() {},
      before() {},
      after() {},
      remove() {},
      appendChild(child) {
        if (child && child.id) byId.set(child.id, child);
        return child;
      },
      prepend() {},
      addEventListener(type, cb) {
        if (!elListeners.has(type)) elListeners.set(type, []);
        elListeners.get(type).push(cb);
      },
      dispatch(type, event) {
        for (const cb of elListeners.get(type) || []) cb(event);
      },
      showModal() { node.open = true; },
      close() { node.open = false; },
      select() {},
      focus() {},
      getBoundingClientRect() { return { width: 0, height: 0 }; }
    };
    if (id) byId.set(id, node);
    return node;
  }

  const body = makeEl("", "BODY");
  const head = makeEl("", "HEAD");
  const app = makeEl("app", "MAIN");
  const accountButton = makeEl("account-button", "BUTTON");
  const syncBanner = makeEl("sync-banner", "DIV");
  const progressWarning = makeEl("progress-warning", "DIV");
  const progressMessage = makeEl("progress-message", "SPAN");
  const retryProgress = makeEl("retry-progress", "BUTTON");
  const hardToggle = makeEl("hard-toggle", "BUTTON");
  const hardDialog = makeEl("hard-dialog", "DIALOG");
  const projector = makeEl("projector", "BUTTON");
  const guideDialog = makeEl("guide-dialog", "DIALOG");
  const guideTopics = makeEl("guide-topics", "NAV");
  const guideContent = makeEl("guide-content", "ARTICLE");
  const guideReview = makeEl("guide-review", "ARTICLE");
  const announcer = makeEl("announcer", "DIV");
  const dialogBody = makeEl("nsh-account-dialog-body", "DIV");

  const doc = {
    body,
    head,
    getElementById(id) {
      return byId.get(id) || null;
    },
    querySelector(sel) {
      if (sel && sel.startsWith("#")) return byId.get(sel.slice(1)) || null;
      return makeEl("", "DIV");
    },
    querySelectorAll() { return []; },
    createElement(tag) {
      const el = makeEl("", String(tag || "DIV").toUpperCase());
      if (String(tag).toLowerCase() === "dialog") {
        el.querySelector = (sel) => (sel === "#nsh-account-dialog-body" ? dialogBody : null);
      }
      return el;
    },
    addEventListener(type, cb) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(cb);
    },
    _elements: { app, accountButton, syncBanner, progressWarning, progressMessage, retryProgress, dialogBody },
    _listeners: listeners
  };
  return doc;
}

function makeWindow({ origin = "https://hub.example.test", parent = null, storage = Fake.createMemoryStorage() } = {}) {
  const listeners = new Map();
  const win = {
    origin,
    location: { hash: "", protocol: "https:", origin, pathname: "/assets/arcade.html" },
    localStorage: storage,
    scrollTo() {},
    setTimeout(fn) {
      // Avoid dangling timers in tests.
      if (typeof fn === "function") fn();
      return 0;
    },
    addEventListener(type, cb) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(cb);
    },
    removeEventListener(type, cb) {
      if (listeners.has(type)) listeners.get(type).delete(cb);
    },
    _dispatchMessage(event) {
      for (const cb of listeners.get("message") || []) cb(event);
    }
  };
  win.window = win;
  win.self = win;
  win.top = parent || win;
  win.parent = parent || win;
  return win;
}

function bootArcadeVm({ win, doc, extraGlobals = {} }) {
  const inlineScript = ARCADE_HTML.match(/<script>([\s\S]*?)<\/script>/)[1];
  Object.assign(win, {
    document: doc,
    console,
    setTimeout: () => 0,
    clearTimeout: () => {},
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    ...extraGlobals
  });
  const context = vm.createContext(win);
  vm.runInContext(
    inlineScript + "\n;window.__testEval = function(c){ return eval(c); };\n" + STUDY_SYNC_SRC + "\n" + ACCOUNT_UI_SRC,
    context,
    { filename: "arcade-runtime.js" }
  );
  return {
    hooks: context.__nshArcadeHooks,
    ui: context.NSHAccountUI,
    run(code) {
      return context.__testEval(code);
    },
    context
  };
}

const results = [];
async function test(name, fn) {
  await fn();
  results.push(name);
  console.log("PASS:", name);
}

async function main() {
  // --------------------------------------------------------------------------
  // 1. Auth lifecycle: sign-in, session restoration, sign-out, password recovery,
  //    and unavailable Supabase fallback.
  // --------------------------------------------------------------------------
  await test("Auth sign-in, session restoration, password recovery, and unavailable fallback", async () => {
    const clock = makeClock();
    const backend = Fake.createFakeStudyBackend({ now: clock.now });
    const deviceStorage = Fake.createMemoryStorage();

    // Unavailable adapter falls back to guest mode cleanly.
    const unavailableAdapter = backend.createClientAdapter({ storage: Fake.createMemoryStorage(), available: false });
    const guestCtrl = Sync.createStudySyncController({ adapter: unavailableAdapter, storage: Fake.createMemoryStorage() });
    const guestState = await guestCtrl.init();
    assert.equal(guestState.authStatus, "unavailable");
    assert.equal(guestState.arcadeSnapshot, null);

    // Configured adapter: sign in as Account A, persist session, reload controller.
    const adapter1 = backend.createClientAdapter({ storage: deviceStorage });
    const ctrl1 = Sync.createStudySyncController({ adapter: adapter1, storage: deviceStorage, now: clock.now });
    assert.equal((await ctrl1.init()).authStatus, "signed-out");

    const badSignIn = await ctrl1.signIn("student-a@example.test", "wrong-password");
    assert.equal(badSignIn.ok, false);

    const okSignIn = await ctrl1.signIn("student-a@example.test", "study-pass-a");
    assert.equal(okSignIn.ok, true);
    assert.equal(ctrl1.getState().authStatus, "signed-in");
    assert.equal(ctrl1.getState().user.email, "student-a@example.test");

    // Simulate reload: new adapter + controller using same device storage restores session.
    ctrl1.destroy();
    const adapter2 = backend.createClientAdapter({ storage: deviceStorage });
    const ctrl2 = Sync.createStudySyncController({ adapter: adapter2, storage: deviceStorage, now: clock.now });
    const restored = await ctrl2.init();
    assert.equal(restored.authStatus, "signed-in");
    assert.equal(restored.user.email, "student-a@example.test");

    // Password recovery request + recovery link event + password update.
    const resetRes = await ctrl2.requestPasswordReset("student-a@example.test", "https://hub.example.test/");
    assert.equal(resetRes.ok, true);
    assert.equal(backend.getPasswordResets().length, 1);
    assert.equal(backend.getPasswordResets()[0].redirectTo, "https://hub.example.test/");

    adapter2.triggerPasswordRecovery("student-a@example.test");
    assert.equal(ctrl2.getState().authStatus, "recovery");
    const updateRes = await ctrl2.completePasswordRecovery("new-strong-pass-123");
    assert.equal(updateRes.ok, true);
    assert.equal(ctrl2.getState().authStatus, "signed-in");

    await ctrl2.signOut();
    assert.equal(ctrl2.getState().authStatus, "signed-out");
    assert.equal(ctrl2.getState().user, null);

    // Verify updated password works and old password fails.
    assert.equal((await ctrl2.signIn("student-a@example.test", "study-pass-a")).ok, false);
    assert.equal((await ctrl2.signIn("student-a@example.test", "new-strong-pass-123")).ok, true);
    ctrl2.destroy();
  });

  // --------------------------------------------------------------------------
  // 2. Two independent browser profiles for Account A (Mac + iPhone)
  //    Core and Hard Mode round answers + flags sync across profiles.
  // --------------------------------------------------------------------------
  await test("Two independent profiles for Account A sync Core & Hard Mode answers and flags", async () => {
    const clock = makeClock();
    const backend = Fake.createFakeStudyBackend({ now: clock.now });

    const macStorage = Fake.createMemoryStorage();
    const iphoneStorage = Fake.createMemoryStorage();

    const macCtrl = Sync.createStudySyncController({
      adapter: backend.createClientAdapter({ storage: macStorage }),
      storage: macStorage,
      now: clock.now
    });
    const iphoneCtrl = Sync.createStudySyncController({
      adapter: backend.createClientAdapter({ storage: iphoneStorage }),
      storage: iphoneStorage,
      now: clock.now
    });

    await macCtrl.init();
    await macCtrl.signIn("student-a@example.test", "study-pass-a");

    // Play Core round + flag + Hard Mode round on Mac.
    await macCtrl.recordArcadeMutation({ kind: "mark_missed", roundKey: "cases-lunch-is-untouched" });
    await macCtrl.recordArcadeMutation({ kind: "set_flag", roundKey: "cases-lunch-is-untouched", flagged: true });
    await macCtrl.recordArcadeMutation({ kind: "clear_clean", roundKey: "hard-match-focused-health-assessment-1" });
    await macCtrl.recordArcadeMutation({ kind: "set_flag", roundKey: "hard-cases-lunch-is-untouched", flagged: true });

    // Open Hub on iPhone and sign in as Account A.
    await iphoneCtrl.init();
    await iphoneCtrl.signIn("student-a@example.test", "study-pass-a");

    const iphoneSnap = iphoneCtrl.getState().arcadeSnapshot;
    assert.deepEqual(iphoneSnap.missed, ["cases-lunch-is-untouched"]);
    assert.deepEqual(iphoneSnap.practiced, ["hard-match-focused-health-assessment-1"]);
    assert.deepEqual(iphoneSnap.mastered, ["hard-match-focused-health-assessment-1"]);
    assert.deepEqual(iphoneSnap["flagged-rounds"], [
      "cases-lunch-is-untouched",
      "hard-cases-lunch-is-untouched"
    ]);
    macCtrl.destroy();
    iphoneCtrl.destroy();
  });

  // --------------------------------------------------------------------------
  // 3. Interleaved changes on two profiles for A:
  //    - Progress on different rounds survives
  //    - Unflag and cleared missed state survive retry and reloading a stale profile
  //    - Independent study vs flag edits on the same round both survive
  // --------------------------------------------------------------------------
  await test("Interleaved changes, stale retry, and stale reload preserve unflags & cleared missed states", async () => {
    const clock = makeClock(10_000);
    const backend = Fake.createFakeStudyBackend({ now: clock.now });

    const storage1 = Fake.createMemoryStorage();
    const storage2 = Fake.createMemoryStorage();
    const adapter1 = backend.createClientAdapter({ storage: storage1 });
    const adapter2 = backend.createClientAdapter({ storage: storage2 });

    const profile1 = Sync.createStudySyncController({ adapter: adapter1, storage: storage1, now: clock.now });
    const profile2 = Sync.createStudySyncController({ adapter: adapter2, storage: storage2, now: clock.now });

    await profile1.init();
    await profile1.signIn("student-a@example.test", "study-pass-a");

    // Profile 1 misses and flags R1.
    await profile1.recordArcadeMutation({ kind: "mark_missed", roundKey: "cases-lunch-is-untouched" });
    await profile1.recordArcadeMutation({ kind: "set_flag", roundKey: "cases-lunch-is-untouched", flagged: true });

    // Profile 2 loads R1, then unflags R1, clears R1 cleanly, AND answers a separate round R2.
    await profile2.init();
    await profile2.signIn("student-a@example.test", "study-pass-a");
    await profile2.recordArcadeMutation({ kind: "set_flag", roundKey: "cases-lunch-is-untouched", flagged: false });
    await profile2.recordArcadeMutation({ kind: "clear_clean", roundKey: "cases-lunch-is-untouched" });
    await profile2.recordArcadeMutation({ kind: "clear_clean", roundKey: "symptoms-delirium-and-dementia" });

    // Meanwhile, Profile 1 (still stale!) also had an offline queued write from BEFORE Profile 2's clear/unflag,
    // AND makes a brand-new edit to a different round R3.
    // Simulate stale queued mutations from Profile 1 (earlier timestamps 10_001 / 10_002).
    const staleRetryFlag = await adapter1.applyArcadeMutation({
      mutationId: Sync.createUuid(),
      roundKey: "cases-lunch-is-untouched",
      kind: "set_flag",
      flagged: true,
      clientVersion: 10_001
    });
    assert.equal(staleRetryFlag.ok, true);
    assert.equal(staleRetryFlag.stale, true);
    assert.equal(staleRetryFlag.row.flagged, false, "Stale flag retry must NOT restore removed flag");

    const staleRetryMiss = await adapter1.applyArcadeMutation({
      mutationId: Sync.createUuid(),
      roundKey: "cases-lunch-is-untouched",
      kind: "mark_missed",
      flagged: null,
      clientVersion: 10_002
    });
    assert.equal(staleRetryMiss.ok, true);
    assert.equal(staleRetryMiss.stale, true);
    assert.equal(staleRetryMiss.row.missed, false, "Stale miss retry must NOT restore cleared missed state");
    assert.equal(staleRetryMiss.row.mastered, true);

    // Profile 1 edits a separate round R3 -> R2 and R3 must BOTH survive!
    await profile1.recordArcadeMutation({ kind: "clear_clean", roundKey: "priority-acute-airway" });
    // Now stale Profile 1 reloads/refreshes from cloud -> must NOT upload cached snapshot or overwrite R1/R2!
    await profile1.refresh();
    await profile2.refresh();

    for (const snap of [profile1.getState().arcadeSnapshot, profile2.getState().arcadeSnapshot]) {
      assert.deepEqual(snap["flagged-rounds"], [], "Unflag must survive stale reload");
      assert.deepEqual(snap.missed, [], "Cleared missed state must survive stale reload");
      assert.deepEqual(snap.mastered, [
        "cases-lunch-is-untouched",
        "priority-acute-airway",
        "symptoms-delirium-and-dementia"
      ]);
    }

    // Interleaved edit on SAME round (different axes): Profile 1 flags R2 while Profile 2 marks R2 missed -> BOTH survive!
    await profile1.recordArcadeMutation({ kind: "set_flag", roundKey: "symptoms-delirium-and-dementia", flagged: true });
    await profile2.recordArcadeMutation({ kind: "mark_missed", roundKey: "symptoms-delirium-and-dementia" });
    await profile1.refresh();
    const merged = profile1.getState().arcadeSnapshot;
    assert(merged["flagged-rounds"].includes("symptoms-delirium-and-dementia"));
    assert(merged.missed.includes("symptoms-delirium-and-dementia"));

    // Duplicate retry of the exact same mutationId is deduplicated safely.
    const dupId = Sync.createUuid();
    const first = await adapter1.applyArcadeMutation({
      mutationId: dupId,
      roundKey: "priority-acute-airway",
      kind: "set_flag",
      flagged: true,
      clientVersion: clock.now()
    });
    const second = await adapter1.applyArcadeMutation({
      mutationId: dupId,
      roundKey: "priority-acute-airway",
      kind: "set_flag",
      flagged: true,
      clientVersion: first.row.flag_version
    });
    assert.equal(first.applied, true);
    assert.equal(second.deduplicated, true);
    assert.equal(second.applied, false);

    profile1.destroy();
    profile2.destroy();
  });

  // --------------------------------------------------------------------------
  // 4. Sign out -> sign in as Account B:
  //    - B sees only B's rows
  //    - Late fetch from A arriving after sign-out/switch cannot appear under B
  //    - Queued offline write from A cannot flush under B
  //    - Anonymous client has zero access
  // --------------------------------------------------------------------------
  await test("Account isolation, late fetch discard, account-scoped queue, and anon denial", async () => {
    const clock = makeClock();
    const backend = Fake.createFakeStudyBackend({ now: clock.now });
    const sharedDeviceStorage = Fake.createMemoryStorage();

    // Anonymous adapter is rejected on all data operations.
    const anonAdapter = backend.createClientAdapter({ storage: Fake.createMemoryStorage() });
    await anonAdapter.init();
    assert.equal((await anonAdapter.fetchArcadeProgress()).ok, false);
    assert.equal((await anonAdapter.listAssessmentAttempts()).ok, false);
    assert.equal((await anonAdapter.listAssessmentQuestionFlags()).ok, false);

    // Seed Account B with its own distinct round first.
    const seedB = backend.createClientAdapter({ storage: Fake.createMemoryStorage() });
    await seedB.init();
    await seedB.signInWithPassword({ email: "student-b@example.test", password: "study-pass-b" });
    await seedB.applyArcadeMutation({
      mutationId: Sync.createUuid(),
      roundKey: "match-ethics-at-the-bedside",
      kind: "clear_clean",
      flagged: null,
      clientVersion: clock.now()
    });

    // Shared browser: sign in as Account A, save R1, then go offline and queue R2 for A.
    const deviceAdapter = backend.createClientAdapter({ storage: sharedDeviceStorage });
    const ctrl = Sync.createStudySyncController({ adapter: deviceAdapter, storage: sharedDeviceStorage, now: clock.now });
    await ctrl.init();
    await ctrl.signIn("student-a@example.test", "study-pass-a");
    await ctrl.recordArcadeMutation({ kind: "set_flag", roundKey: "cases-lunch-is-untouched", flagged: true });

    deviceAdapter.setOffline(true);
    const failedSave = await ctrl.recordArcadeMutation({ kind: "mark_missed", roundKey: "symptoms-delirium-and-dementia" });
    assert.equal(failedSave.ok, false);
    assert.equal(ctrl.getState().syncStatus, "error");
    assert.equal(ctrl.getState().pendingCount, 1);

    // Back online, start a SLOW refresh for Account A, then immediately sign out and sign in as Account B!
    deviceAdapter.setOffline(false);
    const slowFetchGate = deviceAdapter.delayNext("fetchArcadeProgress");
    const lateFetchPromise = ctrl.refresh();

    await ctrl.signOut();
    assert.equal(ctrl.getState().authStatus, "signed-out");
    assert.equal(ctrl.getState().arcadeSnapshot, null);
    assert.equal(ctrl.getState().pendingCount, 0);

    await ctrl.signIn("student-b@example.test", "study-pass-b");
    assert.deepEqual(ctrl.getState().arcadeSnapshot.mastered, ["match-ethics-at-the-bedside"]);
    assert.deepEqual(ctrl.getState().arcadeSnapshot["flagged-rounds"], []);
    assert.equal(ctrl.getState().pendingCount, 0, "A's queued write must NOT appear in B's pendingCount");

    // Now release A's late fetch response! It MUST be discarded and NEVER overwrite B's state!
    slowFetchGate.release();
    const lateRes = await lateFetchPromise;
    assert.equal(lateRes.code, "STALE_SESSION");
    assert.equal(ctrl.getState().user.email, "student-b@example.test");
    assert.deepEqual(ctrl.getState().arcadeSnapshot.mastered, ["match-ethics-at-the-bedside"]);
    assert.deepEqual(ctrl.getState().arcadeSnapshot["flagged-rounds"], []);
    assert.deepEqual(ctrl.getState().arcadeSnapshot.missed, []);

    // Verify backend row for B has ZERO writes from A's offline queue!
    const bRows = backend.inspectUser("22222222-2222-4222-8222-222222222222").arcade;
    assert.equal(bRows.length, 1);
    assert.equal(bRows[0].round_key, "match-ethics-at-the-bedside");

    // When Account A signs back in on this device, A's own queued write flushes cleanly under A!
    await ctrl.signOut();
    await ctrl.signIn("student-a@example.test", "study-pass-a");
    assert.equal(ctrl.getState().pendingCount, 0);
    assert(ctrl.getState().arcadeSnapshot.missed.includes("symptoms-delirium-and-dementia"));
    assert(ctrl.getState().arcadeSnapshot["flagged-rounds"].includes("cases-lunch-is-untouched"));
    ctrl.destroy();
  });

  // --------------------------------------------------------------------------
  // 5. Offline / interrupted save preserves earlier saved study data
  // --------------------------------------------------------------------------
  await test("Interrupted save shows error status, preserves earlier saved data, and recovers on retry", async () => {
    const clock = makeClock();
    const backend = Fake.createFakeStudyBackend({ now: clock.now });
    const storage = Fake.createMemoryStorage();
    const adapter = backend.createClientAdapter({ storage });
    const ctrl = Sync.createStudySyncController({ adapter, storage, now: clock.now });

    await ctrl.init();
    await ctrl.signIn("student-a@example.test", "study-pass-a");
    await ctrl.recordArcadeMutation({ kind: "clear_clean", roundKey: "cases-lunch-is-untouched" });
    assert.equal(ctrl.getState().syncStatus, "synced");

    // Interrupt next save with network failure.
    adapter.failNext("applyArcadeMutation", 1);
    const res = await ctrl.recordArcadeMutation({ kind: "set_flag", roundKey: "cases-lunch-is-untouched", flagged: true });
    assert.equal(res.ok, false);
    assert.equal(ctrl.getState().syncStatus, "error");
    assert.equal(ctrl.getState().pendingCount, 1);
    // Both previous mastered state AND optimistic flag remain visible!
    assert.deepEqual(ctrl.getState().arcadeSnapshot.mastered, ["cases-lunch-is-untouched"]);
    assert.deepEqual(ctrl.getState().arcadeSnapshot["flagged-rounds"], ["cases-lunch-is-untouched"]);

    // Even if refresh fails while offline, earlier cached progress is NOT erased!
    adapter.setOffline(true);
    await ctrl.refresh();
    assert.equal(ctrl.getState().syncStatus, "error");
    assert.deepEqual(ctrl.getState().arcadeSnapshot.mastered, ["cases-lunch-is-untouched"]);

    // Network recovers -> retry succeeds cleanly.
    adapter.setOffline(false);
    const retryRes = await ctrl.retryPending();
    assert.equal(retryRes.ok, true);
    assert.equal(ctrl.getState().syncStatus, "synced");
    assert.equal(ctrl.getState().pendingCount, 0);
    ctrl.destroy();
  });

  // --------------------------------------------------------------------------
  // 6. Legacy v1/v2 browser save + opt-in repeatable idempotent import
  // --------------------------------------------------------------------------
  await test("Legacy browser saves remain intact and opt-in import is non-destructive & safe to repeat", async () => {
    const clock = makeClock();
    const backend = Fake.createFakeStudyBackend({ now: clock.now });
    const storage = Fake.createMemoryStorage();

    // Pre-populate browser-local v2 guest save.
    const guestBefore = {
      missed: ["cases-lunch-is-untouched"],
      practiced: ["symptoms-delirium-and-dementia"],
      mastered: ["hard-match-focused-health-assessment-1"],
      "flagged-rounds": ["cases-lunch-is-untouched", "hard-cases-lunch-is-untouched"]
    };
    storage.setItem(Sync.GUEST_PROGRESS_KEY, JSON.stringify(guestBefore));

    // Seed cloud for Account A: cases-lunch-is-untouched was ALREADY unflagged & cleared in cloud!
    const otherDevice = backend.createClientAdapter({ storage: Fake.createMemoryStorage() });
    await otherDevice.init();
    await otherDevice.signInWithPassword({ email: "student-a@example.test", password: "study-pass-a" });
    await otherDevice.applyArcadeMutation({
      mutationId: Sync.createUuid(),
      roundKey: "cases-lunch-is-untouched",
      kind: "set_flag",
      flagged: false,
      clientVersion: clock.now()
    });
    await otherDevice.applyArcadeMutation({
      mutationId: Sync.createUuid(),
      roundKey: "cases-lunch-is-untouched",
      kind: "clear_clean",
      flagged: null,
      clientVersion: clock.now()
    });

    const adapter = backend.createClientAdapter({ storage });
    const ctrl = Sync.createStudySyncController({ adapter, storage, now: clock.now });
    await ctrl.init();
    await ctrl.signIn("student-a@example.test", "study-pass-a");

    // Opt-in only: signing in does NOT auto-import local progress.
    assert.equal(ctrl.getState().hasLocalImportCandidate, true);
    assert.equal(ctrl.getState().localImportCount, 4);
    assert.deepEqual(ctrl.getState().arcadeSnapshot["flagged-rounds"], []);

    // User opts in to import!
    const imp1 = await ctrl.importGuestProgress();
    assert.equal(imp1.ok, true);
    assert.equal(ctrl.getState().hasLocalImportCandidate, false);

    // Imported rounds are added, while existing cloud unflag & clear on cases-lunch-is-untouched SURVIVE!
    const afterImport = ctrl.getState().arcadeSnapshot;
    assert.deepEqual(afterImport["flagged-rounds"], ["hard-cases-lunch-is-untouched"]);
    assert.deepEqual(afterImport.missed, []);
    assert(afterImport.practiced.includes("symptoms-delirium-and-dementia"));
    assert(afterImport.mastered.includes("hard-match-focused-health-assessment-1"));
    assert(afterImport.mastered.includes("cases-lunch-is-untouched"));

    // Repeating import is a safe idempotent no-op!
    const imp2 = await ctrl.importGuestProgress();
    assert.equal(imp2.ok, true);
    assert.equal(imp2.importedStudyCount, 0);
    assert.equal(imp2.importedFlagCount, 0);

    // Browser-local guest storage was NEVER modified or erased!
    assert.deepEqual(JSON.parse(storage.getItem(Sync.GUEST_PROGRESS_KEY)), guestBefore);
    ctrl.destroy();
  });

  // --------------------------------------------------------------------------
  // 7. Assessment results (two attempts + retry deduplication) & question flags
  //    plus Reading quiz placeholder integrity check
  // --------------------------------------------------------------------------
  await test("Assessment attempts save/retry/reload, independent question flags, and Reading quiz intact", async () => {
    const clock = makeClock();
    const backend = Fake.createFakeStudyBackend({ now: clock.now });
    const storageA = Fake.createMemoryStorage();
    const storageB = Fake.createMemoryStorage();

    const ctrlA = Sync.createStudySyncController({
      adapter: backend.createClientAdapter({ storage: storageA }),
      storage: storageA,
      now: clock.now
    });
    await ctrlA.init();
    await ctrlA.signIn("student-a@example.test", "study-pass-a");

    // Save fixture attempt #1 (with its flagged question ID)
    const save1 = await ctrlA.assessments.saveAttempt(FIXTURE_ATTEMPT, { applyFlaggedQuestionIds: true });
    assert.equal(save1.ok, true);
    assert.equal(save1.deduplicated, false);
    assert.equal(save1.attempt.attempt_id, FIXTURE_ATTEMPT.attempt_id);
    assert.equal(save1.attempt.score, 1);
    assert.equal(save1.attempt.max_score, 2);

    // Save distinct attempt #2
    const attempt2 = {
      assessment_id: "demo-assessment",
      assessment_version: "1",
      attempt_id: "8a1c64e2-9234-4b2f-a35c-4488a0d19e10",
      score: 2,
      max_score: 2,
      completed_at: "2026-12-11T18:15:00Z"
    };
    const save2 = await ctrlA.assessments.saveAttempt(attempt2);
    assert.equal(save2.ok, true);
    assert.equal(save2.deduplicated, false);

    // Retry attempt #1 with the same attempt_id -> NO duplicate!
    const retry1 = await ctrlA.assessments.saveAttempt(FIXTURE_ATTEMPT);
    assert.equal(retry1.ok, true);
    assert.equal(retry1.deduplicated, true);

    // Reopen in a brand-new session for Account A -> both distinct attempts reappear!
    const freshA = Sync.createStudySyncController({
      adapter: backend.createClientAdapter({ storage: Fake.createMemoryStorage() }),
      storage: Fake.createMemoryStorage(),
      now: clock.now
    });
    await freshA.init();
    await freshA.signIn("student-a@example.test", "study-pass-a");

    const hist = await freshA.assessments.listAttempts({ assessmentId: "demo-assessment" });
    assert.equal(hist.ok, true);
    assert.equal(hist.attempts.length, 2, "Must have exactly 2 distinct attempts after retry");
    assert.equal(hist.attempts[0].attempt_id, attempt2.attempt_id);
    assert.equal(hist.attempts[1].attempt_id, FIXTURE_ATTEMPT.attempt_id);

    const reloaded = await freshA.assessments.getAttempt(FIXTURE_ATTEMPT.attempt_id);
    assert.equal(reloaded.ok, true);
    assert.equal(reloaded.attempt.score, 1);

    // Assessment question flags are independent of Arcade rounds and support unflagging.
    let flagsA = await freshA.assessments.listFlags({ assessmentId: "demo-assessment" });
    assert.deepEqual(flagsA.questionIds, ["demo-q02"]);
    assert.deepEqual(freshA.getState().arcadeSnapshot["flagged-rounds"], []);

    const unflagRes = await freshA.assessments.unflagQuestion({ assessmentId: "demo-assessment", questionId: "demo-q02" });
    assert.equal(unflagRes.ok, true);
    assert.equal(unflagRes.flag.flagged, false);
    flagsA = await freshA.assessments.listFlags({ assessmentId: "demo-assessment" });
    assert.deepEqual(flagsA.questionIds, []);

    // Stale flag retry on demo-q02 must not resurrect the removed flag.
    const staleFlag = await freshA.assessments.flagQuestion({
      assessmentId: "demo-assessment",
      questionId: "demo-q02",
      flagVersion: 1
    });
    assert.equal(staleFlag.stale, true);
    assert.equal(staleFlag.flag.flagged, false);

    // Account B sees zero of A's attempts or flags; flagging under B changes only B.
    const ctrlB = Sync.createStudySyncController({
      adapter: backend.createClientAdapter({ storage: storageB }),
      storage: storageB,
      now: clock.now
    });
    await ctrlB.init();
    await ctrlB.signIn("student-b@example.test", "study-pass-b");
    assert.equal((await ctrlB.assessments.listAttempts()).attempts.length, 0);
    assert.deepEqual((await ctrlB.assessments.listFlags()).questionIds, []);
    await ctrlB.assessments.flagQuestion({ assessmentId: "demo-assessment", questionId: "demo-q02" });
    assert.deepEqual((await ctrlB.assessments.listFlags({ assessmentId: "demo-assessment" })).questionIds, ["demo-q02"]);
    assert.deepEqual((await freshA.assessments.listFlags({ assessmentId: "demo-assessment" })).questionIds, []);

    // Verify Reading quiz placeholder content and navigation in Hub HTML remain intact.
    assert(HUB_HTML.includes('id="reading-quiz"'));
    assert(HUB_HTML.includes("No quiz file is attached. Review the assigned topic in the"));
    assert(HUB_HTML.includes('href="#reading-quiz">Reading quiz</a>'));

    ctrlA.destroy();
    freshA.destroy();
    ctrlB.destroy();
  });

  // --------------------------------------------------------------------------
  // 8. Both Arcade entry points: Standalone HTML + Convika Iframe Bridge
  //    Validates origin/sender/shape, zero tokens in messages, shared account data,
  //    existing n1-arcade-route routing, and account switch reset.
  // --------------------------------------------------------------------------
  await test("Standalone Arcade and Convika iframe bridge share account data with validated token-free messages", async () => {
    const clock = makeClock();
    const backend = Fake.createFakeStudyBackend({ now: clock.now });

    // --- Entry Point A: Standalone assets/arcade.html ---
    const standaloneStorage = Fake.createMemoryStorage();
    standaloneStorage.setItem(
      Sync.GUEST_PROGRESS_KEY,
      JSON.stringify({ missed: ["match-ethics-at-the-bedside"], practiced: [], mastered: [], "flagged-rounds": [] })
    );
    const standaloneAdapter = backend.createClientAdapter({ storage: standaloneStorage });
    const standaloneWin = makeWindow({ origin: "https://hub.example.test", storage: standaloneStorage });
    const standaloneDoc = makeMinimalDom();
    const standalone = bootArcadeVm({
      win: standaloneWin,
      doc: standaloneDoc,
      extraGlobals: { __NSH_TEST_ADAPTER__: standaloneAdapter }
    });
    // Allow the complete asynchronous session check to finish.
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(standalone.ui.controller.getState().authStatus, "signed-out");

    // Sign in as Account A in standalone Arcade, play & flag a round.
    await standalone.ui.controller.signIn("student-a@example.test", "study-pass-a");
    standalone.run('setRoundFlag("cases-lunch-is-untouched", true); startRound("symptoms-delirium-and-dementia"); session.state.symptomLocations = session.state.symptomClues.map(c => c[1]); interaction("symptom-check", "check");');
    // Allow mutation flushes to finish.
    await new Promise((r) => setTimeout(r, 15));

    assert(standalone.hooks.getCurrentState().progress["flagged-rounds"].includes("cases-lunch-is-untouched"));
    assert(standalone.hooks.getCurrentState().progress.mastered.includes("symptoms-delirium-and-dementia"));

    // --- Entry Point B: Convika Hub parent + embedded srcdoc Arcade iframe ---
    const hubStorage = Fake.createMemoryStorage();
    const hubAdapter = backend.createClientAdapter({ storage: hubStorage });
    const hubCtrl = Sync.createStudySyncController({ adapter: hubAdapter, storage: hubStorage, now: clock.now });
    await hubCtrl.init();

    const capturedMessages = [];
    const parentWin = makeWindow({ origin: "https://hub.example.test", storage: hubStorage });
    const iframeStorage = Fake.createMemoryStorage();
    const iframeWin = makeWindow({ origin: "https://hub.example.test", parent: parentWin, storage: iframeStorage });
    const iframeDoc = makeMinimalDom();

    // Wire bidirectional postMessage simulation & capture every payload for security audit.
    parentWin.postMessage = (data, targetOrigin) => {
      capturedMessages.push({ direction: "iframe->parent", targetOrigin, data });
      parentWin._dispatchMessage({ source: iframeWin, origin: iframeWin.origin, data });
    };
    iframeWin.postMessage = (data, targetOrigin) => {
      capturedMessages.push({ direction: "parent->iframe", targetOrigin, data });
      iframeWin._dispatchMessage({ source: parentWin, origin: parentWin.origin, data });
    };

    const fakeFrame = {
      contentWindow: iframeWin,
      addEventListener() {},
      removeEventListener() {}
    };

    let openAccountCalls = 0;
    const parentBridge = Sync.createParentArcadeBridge({
      win: parentWin,
      frame: fakeFrame,
      controller: hubCtrl,
      onOpenAccount() { openAccountCalls += 1; }
    });

    const embedded = bootArcadeVm({ win: iframeWin, doc: iframeDoc });
    assert.equal(embedded.ui.mode, "iframe-bridge");

    // Sign in as Account A on the parent Hub -> iframe automatically receives A's progress from standalone!
    await hubCtrl.signIn("student-a@example.test", "study-pass-a");
    assert.equal(embedded.hooks.getCurrentState().progressMode, "account");
    assert(embedded.hooks.getCurrentState().progress["flagged-rounds"].includes("cases-lunch-is-untouched"));
    assert(embedded.hooks.getCurrentState().progress.mastered.includes("symptoms-delirium-and-dementia"));

    // Flag a Hard Mode round inside the Convika iframe -> syncs via parent -> visible on standalone Arcade!
    embedded.run('setRoundFlag("hard-cases-lunch-is-untouched", true);');
    await new Promise((r) => setTimeout(r, 15));
    await standalone.ui.controller.refresh();
    assert(standalone.hooks.getCurrentState().progress["flagged-rounds"].includes("hard-cases-lunch-is-untouched"));

    // Existing Convika n1-arcade-route routing still works!
    iframeWin._dispatchMessage({
      source: parentWin,
      origin: parentWin.origin,
      data: { type: "n1-arcade-route", view: "essential-games" }
    });
    assert.equal(embedded.hooks.getCurrentState().screen, "essential-games");

    // Security checks: spoofed origin, wrong sender, malformed shape, and token-bearing messages are REJECTED!
    assert.equal(
      Sync.validateFrameMessage(
        {
          type: "n1-study-state",
          protocolVersion: 1,
          generation: 1,
          authStatus: "signed-in",
          userLabel: "a@example.test",
          syncStatus: "synced",
          syncMessage: "",
          pendingCount: 0,
          hasLocalImportCandidate: false,
          localImportCount: 0,
          resetScreen: false,
          progress: Sync.emptyArcadeSnapshot(),
          access_token: "secret-jwt"
        },
        "parent-to-iframe"
      ),
      false,
      "Messages with credentials/tokens must be rejected"
    );

    const beforeSpoofFlags = toHostArray(embedded.hooks.getCurrentState().progress["flagged-rounds"]);
    parentWin._dispatchMessage({
      source: iframeWin,
      origin: "https://evil.example.test",
      data: {
        type: "n1-arcade-mutation",
        protocolVersion: 1,
        generation: hubCtrl.getState().generation,
        mutation: { kind: "set_flag", roundKey: "cases-lunch-is-untouched", flagged: false }
      }
    });
    parentWin._dispatchMessage({
      source: {},
      origin: iframeWin.origin,
      data: {
        type: "n1-arcade-command",
        protocolVersion: 1,
        command: "open-account"
      }
    });
    assert.equal(openAccountCalls, 0, "Wrong event.source must be ignored");
    assert.deepEqual(toHostArray(embedded.hooks.getCurrentState().progress["flagged-rounds"]), beforeSpoofFlags);

    // Sign out on parent Hub -> iframe clears active round/screen state and switches back to guest mode!
    embedded.run('startRound("cases-lunch-is-untouched");');
    assert.equal(embedded.hooks.getCurrentState().screen, "play");
    await hubCtrl.signOut();
    assert.equal(embedded.hooks.getCurrentState().progressMode, "guest");
    assert.equal(embedded.hooks.getCurrentState().hasSession, false);
    assert.equal(embedded.hooks.getCurrentState().screen, "home");

    // Sign in as Account B on parent Hub -> iframe shows ONLY B (empty), never A!
    await hubCtrl.signIn("student-b@example.test", "study-pass-b");
    assert.equal(embedded.hooks.getCurrentState().progressMode, "account");
    assert.deepEqual(toHostArray(embedded.hooks.getCurrentState().progress["flagged-rounds"]), []);
    assert.deepEqual(toHostArray(embedded.hooks.getCurrentState().progress.mastered), []);

    hubStorage.setItem(Sync.GUEST_PROGRESS_KEY, JSON.stringify({...Sync.emptyArcadeSnapshot(), missed:["guest"]}));
    const staleGen = hubCtrl.getState().generation-1;
    for (const command of ["dismiss-import","import-local"]) {
      parentWin._dispatchMessage({source:iframeWin,origin:iframeWin.origin,data:{
        type:"n1-arcade-command",protocolVersion:Sync.FRAME_PROTOCOL_VERSION,
        command,generation:staleGen
      }});
    }
    await Promise.resolve();
    assert.equal(hubCtrl.getState().hasLocalImportCandidate,true);
    assert.deepEqual(hubCtrl.getState().arcadeSnapshot.missed,[]);

    // Audit EVERY captured frame message: zero tokens, keys, or passwords ever crossed postMessage!
    assert(capturedMessages.length > 0);
    const forbiddenRegex = /access_token|refresh_token|service_role|study-pass|publishableKey|apikey|jwt/i;
    for (const msg of capturedMessages) {
      const serialized = JSON.stringify(msg.data);
      assert(!forbiddenRegex.test(serialized), "Forbidden secret token leaked in frame message: " + serialized);
    }

    // Standalone sign-out preserves browser-local guest progress!
    await standalone.ui.controller.signOut();
    assert.equal(standalone.hooks.getCurrentState().progressMode, "guest");
    assert.deepEqual(toHostArray(standalone.hooks.getCurrentState().progress.missed), ["match-ethics-at-the-bedside"]);

    parentBridge.destroy();
    hubCtrl.destroy();
    standalone.ui.controller.destroy();
  });

  // --------------------------------------------------------------------------
  // 9. Supabase adapter RPC/table contract check & config placeholder guard
  // --------------------------------------------------------------------------
  await test("Supabase adapter matches SQL RPC/table contracts and guards placeholder config", async () => {
    // Placeholder config must be treated as unconfigured (never connects or leaks).
    assert.equal(Sync.isConfiguredSupabaseConfig(null), false);
    assert.equal(Sync.isConfiguredSupabaseConfig({ url: "", publishableKey: "" }), false);
    assert.equal(
      Sync.isConfiguredSupabaseConfig({
        url: "https://YOUR_PROJECT_REF.supabase.co",
        publishableKey: "YOUR_SUPABASE_PUBLISHABLE_KEY"
      }),
      false
    );
    assert.equal(
      Sync.isConfiguredSupabaseConfig({
        url: "https://demo-ref.supabase.co",
        publishableKey: "sb_publishable_example_key"
      }),
      true
    );

    const calls = [];
    const mockSupabaseClient = {
      auth: {
        async getSession() {
          calls.push(["auth.getSession"]);
          return { data: { session: { user: { id: "11111111-1111-4111-8111-111111111111", email: "a@example.test" } } }, error: null };
        },
        onAuthStateChange(cb) {
          calls.push(["auth.onAuthStateChange"]);
          return { data: { subscription: { unsubscribe() {} } } };
        },
        async signInWithPassword(creds) {
          calls.push(["auth.signInWithPassword", creds.email]);
          return { data: { session: { user: { id: "11111111-1111-4111-8111-111111111111", email: creds.email } } }, error: null };
        },
        async signOut() {
          calls.push(["auth.signOut"]);
          return { error: null };
        },
        async resetPasswordForEmail(email, opts) {
          calls.push(["auth.resetPasswordForEmail", email, opts && opts.redirectTo]);
          return { error: null };
        },
        async updateUser(payload) {
          calls.push(["auth.updateUser", Boolean(payload.password)]);
          return { data: { user: { id: "11111111-1111-4111-8111-111111111111", email: "a@example.test" } }, error: null };
        }
      },
      from(table) {
        const query = {
          table,
          filters: [],
          select(cols) {
            query.cols = cols;
            return query;
          },
          order(col, opts) {
            query.orders = (query.orders || []).concat([[col, opts]]);
            return query;
          },
          eq(col, val) {
            query.filters.push([col, val]);
            return query;
          },
          async maybeSingle() {
            calls.push(["from.maybeSingle", table, query.filters]);
            return {
              data: {
                attempt_id: FIXTURE_ATTEMPT.attempt_id,
                assessment_id: FIXTURE_ATTEMPT.assessment_id,
                assessment_version: FIXTURE_ATTEMPT.assessment_version,
                score: "1",
                max_score: "2",
                completed_at: FIXTURE_ATTEMPT.completed_at,
                metadata: {}
              },
              error: null
            };
          },
          then(resolve) {
            calls.push(["from.select", table, query.filters]);
            resolve({ data: [], error: null });
          }
        };
        return query;
      },
      async rpc(name, params) {
        assert.equal(params.p_expected_user_id, uid);
        if (name === "nsh_password_ready") return {data:true};
        calls.push(["rpc", name, Object.keys(params).sort()]);
        if (name === "apply_arcade_round_mutation") {
          return {
            data: [{
              round_key: params.p_round_key,
              missed: false,
              practiced: true,
              mastered: true,
              flagged: Boolean(params.p_flagged),
              study_version: String(params.p_client_version),
              flag_version: String(params.p_client_version),
              applied: true,
              deduplicated: false,
              stale: false
            }],
            error: null
          };
        }
        if (name === "import_arcade_progress") {
          return { data: [{ imported_study_count: 2, imported_flag_count: 1 }], error: null };
        }
        if (name === "save_assessment_attempt") {
          return {
            data: [{
              attempt_id: params.p_attempt_id,
              assessment_id: params.p_assessment_id,
              assessment_version: params.p_assessment_version,
              score: String(params.p_score),
              max_score: String(params.p_max_score),
              completed_at: params.p_completed_at,
              metadata: params.p_metadata,
              created_at: params.p_completed_at,
              deduplicated: false
            }],
            error: null
          };
        }
        if (name === "set_assessment_question_flag") {
          return {
            data: [{
              assessment_id: params.p_assessment_id,
              question_id: params.p_question_id,
              flagged: params.p_flagged,
              flag_version: String(params.p_flag_version),
              applied: true,
              deduplicated: false,
              stale: false
            }],
            error: null
          };
        }
        throw new Error("Unexpected RPC: " + name);
      }
    };

    const uid = "11111111-1111-4111-8111-111111111111";
    const sbAdapter = Sync.createSupabaseStudyAdapter({ supabaseClient: mockSupabaseClient });
    assert.equal((await sbAdapter.init()).ok, true);
    assert.equal((await sbAdapter.getSession()).user.email, "a@example.test");
    assert.equal((await sbAdapter.fetchArcadeProgress(uid)).ok, true);

    const mutRes = await sbAdapter.applyArcadeMutation({
      mutationId: Sync.createUuid(),
      roundKey: "cases-lunch-is-untouched",
      kind: "clear_clean",
      flagged: null,
      clientVersion: 12345
    }, uid);
    assert.equal(mutRes.ok, true);
    assert.equal(mutRes.row.study_version, 12345);

    const impRes = await sbAdapter.importArcadeProgress([
      { round_key: "cases-lunch-is-untouched", missed: false, practiced: true, mastered: true, flagged: true }
    ], uid);
    assert.equal(impRes.ok, true);
    assert.equal(impRes.importedStudyCount, 2);

    const attRes = await sbAdapter.saveAssessmentAttempt(FIXTURE_ATTEMPT, uid);
    assert.equal(attRes.ok, true);
    assert.equal(attRes.attempt.score, 1);

    const getRes = await sbAdapter.getAssessmentAttempt(FIXTURE_ATTEMPT.attempt_id, uid);
    assert.equal(getRes.ok, true);
    assert.equal(getRes.attempt.max_score, 2);

    assert.equal((await sbAdapter.listAssessmentAttempts({ assessmentId: "demo-assessment" }, uid)).ok, true);

    const flgRes = await sbAdapter.setAssessmentQuestionFlag({
      assessmentId: "demo-assessment",
      questionId: "demo-q02",
      flagged: true,
      flagVersion: 555,
      mutationId: Sync.createUuid()
    }, uid);
    assert.equal(flgRes.ok, true);
    assert.equal(flgRes.flag.flag_version, 555);
    assert.equal((await sbAdapter.listAssessmentQuestionFlags({ assessmentId: "demo-assessment" }, uid)).ok, true);

    // Cross-check RPC names against the SQL migration file itself.
    const migrationSql = fs.readFileSync(
      path.join(ROOT, "supabase", "migrations", "20261211000001_student_study_activity.sql"),
      "utf8"
    );
    for (const rpcName of [
      "apply_arcade_round_mutation",
      "import_arcade_progress",
      "save_assessment_attempt",
      "set_assessment_question_flag"
    ]) {
      assert(migrationSql.includes("function public." + rpcName), "Missing SQL RPC " + rpcName);
    }
    assert(calls.some((c) => c[0] === "rpc" && c[1] === "apply_arcade_round_mutation"));
    assert(calls.some((c) => c[0] === "rpc" && c[1] === "save_assessment_attempt"));
    assert(calls.some((c) => c[0] === "rpc" && c[1] === "set_assessment_question_flag"));
  });

  await test("Failed queue storage survives refresh, switching and offline retry", async () => {
    const storage = Fake.createMemoryStorage();
    const backend = Fake.createFakeStudyBackend();
    const adapter = backend.createClientAdapter({storage});
    const ctrl = Sync.createStudySyncController({adapter,storage});
    await ctrl.init();
    await ctrl.signIn("student-a@example.test","study-pass-a");
    const set = storage.setItem;
    storage.setItem = (key, value) => {
      if (key.includes("queue")) throw Error("quota");
      set(key, value);
    };
    adapter.setOffline(true);
    const roundKey = "cases-lunch-is-untouched";
    assert.equal((await ctrl.recordArcadeMutation({roundKey,kind:"set_flag",flagged:true})).ok,false);
    assert.match(ctrl.getState().syncMessage,/only in this tab/);
    assert.equal(ctrl.getState().pendingCount,1);
    adapter.setOffline(false);
    adapter.failNext("applyArcadeMutation",1);
    await ctrl.refresh();
    assert.deepEqual(ctrl.getState().arcadeSnapshot["flagged-rounds"],[roundKey]);
    await ctrl.signOut();
    await ctrl.signIn("student-b@example.test","study-pass-b");
    assert.equal(ctrl.getState().pendingCount,0);
    await ctrl.signOut();
    await ctrl.signIn("student-a@example.test","study-pass-a");
    assert.equal(ctrl.getState().pendingCount,0);
    assert(backend.inspectUser(ctrl.getState().user.id).arcade[0].flagged);
  });

  await test("Legacy offline queue survives a missing acknowledgement and drains only on explicit success", async () => {
    const storage = Fake.createMemoryStorage();
    const adapter = Fake.createFakeStudyBackend().createClientAdapter({storage});
    const ctrl = Sync.createStudySyncController({adapter,storage});
    const key = "nsh-sync-v1-queue:11111111-1111-4111-8111-111111111111";
    const mutation = {mutationId:Sync.createUuid(), roundKey:"legacy", kind:"mark_missed", clientVersion:100};
    storage.setItem(key,JSON.stringify([mutation]));
    const save = adapter.applyArcadeMutation;
    adapter.applyArcadeMutation = async () => ({ok:true});
    await ctrl.init();
    await ctrl.signIn("student-a@example.test","study-pass-a");
    assert.equal(ctrl.getState().pendingCount,1);
    assert.equal(ctrl.getState().syncStatus,"error");
    assert.equal(JSON.parse(storage.getItem(key))[0].mutationId,mutation.mutationId);
    adapter.applyArcadeMutation = save;
    assert.equal((await ctrl.retryPending()).ok,true);
    assert.equal(storage.getItem(key),null);
    assert.deepEqual(ctrl.getState().arcadeSnapshot.missed,["legacy"]);
  });

  await test("Independent tab writes survive a concurrent acknowledgement and reload", async () => {
    const backend = Fake.createFakeStudyBackend();
    const storage = Fake.createMemoryStorage();
    const a = backend.createClientAdapter({storage}), b = backend.createClientAdapter({storage});
    const first = Sync.createStudySyncController({adapter:a,storage});
    const second = Sync.createStudySyncController({adapter:b,storage});
    await first.init();
    await first.signIn("student-a@example.test","study-pass-a");
    await second.init();
    const gate = a.delayNext("applyArcadeMutation");
    const pending = first.recordArcadeMutation({roundKey:"a",kind:"mark_missed"});
    b.setOffline(true);
    await second.recordArcadeMutation({roundKey:"b",kind:"mark_missed"});
    assert.equal(first.getState().pendingCount,2);
    a.setOffline(true);
    gate.release();
    await pending;
    const third = Sync.createStudySyncController({adapter:backend.createClientAdapter({storage}),storage});
    await third.init();
    assert.deepEqual(third.getState().arcadeSnapshot.missed.sort(),["a","b"]);
    assert.equal(third.getState().pendingCount,0);
  });

  await test("Guest lock completes under account mode and current durable progress wins over frame startup", async () => {
    const storage = Fake.createMemoryStorage();
    let release;
    const parent = {postMessage(){}};
    const win = makeWindow({storage,parent});
    const arcade = bootArcadeVm({win,doc:makeMinimalDom(),extraGlobals:{
      navigator:{locks:{request(key, fn){release=fn; return Promise.resolve();}}},
      Event:class {}, dispatchEvent(){}
    }});
    const ctrl = Sync.createStudySyncController({adapter:Fake.createFakeStudyBackend().createClientAdapter({storage}),storage});
    await ctrl.init();
    ctrl.setExternalGuestSnapshot(arcade.hooks.getGuestSnapshot());
    arcade.run('setRoundFlag("cases-lunch-is-untouched",true)');
    await ctrl.signIn("student-a@example.test","study-pass-a");
    arcade.hooks.setAccountMode({...Sync.emptyArcadeSnapshot(),missed:["match-ethics-at-the-bedside"]},()=>{});
    release();
    assert.equal(ctrl.getState().localImportCount,1);
    assert.deepEqual(toHostArray(arcade.hooks.getCurrentState().progress.missed),["match-ethics-at-the-bedside"]);
    await ctrl.importGuestProgress();
    assert.deepEqual(ctrl.getState().arcadeSnapshot["flagged-rounds"],["cases-lunch-is-untouched"]);
    arcade.hooks.setGuestMode();
    assert.deepEqual(toHostArray(arcade.hooks.getGuestSnapshot().missed),[]);
    assert.deepEqual(toHostArray(arcade.hooks.getGuestSnapshot()["flagged-rounds"]),["cases-lunch-is-untouched"]);
  });

  await test("Diagnostic route survives either initial message order but never an account switch", async () => {
    for (const routeFirst of [true,false]) {
      const parent = {postMessage(){}};
      const win = makeWindow({parent});
      const arcade = bootArcadeVm({win,doc:makeMinimalDom()});
      const post = data => win._dispatchMessage({source:parent,origin:win.origin,data});
      const state = {generation:2,authStatus:"signed-in",syncStatus:"synced",arcadeSnapshot:Sync.emptyArcadeSnapshot()};
      const route = {type:"n1-arcade-route",view:"arcade",roundKey:"priority-reservoir-empties"};
      post(Sync.sanitizeStateForIframe({...state,generation:1,authStatus:"loading"},false));
      if (routeFirst) post(route);
      post(Sync.sanitizeStateForIframe(state,true));
      if (!routeFirst) post(route);
      assert.equal(arcade.hooks.getCurrentState().screen,"play");
      post(Sync.sanitizeStateForIframe({...state,generation:3},true));
      assert.equal(arcade.hooks.getCurrentState().screen,"home");
    }
  });

  await test("A delayed SDK request keeps A's expected UUID even if dispatched with B's JWT", async () => {
    const uid = "11111111-1111-4111-8111-111111111111";
    let current = uid, release;
    const gate = new Promise(resolve => {release=resolve;});
    const dispatched = [];
    const client = {
      auth: {
        getSession: async()=>({data:{session:{user:{id:current}}}}),
        onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})
      },
      from() { return {select(){return this;},eq(key,value){
        assert.equal(key,"user_id");
        assert.equal(value,uid);
        return Promise.resolve({data:[]});
      }}; },
      async rpc(name, params) {
        if (name==="nsh_password_ready") return {data:current===params.p_expected_user_id};
        await gate;
        dispatched.push([name,params.p_expected_user_id,current]);
        return {error:{code:"42501",message:"Account mismatch"}};
      }
    };
    const ctrl = Sync.createStudySyncController({storage:Fake.createMemoryStorage(),adapter:Sync.createSupabaseStudyAdapter({supabaseClient:client})});
    await ctrl.init();
    const pending = [
      ctrl.recordArcadeMutation({roundKey:"a",kind:"mark_missed"}),
      ctrl.importGuestProgress({...Sync.emptyArcadeSnapshot(),missed:["a"]}),
      ctrl.assessments.saveAttempt(FIXTURE_ATTEMPT),
      ctrl.assessments.flagQuestion({assessmentId:"demo",questionId:"q"})
    ];
    current = "22222222-2222-4222-8222-222222222222";
    release();
    assert((await Promise.all(pending)).every(result=>!result.ok));
    assert.equal(new Set(dispatched.map(item=>item[0])).size,4);
    assert(dispatched.every(([,expected,actual])=>expected===uid && actual===current));
    assert.equal(ctrl.getState().pendingCount,1);
  });

  console.log(`\nAll ${results.length} NSH-ARCADE-SYNC-01 verification suites passed.`);
}

main().catch((err) => {
  console.error("TEST FAILURE:", err && err.message ? err.message : err, err && err.stack ? "\n" + err.stack : "");
  process.exit(1);
});
