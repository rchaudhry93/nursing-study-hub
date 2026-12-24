"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createTwoClientHarness } = require("../dev/offline-sync-harness.js");

const R1 = "cases-a-change-during-lunch";
const R2 = "cases-after-a-cough";
const R3 = "priority-reservoir-empties";

test("E018: dropped response after server commit + retry deduplicates cleanly without losing later edits", async () => {
  const h = createTwoClientHarness();
  const cA = h.spawnClient("A");
  const cB = h.spawnClient("B");
  await cA.init();
  await cB.init();
  await cA.controller.signIn(h.users.A.email, h.users.A.password);
  await cB.controller.signIn(h.users.A.email, h.users.A.password);

  // Server commits R1 clear_clean, but network drops the response to Client A
  cA.adapter.dropNextResponseAfterCommit("applyArcadeMutation", 1);
  const dropped = await cA.controller.recordArcadeMutation({ kind: "clear_clean", roundKey: R1 });
  assert.equal(dropped.ok, false);
  assert.equal(cA.controller.getState().pendingCount, 1);

  // Client B pulls and already sees R1 practiced/mastered; then Client B flags R1
  await cB.controller.refresh();
  assert.ok(cB.controller.getState().arcadeSnapshot.mastered.includes(R1));
  await cB.controller.recordArcadeMutation({ kind: "set_flag", roundKey: R1, flagged: true });

  // Client A retries its dropped mutation -> server deduplicates cleanly, queue drains to 0, flag preserved
  const retryRes = await cA.controller.retryPending();
  assert.equal(retryRes.ok, true);
  assert.equal(cA.controller.getState().pendingCount, 0);
  assert.equal(cA.controller.getState().syncStatus, "synced");
  assert.ok(cA.controller.getState().arcadeSnapshot["flagged-rounds"].includes(R1));
  assert.ok(cA.controller.getState().arcadeSnapshot.mastered.includes(R1));
});

test("E018: duplicate delivery & delayed out-of-order two-client writes converge deterministically", async () => {
  const h = createTwoClientHarness();
  const cA = h.spawnClient("A");
  const cB = h.spawnClient("B");
  await cA.init();
  await cB.init();
  await cA.controller.signIn(h.users.A.email, h.users.A.password);
  await cB.controller.signIn(h.users.A.email, h.users.A.password);

  // Duplicate delivery on R1
  cA.adapter.duplicateNextDelivery("applyArcadeMutation", 1);
  const dupRes = await cA.controller.recordArcadeMutation({ kind: "set_flag", roundKey: R1, flagged: true });
  assert.equal(dupRes.ok, true);
  assert.equal(cA.controller.getState().pendingCount, 0);

  // Delayed write: Client A starts mark_missed at T1 (delayed in transit); Client B clears cleanly at T2 > T1
  const delayA = cA.adapter.delayNext("applyArcadeMutation");
  const pA = cA.controller.recordArcadeMutation({ kind: "mark_missed", roundKey: R2 });
  h.clock.advance(500);
  const resB = await cB.controller.recordArcadeMutation({ kind: "clear_clean", roundKey: R2 });
  assert.equal(resB.ok, true);

  // Release Client A's stale delayed write -> server rejects as stale without clobbering Client B's newer clear_clean
  delayA.release();
  const resA = await pA;
  assert.equal(resA.ok, true);
  await cA.controller.refresh();
  await cB.controller.refresh();

  assert.ok(cA.controller.getState().arcadeSnapshot.mastered.includes(R2));
  assert.ok(!cA.controller.getState().arcadeSnapshot.missed.includes(R2));
  assert.deepEqual(cA.controller.getState().arcadeSnapshot, cB.controller.getState().arcadeSnapshot);
});

test("E018: tab close during in-flight save (pre-delivery AND post-commit) preserves data on reopen", async () => {
  const h = createTwoClientHarness();
  let cA = h.spawnClient("A");
  await cA.init();
  await cA.controller.signIn(h.users.A.email, h.users.A.password);

  // Case 1: Tab closes BEFORE request reaches server (delayed pre-send)
  const preGate = cA.adapter.delayNext("applyArcadeMutation");
  const inflight1 = cA.controller.recordArcadeMutation({ kind: "set_flag", roundKey: R1, flagged: true });
  cA.closeTab();
  preGate.release();
  await inflight1;

  // Reopen tab with same persistent storage -> queued R1 flag flushes cleanly to server
  cA = cA.reopenTab();
  await cA.init();
  assert.equal(cA.controller.getState().pendingCount, 0);
  assert.ok(cA.controller.getState().arcadeSnapshot["flagged-rounds"].includes(R1));

  // Case 2: Tab closes AFTER server commits R2 but BEFORE client receives ACK
  const postGate = cA.adapter.delayNextResponseAfterCommit("applyArcadeMutation");
  const inflight2 = cA.controller.recordArcadeMutation({ kind: "clear_clean", roundKey: R2 });
  await Promise.resolve();
  cA.closeTab();
  postGate.release();
  await inflight2;

  // Reopen tab -> deduplicates R2 on server, drains queue, preserves both R1 flag and R2 mastered
  cA = cA.reopenTab();
  await cA.init();
  assert.equal(cA.controller.getState().pendingCount, 0);
  assert.ok(cA.controller.getState().arcadeSnapshot["flagged-rounds"].includes(R1));
  assert.ok(cA.controller.getState().arcadeSnapshot.mastered.includes(R2));
});

