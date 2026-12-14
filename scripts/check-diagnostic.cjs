#!/usr/bin/env node
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const projectRoot = path.resolve(__dirname, "..");
const bank = require(path.join(projectRoot, "assets/diagnostic-bank.js"));
const engine = require(path.join(projectRoot, "assets/diagnostic-engine.js"));
const testFixtures = JSON.parse(
  fs.readFileSync(path.join(projectRoot, "fixtures/diagnostic-test-cases.json"), "utf8")
);

function resolveChoiceForSymbol(item, symbol) {
  if (symbol === "skipped") return undefined;
  if (symbol === "correct") return item.correctChoiceId;
  if (symbol === "safety-distractor") {
    assert(
      Array.isArray(item.safetyCriticalChoiceIds) && item.safetyCriticalChoiceIds.length > 0,
      `Expected safetyCriticalChoiceIds on ${item.id}`
    );
    return item.safetyCriticalChoiceIds[0];
  }
  if (symbol === "incorrect") {
    const nonSafetyWrong = item.choices.find(
      (c) => c.id !== item.correctChoiceId && !item.safetyCriticalChoiceIds.includes(c.id)
    );
    assert(nonSafetyWrong, `Expected non-safety incorrect choice on ${item.id}`);
    return nonSafetyWrong.id;
  }
  throw new Error(`Unknown symbolic response: ${symbol}`);
}

function buildResponses(caseDef) {
  const responses = {};
  for (const item of bank.items) {
    const sym = Object.prototype.hasOwnProperty.call(caseDef.overrides || {}, item.id)
      ? caseDef.overrides[item.id]
      : caseDef.default;
    const choice = resolveChoiceForSymbol(item, sym);
    if (choice !== undefined) responses[item.id] = choice;
  }
  return responses;
}

// 1. Structural & content integrity checks on the 40-item practice bank
console.log("1. Checking 40-item bank structure, answer balance, and local target mappings...");
assert.equal(bank.assessmentId, "n1-diagnostic");
assert.equal(bank.assessmentVersion, "1");
assert.equal(bank.statusLabel, "N1 study practice · Not faculty validated");
assert.equal(bank.units.length, 6);
assert.equal(bank.skills.length, 20);
assert.equal(bank.items.length, 40);

const answerLetterCounts = { A: 0, B: 0, C: 0, D: 0 };
const seenItemIds = new Set();
const arcadeHtml = fs.readFileSync(path.join(projectRoot, "assets/arcade.html"), "utf8");
const arcadeScript = arcadeHtml.match(/<script>([\s\S]*?)<\/script>/)[1];

// Extract live Arcade round registry directly from assets/arcade.html
const stubEl = () => ({
  getBoundingClientRect: () => ({ width: 0, height: 0 }),
  style: {},
  classList: { toggle() {} },
  dataset: {},
  append() {},
  prepend() {},
  before() {},
  setAttribute() {},
  querySelectorAll: () => [],
  querySelector: () => null,
  addEventListener() {},
});
const liveRounds = vm.runInNewContext(
  arcadeScript.split("let session;")[0] + "\neveryRound.map(r => ({ key: r.key, unitIndex: r.data.unit, mode: r.mode.id }));",
  {
    document: { body: stubEl(), querySelector: stubEl, createElement: stubEl },
    window: { top: 0, self: 0 },
  }
);
const liveRoundMap = new Map(liveRounds.map((r) => [r.key, r]));
assert.equal(liveRoundMap.size, 535);

const previewPath = path.join(projectRoot, "convika/Nursing Study Hub.html");
const previewHtml = fs.existsSync(previewPath) ? fs.readFileSync(previewPath, "utf8") : "";

