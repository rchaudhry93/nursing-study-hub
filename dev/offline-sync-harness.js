/*
 * Deterministic two-client mock harness with controllable network, clock, and storage faults (E017).
 * Wraps dev/fake-study-adapter.js and assets/study-sync.js for repeatable offline chaos testing.
 */
"use strict";

const Sync = require("../assets/study-sync.js");
const Fake = require("./fake-study-adapter.js");

function createControllableClock(startMs = 1_766_000_000_000) {
  let current = startMs;
  return {
    now() {
      current += 10;
      return current;
    },
    peek() {
      return current;
    },
    advance(ms) {
      current += ms;
      return current;
    },
    set(ms) {
      current = ms;
      return current;
    },
  };
}

function createFaultyStorage(initialEntries = {}) {
  const map = new Map(Object.entries(initialEntries));
  let quotaFull = false;
  let readBlocked = false;
  return {
    setQuotaFull(flag) {
      quotaFull = Boolean(flag);
    },
    setReadBlocked(flag) {
      readBlocked = Boolean(flag);
    },
    getItem(key) {
      if (readBlocked) throw new Error("SecurityError: storage read blocked");
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      if (readBlocked) throw new Error("SecurityError: storage blocked");
      if (quotaFull) {
        const err = new Error("QuotaExceededError: simulated storage exhaustion");
        err.name = "QuotaExceededError";
        throw err;
      }
      map.set(key, String(value));
    },
    removeItem(key) {
      if (readBlocked) throw new Error("SecurityError: storage blocked");
      map.delete(key);
    },
    keys() {
      if (readBlocked) throw new Error("SecurityError: storage read blocked");
      return Array.from(map.keys());
    },
    get length() {
      if (readBlocked) throw new Error("SecurityError: storage read blocked");
      return map.size;
    },
    key(index) {
      if (readBlocked) throw new Error("SecurityError: storage read blocked");
      return Array.from(map.keys())[index] ?? null;
    },
    _map: map,
  };
}

function wrapAdapterWithChaos(baseAdapter) {
  const dropAfterCommit = new Map();
  const duplicateCalls = new Map();
  const delayedAfterCommit = new Map();

  function takeCount(map, method) {
    const n = map.get(method) || 0;
    if (n > 0) {
      map.set(method, n - 1);
      return true;
    }
    return false;
  }

  const wrapped = Object.create(baseAdapter);

  wrapped.dropNextResponseAfterCommit = function (methodName, count = 1) {
    dropAfterCommit.set(methodName, (dropAfterCommit.get(methodName) || 0) + count);
  };

  wrapped.duplicateNextDelivery = function (methodName, count = 1) {
    duplicateCalls.set(methodName, (duplicateCalls.get(methodName) || 0) + count);
  };

  wrapped.delayNextResponseAfterCommit = function (methodName) {
    let release;
    const promise = new Promise((r) => { release = r; });
    if (!delayedAfterCommit.has(methodName)) delayedAfterCommit.set(methodName, []);
    delayedAfterCommit.get(methodName).push({ promise });
    return { release };
  };

  wrapped.applyArcadeMutation = async function (mutation, expectedUid) {
    const res = await baseAdapter.applyArcadeMutation(mutation, expectedUid);
    if (takeCount(duplicateCalls, "applyArcadeMutation")) {
      // Simulate network/proxy delivering the identical mutation a second time.
      const dupRes = await baseAdapter.applyArcadeMutation(mutation, expectedUid);
      if (!dupRes.ok) return dupRes;
    }
    if (delayedAfterCommit.get("applyArcadeMutation")?.length) {
      const gate = delayedAfterCommit.get("applyArcadeMutation").shift();
      await gate.promise;
    }
    if (takeCount(dropAfterCommit, "applyArcadeMutation")) {
      return { ok: false, code: "NETWORK_ERROR", message: "Simulated dropped response after server commit." };
    }
    return res;
  };

  wrapped.importArcadeProgress = async function (rows, expectedUid) {
    const res = await baseAdapter.importArcadeProgress(rows, expectedUid);
    if (takeCount(dropAfterCommit, "importArcadeProgress")) {
      return { ok: false, code: "NETWORK_ERROR", message: "Simulated dropped response after import commit." };
    }
    return res;
  };

  return wrapped;
}

function createTwoClientHarness(options = {}) {
  const clock = createControllableClock(options.startMs || 1_766_000_000_000);
  const backend = Fake.createFakeStudyBackend({ now: () => clock.now() });
  const validRoundKeys = new Set(options.validRoundKeys || [
    "cases-a-change-during-lunch",
    "cases-after-a-cough",
    "cases-after-repeated-vomiting",
    "priority-reservoir-empties",
    "math-convert-a-pregnancy-duration",
  ]);
  const isValidRoundKey = (k) => validRoundKeys.has(k);

  function spawnClient(name, opts = {}) {
    const storage = opts.storage || createFaultyStorage(opts.initialStorage || {});
    const sessionStorage = opts.sessionStorage || createFaultyStorage();
    const baseAdapter = backend.createClientAdapter({ storage: sessionStorage });
    const adapter = wrapAdapterWithChaos(baseAdapter);
    const skewMs = opts.clockSkewMs || 0;
    const controller = Sync.createStudySyncController({
      adapter,
      storage,
      isValidRoundKey,
      now: () => clock.now() + skewMs,
    });
    return {
      name,
      storage,
      sessionStorage,
      adapter,
      controller,
      async init() {
        return controller.init();
      },
      closeTab() {
        controller.destroy();
      },
      reopenTab(reopenOpts = {}) {
        return spawnClient(name, {
          storage,
          sessionStorage,
          clockSkewMs: reopenOpts.clockSkewMs ?? skewMs,
        });
      },
    };
  }

  return {
    clock,
    backend,
    spawnClient,
    createFaultyStorage,
    users: {
      A: { id: "11111111-1111-4111-8111-111111111111", email: "student-a@example.test", password: "study-pass-a" },
      B: { id: "22222222-2222-4222-8222-222222222222", email: "student-b@example.test", password: "study-pass-b" },
    },
  };
}

module.exports = {
  createControllableClock,
  createFaultyStorage,
  createTwoClientHarness,
};