test("E019: reload, account switching, stale session abort, and idempotent guest import", async () => {
  const h = createTwoClientHarness();
  let client = h.spawnClient("SharedBrowser", {
    initialStorage: {
      "n1-finals-arcade-v2-progress": JSON.stringify({
        practiced: [R1],
        mastered: [R1],
        missed: [],
        "flagged-rounds": [R1, R3],
      }),
    },
  });
  await client.init();
  await client.controller.signIn(h.users.A.email, h.users.A.password);

  // Guest import fails once (dropped response after commit), retry succeeds idempotently without overwriting later edits
  client.adapter.dropNextResponseAfterCommit("importArcadeProgress", 1);
  const impFail = await client.controller.importGuestProgress();
  assert.equal(impFail.ok, false);
  const impOk = await client.controller.importGuestProgress();
  assert.equal(impOk.ok, true);
  assert.ok(client.controller.getState().arcadeSnapshot["flagged-rounds"].includes(R1));
  assert.ok(client.controller.getState().arcadeSnapshot["flagged-rounds"].includes(R3));

  // User A unflags R3, then re-imports guest progress -> newer cloud unflag MUST NOT be overwritten
  await client.controller.recordArcadeMutation({ kind: "set_flag", roundKey: R3, flagged: false });
  await client.controller.importGuestProgress();
  assert.ok(!client.controller.getState().arcadeSnapshot["flagged-rounds"].includes(R3));

  // Stale session: start delayed write for A, sign out and sign in as B -> B must NEVER see A's data
  const gate = client.adapter.delayNext("applyArcadeMutation");
  const staleWrite = client.controller.recordArcadeMutation({ kind: "clear_clean", roundKey: R2 });
  await client.controller.signOut();
  await client.controller.signIn(h.users.B.email, h.users.B.password);
  gate.release();
  await staleWrite;
  assert.equal(client.controller.getState().arcadeSnapshot.practiced.length, 0);
  assert.equal(client.controller.getState().arcadeSnapshot["flagged-rounds"].length, 0);

  // Reload as B, then switch back to A -> A's pending R2 flushes cleanly and guest key still intact!
  client = client.reopenTab();
  await client.init();
  assert.equal(client.controller.getState().user.id, h.users.B.id);
  await client.controller.signOut();
  await client.controller.signIn(h.users.A.email, h.users.A.password);
  assert.ok(client.controller.getState().arcadeSnapshot.mastered.includes(R2));
  assert.ok(client.storage.getItem("n1-finals-arcade-v2-progress"), "old guest progress key preserved");
});

test("E019-E020: storage exhaustion (QuotaExceededError) retires legacy queue & corrupt entry never strands valid mutations", async () => {
  const h = createTwoClientHarness();
  const uid = h.users.A.id;
  const legacyKey = "nsh-sync-v1-queue:" + uid;
  const legacyMutation = {
    mutationId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    roundKey: R1,
    kind: "set_flag",
    flagged: true,
    clientVersion: 1_766_000_000_050,
    createdAt: "2026-12-22T00:00:00.000Z",
  };
  const validItemMutation = {
    mutationId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    roundKey: R2,
    kind: "clear_clean",
    clientVersion: 1_766_000_000_060,
    createdAt: "2026-12-22T00:00:01.000Z",
  };

  // Seed: 1 legacy v1 queue item + 1 corrupt :item: entry + 1 valid :item: entry
  let client = h.spawnClient("QuotaAndCorrupt", {
    initialStorage: {
      [legacyKey]: JSON.stringify([legacyMutation]),
      [legacyKey + ":item:corrupt-id"]: "{truncated-json",
      [legacyKey + ":item:" + validItemMutation.mutationId]: JSON.stringify(validItemMutation),
    },
  });
  await client.init();

  // Simulate 100% full localStorage (setItem throws QuotaExceededError, removeItem works)
  client.storage.setQuotaFull(true);
  await client.controller.signIn(h.users.A.email, h.users.A.password);

  // Both legacy R1 AND valid R2 (after corrupt entry!) MUST have flushed to server!
  const snap = client.controller.getState().arcadeSnapshot;
  assert.ok(snap["flagged-rounds"].includes(R1), "legacy queued mutation flushed");
  assert.ok(snap.mastered.includes(R2), "valid mutation after corrupt queue key MUST NOT be stranded");
  // Legacy queue key MUST be retired via removeItem even while storage is full!
  assert.equal(client.storage.getItem(legacyKey), null, "legacy v1 queue key retired even under QuotaExceededError");

  // Also test new mutation recorded while storage is full & offline -> stays in memory, flushes on reconnect
  client.adapter.setOffline(true);
  const failWrite = await client.controller.recordArcadeMutation({ kind: "set_flag", roundKey: R3, flagged: true });
  assert.equal(failWrite.ok, false);
  assert.equal(client.controller.getState().syncStatus, "error");
  client.adapter.setOffline(false);
  const recovered = await client.controller.retryPending();
  assert.equal(recovered.ok, true);
  assert.ok(client.controller.getState().arcadeSnapshot["flagged-rounds"].includes(R3));
});