for (const item of bank.items) {
  assert(!seenItemIds.has(item.id), `Duplicate item id ${item.id}`);
  seenItemIds.add(item.id);
  assert.equal(item.choices.length, 4, item.id);
  const cids = new Set(item.choices.map((c) => c.id));
  assert.equal(cids.size, 4, item.id);
  assert(cids.has(item.correctChoiceId), item.id);
  for (const cid of cids) {
    assert(typeof item.rationales[cid] === "string" && item.rationales[cid].length > 20, `${item.id}:${cid}`);
  }
  for (const sc of item.safetyCriticalChoiceIds) {
    assert(cids.has(sc) && sc !== item.correctChoiceId, `Invalid safety choice on ${item.id}`);
  }
  const keyChoice = item.choices.find((c) => c.id === item.correctChoiceId);
  answerLetterCounts[keyChoice.label]++;

  // Verify source markdown and exact section heading
  const srcFull = path.join(projectRoot, item.sourceLessonPath);
  assert(fs.existsSync(srcFull), `Missing source markdown ${item.sourceLessonPath}`);
  const md = fs.readFileSync(srcFull, "utf8");
  assert(
    md.includes(`## ${item.sourceSectionHeading}`),
    `Missing section heading "${item.sourceSectionHeading}" in ${item.sourceLessonPath}`
  );

  // Verify local lesson HTML and hosted lesson section ID
  const lesson = bank.lessonCatalog[item.lessonId];
  assert(lesson, `Dangling lessonId ${item.lessonId}`);
  assert(fs.existsSync(path.join(projectRoot, lesson.localHref)), `Missing local lesson HTML ${lesson.localHref}`);
  if (previewHtml) {
    assert(
      previewHtml.includes(`id="${lesson.hostedHref.slice(1)}"`),
      `Missing hosted section ${lesson.hostedHref} in convika-preview.html`
    );
  }

  // Verify live Arcade round key
  const round = liveRoundMap.get(item.roundKey);
  assert(round, `Dangling Arcade roundKey ${item.roundKey}`);
  const unitIdx = bank.units.findIndex((u) => u.id === item.unitId);
  assert.equal(round.unitIndex, unitIdx, `Unit mismatch for ${item.id} -> ${item.roundKey}`);
}
assert.deepEqual(answerLetterCounts, { A: 10, B: 10, C: 10, D: 10 });
console.log("   OK: 40 items verified (10 A / 10 B / 10 C / 10 D, all lesson & 535-round targets valid).");

// 2. Deterministic mixed-topic question order
console.log("2. Checking deterministic mixed-topic ordering...");
const order1 = engine.buildQuestionOrder(bank, 0);
const order2 = engine.buildQuestionOrder(bank, 0);
assert.deepEqual(order1, order2);
assert.equal(order1.length, 40);
assert.equal(new Set(order1).size, 40);
const itemById = new Map(bank.items.map((it) => [it.id, it]));
for (let i = 1; i < order1.length; i++) {
  assert.notEqual(
    itemById.get(order1[i]).skillId,
    itemById.get(order1[i - 1]).skillId,
    `Adjacent items share skill at index ${i}`
  );
}
console.log("   OK: Reproducible mixed-topic order has all 40 items and zero adjacent same-skill pairs.");

// 3. Synthetic scoring cases (including all 5 reference/scoring-cases.json cases)
console.log("3. Running synthetic scoring, safety, tie, and evidence test cases...");
for (const c of testFixtures.scoringCases) {
  const responses = buildResponses(c);
  const res = engine.scoreAttempt(bank, responses, { hosted: false, returnResultId: "test-result-1" });
  const exp = c.expected;
  if (exp.submissionBlocked !== undefined) {
    assert.equal(res.submissionBlocked, exp.submissionBlocked, c.name);
    assert.equal(res.canSubmit, !exp.submissionBlocked, c.name);
    continue;
  }
  assert.equal(res.score, exp.score, `${c.name}: score`);
  assert.equal(res.maxScore, exp.maxScore, `${c.name}: maxScore`);
  assert.equal(res.incorrect, exp.incorrect, `${c.name}: incorrect`);
  assert.equal(res.skipped, exp.skipped, `${c.name}: skipped`);
  assert.equal(res.correct + res.incorrect + res.skipped, res.maxScore, `${c.name}: totals`);
  if (exp.safetyMisses !== undefined) {
    assert.equal(res.safetyMisses, exp.safetyMisses, `${c.name}: safetyMisses`);
  }
  if (exp.prioritySkills !== undefined) {
    assert.deepEqual(
      res.prioritySkills.map((s) => s.skillId),
      exp.prioritySkills,
      `${c.name}: prioritySkills`
    );
  }
  if (exp.moreEvidenceNeeded !== undefined) {
    assert.deepEqual(
      res.moreEvidenceNeeded.map((s) => s.skillId),
      exp.moreEvidenceNeeded,
      `${c.name}: moreEvidenceNeeded`
    );
  }
  if (exp.moreEvidenceNeededCount !== undefined) {
    assert.equal(res.moreEvidenceNeeded.length, exp.moreEvidenceNeededCount, `${c.name}: moreEvidenceNeededCount`);
  }
  if (exp.firstLessonId !== undefined) {
    assert.equal(res.firstLessonId, exp.firstLessonId, `${c.name}: firstLessonId`);
  }
  if (exp.firstRoundKey !== undefined) {
    assert.equal(res.firstRoundKey, exp.firstRoundKey, `${c.name}: firstRoundKey`);
  }
  if (exp.maintenancePractice !== undefined) {
    assert.equal(res.maintenancePractice, exp.maintenancePractice, `${c.name}: maintenancePractice`);
    assert(res.maintenanceSteps.length >= 6, `${c.name}: maintenanceSteps`);
  }
  if (exp.partialSubmissionConfirmation !== undefined) {
    assert.equal(res.partialSubmissionConfirmation, exp.partialSubmissionConfirmation, `${c.name}: partialSubmissionConfirmation`);
  }
  if (exp.leadWithMissingEvidence !== undefined) {
    assert.equal(res.leadWithMissingEvidence, exp.leadWithMissingEvidence, `${c.name}: leadWithMissingEvidence`);
  }
  if (exp.firstSkillDeduplicatedSteps !== undefined) {
    assert.equal(res.prioritySkills[0].practiceSteps.length, exp.firstSkillDeduplicatedSteps, `${c.name}: dedup steps`);
    assert.equal(res.prioritySkills[0].practiceSteps[0].questionIds.length, 2, `${c.name}: merged questionIds`);
  }
}
console.log(`   OK: All ${testFixtures.scoringCases.length} scoring fixtures passed.`);