test("C010: schema-corrupt queue entries, orphan :ack: keys, and backward clock skew across reload never deadlock FIFO flush or regress HLC versions", async () => {
  const h = createTwoClientHarness();
  const uid = h.users.A.id;
  const base = "nsh-sync-v1-queue:" + uid;

  // Seed schema-corrupt JSON (NaN clientVersion, invalid kind), mismatched key ID, orphan :ack:, plus valid mutations
  const validEarly = {
    mutationId: "11111111-2222-4333-8444-555555555551",
    roundKey: R1,
    kind: "set_flag",
    flagged: true,
    clientVersion: 1_766_000_500_000,
    createdAt: "2026-12-23T00:00:00.000Z",
  };
  const validLate = {
    mutationId: "11111111-2222-4333-8444-555555555552",
    roundKey: R2,
    kind: "clear_clean",
    clientVersion: 1_766_000_600_000,
    createdAt: "2026-12-23T00:01:00.000Z",
  };

  let client = h.spawnClient("SchemaAndClock");
  await client.init();
  await client.controller.signIn(h.users.A.email, h.users.A.password);

  // Seed poisoned/orphan/valid offline entries, go offline, step system clock BACKWARD by 10 minutes, and reopen tab!
  client.storage.setItem(base + ":item:poison-nan", JSON.stringify({
    mutationId: "poison-nan",
    roundKey: R3,
    kind: "set_flag",
    flagged: true,
    clientVersion: "not-a-number",
  }));
  client.storage.setItem(base + ":item:poison-kind", JSON.stringify({
    mutationId: "poison-kind",
    roundKey: R3,
    kind: "bogus_mutation_kind",
    clientVersion: 1,
  }));
  client.storage.setItem(base + ":ack:orphan-legacy-id", "1");
  client.storage.setItem(base + ":item:" + validLate.mutationId, JSON.stringify(validLate));
  client.storage.setItem(base + ":item:" + validEarly.mutationId, JSON.stringify(validEarly));

  h.clock.set(1_766_000_000_000);
  client = client.reopenTab();
  client.adapter.failNext("fetchArcadeProgress", 1);
  await client.init();
  client.adapter.setOffline(true);

  // Poisoned items & orphan :ack: are retired immediately; valid queued items remain sorted cleanly
  assert.equal(client.storage.getItem(base + ":item:poison-nan"), null, "NaN clientVersion item quarantined");
  assert.equal(client.storage.getItem(base + ":item:poison-kind"), null, "Invalid kind item quarantined");
  assert.equal(client.storage.getItem(base + ":ack:orphan-legacy-id"), null, "Orphan :ack: key cleaned up");
  assert.equal(client.controller.getState().pendingCount, 2);

  // Unflag R1 while clock is still 10 minutes behind validEarly.clientVersion -> HLC must advance past 1_766_000_500_000!
  await client.controller.recordArcadeMutation({ kind: "set_flag", roundKey: R1, flagged: false });
  assert.equal(client.controller.getState().pendingCount, 3);

  // Reconnect and flush -> FIFO drains all 3 valid mutations in causal order, leaving R1 unflagged and R2 mastered!
  client.adapter.setOffline(false);
  const flushed = await client.controller.retryPending();
  assert.equal(flushed.ok, true);
  assert.equal(client.controller.getState().pendingCount, 0);
  assert.ok(!client.controller.getState().arcadeSnapshot["flagged-rounds"].includes(R1), "HLC unflag won despite backward clock skew");
  assert.ok(client.controller.getState().arcadeSnapshot.mastered.includes(R2), "R2 flushed cleanly past quarantined poison items");
});