// 4. Two-student distinct study plan verification
console.log("4. Comparing two different students to verify distinct plans...");
const planA = engine.scoreAttempt(bank, buildResponses(testFixtures.twoStudentComparison.studentA), { hosted: false, returnResultId: "stu-a" });
const planB = engine.scoreAttempt(bank, buildResponses(testFixtures.twoStudentComparison.studentB), { hosted: false, returnResultId: "stu-b" });
assert.notEqual(planA.firstLessonId, planB.firstLessonId);
assert.notEqual(planA.firstRoundKey, planB.firstRoundKey);
assert.deepEqual(planA.prioritySkills.map((s) => s.skillId), ["glucose-management", "oxygenation", "perfusion"]);
assert.deepEqual(planB.prioritySkills.map((s) => s.skillId), ["pregnancy-warning-signs", "mobility-neurovascular", "elimination"]);
console.log("   OK: Student A ->", planA.firstLessonId, "+", planA.firstRoundKey);
console.log("   OK: Student B ->", planB.firstLessonId, "+", planB.firstRoundKey);

// 5. Persistence, idempotency, storage failures, damaged drafts, unknown versions, and historical snapshots
console.log("5. Testing persistence, idempotency, storage failure, damaged data, and version preservation...");
const backing = new Map([
  ["n1-finals-arcade-v2-progress", JSON.stringify({ missed: ["cases-the-allergy-field"], practiced: [], mastered: [], "flagged-rounds": ["cases-the-allergy-field"] })],
]);
const mockStorage = {
  getItem: (k) => (backing.has(k) ? backing.get(k) : null),
  setItem: (k, v) => backing.set(k, String(v)),
  removeItem: (k) => backing.delete(k),
};
const mgr = engine.createStorageManager(mockStorage);
const draft = {
  attemptId: engine.createAttemptId(),
  assessmentId: bank.assessmentId,
  assessmentVersion: bank.assessmentVersion,
  bankVersion: bank.bankVersion,
  scoringVersion: bank.scoringVersion,
  startedAt: "2026-12-11T10:00:00.000Z",
  currentIndex: 3,
  questionOrder: order1,
  responses: buildResponses(testFixtures.scoringCases[0]),
  flaggedIds: ["oxygenation-01"],
};
mgr.saveDraft(draft);
assert.equal(mgr.loadDraft(bank).attemptId, draft.attemptId);
mgr.setFlag("oxygenation-01", true);
assert(mgr.isFlagged("oxygenation-01"));

const built = engine.createCompletedAttempt(bank, draft, { completedAt: "2026-12-11T10:25:00.000Z" });
assert(built.ok);
const save1 = mgr.saveCompletedAttempt(built.attempt);
const save2 = mgr.saveCompletedAttempt(built.attempt); // retry with same attemptId
assert.equal(save1.duplicate, false);
assert.equal(save2.duplicate, true);
assert.equal(mgr.loadAttempts().length, 1);
assert.equal(mgr.loadDraft(bank), null, "Draft cleared after completed attempt persisted");

// Start a second attempt and confirm earlier attempt is retained
const draft2 = { ...draft, attemptId: engine.createAttemptId(), responses: buildResponses(testFixtures.scoringCases[1]) };
const built2 = engine.createCompletedAttempt(bank, draft2, { completedAt: "2026-12-11T11:00:00.000Z" });
mgr.saveCompletedAttempt(built2.attempt);
assert.equal(mgr.loadAttempts().length, 2);

// Corrupt draft and unknown schema version must NOT break saved attempts or Arcade progress
backing.set(engine.STORAGE_KEYS.draft, "{not valid json!!!");
assert.equal(mgr.loadDraft(bank), null);
assert.equal(mgr.loadAttempts().length, 2);
backing.set(engine.STORAGE_KEYS.draft, JSON.stringify({ schemaVersion: 999, attemptId: "future" }));
assert.equal(mgr.loadDraft(bank), null);
backing.set(engine.STORAGE_KEYS.draft, JSON.stringify({ schemaVersion: 1, attemptId: "stale-ids", questionOrder: ["nonexistent-01"], responses: {} }));
assert.equal(mgr.loadDraft(bank), null);
backing.set(engine.STORAGE_KEYS.draft, JSON.stringify({ schemaVersion: 1, attemptId: "bad-responses", questionOrder: order1, responses: [] }));
assert.equal(mgr.loadDraft(bank), null);
assert.equal(mgr.loadAttempts().length, 2);
assert(backing.has("n1-finals-arcade-v2-progress"), "Arcade progress untouched");

// Clear diagnostic data must leave Arcade progress untouched
mgr.clearAllDiagnosticData();
assert.equal(mgr.loadAttempts().length, 0);
assert(backing.has("n1-finals-arcade-v2-progress"), "Clear diagnostic data leaves Arcade progress intact");

// Storage blocked/quota failure still works in-session and reports warning
const blockedStorage = {
  getItem() { throw new Error("SecurityError"); },
  setItem() { const e = new Error("QuotaExceededError"); e.name = "QuotaExceededError"; throw e; },
  removeItem() { throw new Error("SecurityError"); },
};
const degradedMgr = engine.createStorageManager(blockedStorage);
degradedMgr.saveDraft(draft);
const degradedSave = degradedMgr.saveCompletedAttempt(built.attempt);
assert.equal(degradedSave.persisted, false);
assert(degradedMgr.getStatus().degraded === true);
assert(degradedMgr.getAttemptById(built.attempt.attemptId) !== null, "Completed attempt still viewable in-session");

const onDisk = JSON.stringify({schemaVersion: draft.schemaVersion || 1, attempts: [built.attempt]});
const quotaMgr = engine.createStorageManager({
  ...blockedStorage,
  getItem(key) { return key === engine.STORAGE_KEYS.attempts ? onDisk : null; },
});
assert.equal(quotaMgr.saveCompletedAttempt(built2.attempt).persisted, false);
assert.deepEqual(quotaMgr.loadAttempts().map(a => a.attemptId), [built2.attempt.attemptId, built.attempt.attemptId]);

// Older version snapshot preservation & stale target fallback
const legacyAttempt = JSON.parse(JSON.stringify(built.attempt));
legacyAttempt.bankVersion = "0.9.0-legacy";
delete legacyAttempt.snapshot.itemReviewSnapshots; // simulate older attempt without retained item text
legacyAttempt.snapshot.prioritySkills[0].practiceSteps[0].lessonId = "ndee/removed-lesson";
legacyAttempt.snapshot.prioritySkills[0].practiceSteps[0].roundKey = "removed-round-key";
const hydratedLegacy = engine.hydrateAttemptForDisplay(legacyAttempt, bank, { hosted: true });
assert.equal(hydratedLegacy.score, 35, "Legacy score preserved without rescoring");
assert.equal(hydratedLegacy.versionChanged, true);
assert.equal(hydratedLegacy.unavailableReviewCount, 40);
assert(hydratedLegacy.reviewItems[0].unavailableMessage.includes("0.9.0-legacy"));
assert.equal(hydratedLegacy.topPriorities[0].practiceSteps[0].lesson.stale, true);
assert.equal(hydratedLegacy.topPriorities[0].practiceSteps[0].lesson.href, "#ndee");
assert.equal(hydratedLegacy.topPriorities[0].practiceSteps[0].round.stale, true);
assert(hydratedLegacy.topPriorities[0].practiceSteps[0].round.href.startsWith("#arcade"));

// Account sync payload contract check
const acctPayload = engine.buildAccountAttemptPayload(built.attempt, { includeSelectedChoices: false });
assert.equal(acctPayload.attempt_id, built.attempt.attemptId);
assert.equal(acctPayload.assessment_id, "n1-diagnostic");
assert.equal(acctPayload.assessment_version, "1");
assert.equal(acctPayload.score, 35);
assert.equal(acctPayload.max_score, 40);
assert.equal(acctPayload.metadata.metadata_version, 1);
assert(!JSON.stringify(acctPayload).includes("stem"), "No question bank text in account payload");
console.log("   OK: Persistence, fault tolerance, version preservation, stale links, and sync payload verified.");

// 6. Direct Arcade launch across unit/difficulty filters + stale round key handling (without overwriting saved filters)
console.log("6. Testing Arcade direct round routing (hash + postMessage) across filters and stale keys...");
function runArcadeRouteTest(initialHash, initialSavedUnit, postMsg) {
  const store = new Map([
    ["n1-finals-arcade-v1-filters", JSON.stringify({ unit: initialSavedUnit })],
  ]);
  const listeners = {};
  const appEl = {
    innerHTML: "",
    before() {},
    prepended: [],
    prepend(node) { this.prepended.push(node); },
    append(node) { this.prepended.push(node); },
    querySelectorAll: () => [],
    querySelector: () => null,
    addEventListener() {},
  };
  const navActions = {
    children: [],
    append(node) { this.children.push(node); },
  };
  const hardToggleEl = { textContent: "Enter Hard Mode", attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } };
  const doc = {
    querySelector: (sel) => {
      if (sel === "#app") return appEl;
      if (sel === "#hard-toggle") return hardToggleEl;
      if (sel === ".nav-actions") return navActions;
      if (sel === "#diagnostic-return-link") return navActions.children.find((c) => c.id === "diagnostic-return-link") || null;
      return stubEl();
    },
    createElement: (tag) => ({ tag, style: {}, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, classList: { toggle() {} }, remove() {} }),
    querySelectorAll: () => [],
    body: stubEl(),
    addEventListener() {},
  };
  const win = {
    origin: "http://127.0.0.1:8000",
    parent: {},
    top: 1,
    self: postMsg ? 2 : 1,
    scrollTo() {},
    addEventListener(name, cb) { listeners[name] = cb; },
  };
  const ctx = {
    document: doc,
    window: win,
    URLSearchParams,
    location: { hash: initialHash },
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
    },
    console,
    setTimeout: () => {},
  };
  vm.runInNewContext(arcadeScript + "\nthis.__state = () => ({ screen, hardMode, selections, currentKey: session?.queue?.[0]?.key || null });", ctx);
  if (postMsg) {
    listeners.message({ source: win.parent, origin: win.origin, data: postMsg });
  }
  return { state: ctx.__state(), appEl, navActions, hardToggleEl, savedFilters: JSON.parse(store.get("n1-finals-arcade-v1-filters")) };
}

// Launch a Hard Mode Unit 5 round while saved filter is Unit 0 (Core)
const hardTargetKey = liveRounds.find((r) => r.key.startsWith("hard-") && r.unitIndex === 5).key;
const resHash = runArcadeRouteTest(`#round=${hardTargetKey}&returnResult=att-123`, 0, null);
assert.equal(resHash.state.currentKey, hardTargetKey);
assert.equal(resHash.state.hardMode, true);
assert.equal(resHash.state.selections.unit, 5);
assert.equal(resHash.savedFilters.unit, 0, "Saved unit preference must not be overwritten");
assert(resHash.navActions.children.some((c) => c.id === "diagnostic-return-link" && c.href.includes("att-123")));

// Launch via postMessage (Convika iframe mode) into a Core Unit 1 round from Unit 4 saved filter
const resMsg = runArcadeRouteTest("", 4, { type: "n1-arcade-route", view: "arcade", roundKey: "priority-reservoir-empties" });
assert.equal(resMsg.state.currentKey, "priority-reservoir-empties");
assert.equal(resMsg.state.hardMode, false);
assert.equal(resMsg.state.selections.unit, 1);
assert.equal(resMsg.savedFilters.unit, 4, "Saved unit preference preserved in iframe mode");

// Stale round key falls back gracefully with notice banner
const resStale = runArcadeRouteTest("#round=stale-nonexistent-round-999", 0, null);
assert.equal(resStale.state.currentKey, null);
assert.equal(resStale.state.screen, "home");
assert(resStale.appEl.prepended.some((n) => n.className === "route-notice" && n.textContent.includes("no longer available")));

console.log("   OK: Direct Arcade hash + postMessage routing, cross-unit/hard-mode switching, filter preservation, and stale-key fallback verified.");
console.log("ALL DIAGNOSTIC CHECKS PASSED.");
