'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { extractRepoSnapshot, validateCrossSurfaceLinks, validateCandidatePacket } = require('../scripts/check-cross-surface-links.cjs');

const ROOT = path.resolve(__dirname, '..');

test('real repository passes cross-surface link & disconnected-content validator with zero errors', () => {
  const snapshot = extractRepoSnapshot(ROOT);
  const result = validateCrossSurfaceLinks(snapshot);
  assert.equal(result.ok, true, JSON.stringify(result.errors));
  assert.equal(result.stats.lessons, 69);
  assert.equal(result.stats.rounds, 535);
  assert.equal(result.stats.guides, 44);
  assert.equal(result.stats.confirmedRoundMappedLessons, 32);
  assert.equal(result.stats.flashcardTopics, 6);

  const candFile = path.resolve(ROOT, '../evidence/C009-candidate-mappings-and-synonyms.json');
  if (fs.existsSync(candFile)) {
    const packet = JSON.parse(fs.readFileSync(candFile, 'utf8'));
    const candRes = validateCandidatePacket(snapshot, packet);
    assert.equal(candRes.ok, true, JSON.stringify(candRes.errors));
    assert.equal(candRes.stats.totalCoveredLessons, 69);
    assert.equal(candRes.stats.candidateSynonyms, 20);
  }
});

test('negative fixture proves validator catches every missing destination, broken anchor, disconnected content, and bad candidate packet failure', () => {
  const brokenFixture = {
    lessons: [
      { id: 'unit-a/lesson-1', unit: 'unit-a', htmlExists: true },
      { id: 'unit-a/lesson-missing-html', unit: 'unit-a', htmlExists: false },
      { id: 'unit-a/orphan-lesson', unit: 'unit-a', htmlExists: true },
    ],
    refPages: ['README.md'],
    htmlAnchors: {
      'unit-a/lesson-1.md': ['valid-heading'],
    },
    lessonLinks: [
      { from: 'unit-a/lesson-1', href: 'does-not-exist.md', resolved: 'unit-a/does-not-exist.md' },
      { from: 'unit-a/lesson-1', href: 'lesson-missing-html.md', resolved: 'unit-a/lesson-missing-html.md' },
      { from: 'unit-a/lesson-missing-html', href: 'lesson-1.md', resolved: 'unit-a/lesson-1.md', anchor: 'nonexistent-heading' },
    ],
    refLessonTargets: [
      { from: 'README.md', resolved: 'unit-a/lesson-1.md' },
    ],
    diagnosticTargets: [
      { source: 'diag-bad-lesson', lessonId: 'unit-a/ghost-lesson', roundKey: 'cases-valid' },
      { source: 'diag-bad-round', lessonId: 'unit-a/lesson-1', roundKey: 'cases-missing-round' },
    ],
    rounds: [
      { key: 'cases-valid', mode: 'cases', guide: [3], caseId: null },
      { key: 'symptoms-broken', mode: 'symptoms', guide: [999], caseId: 'ghost-case' },
    ],
    guideKeys: [3, 44],
    practiceTopics: ['Unit A', 'Broken Topic Name'],
    flashcardTopics: ['Unit A', 'Orphan Flashcard Topic'],
  };

  const result = validateCrossSurfaceLinks(brokenFixture);
  assert.equal(result.ok, false);
  const codes = new Set(result.errors.map(e => e.code));
  for (const expectedCode of [
    'MISSING_LESSON_HTML',
    'BROKEN_LESSON_LINK',
    'BROKEN_LESSON_ANCHOR',
    'DISCONNECTED_LESSON',
    'MISSING_DIAGNOSTIC_LESSON',
    'MISSING_DIAGNOSTIC_ROUND',
    'MISSING_ARCADE_GUIDE',
    'BROKEN_CASE_LINK',
    'BROKEN_HARD_CASE_LINK',
    'UNCOVERED_ARCADE_GUIDE',
    'BROKEN_FLASHCARD_TOPIC',
    'DISCONNECTED_FLASHCARD_TOPIC',
  ]) {
    assert.ok(codes.has(expectedCode), `Expected validator to catch ${expectedCode}; got ${[...codes].join(', ')}`);
  }

  const badPacketRes = validateCandidatePacket(brokenFixture, {
    candidateLessonMappings: [
      { proposalId: 'BAD-1', lessonId: 'unit-a/lesson-1', roundKeys: ['no-such-round'] },
    ],
    practiceDeserts: [
      { proposalId: 'BAD-2', lessonId: 'unit-a/lesson-1' },
    ],
    candidateSearchSynonyms: [
      { proposalId: 'SYN-1', terms: [], lessonIds: ['unit-a/ghost'] },
    ],
  });
  assert.equal(badPacketRes.ok, false);
  const candCodes = new Set(badPacketRes.errors.map(e => e.code));
  for (const c of ['CANDIDATE_ALREADY_CONFIRMED', 'CANDIDATE_UNKNOWN_ROUND', 'DESERT_OVERLAP_LESSON', 'SYNONYM_EMPTY_TERMS', 'SYNONYM_UNKNOWN_LESSON']) {
    assert.ok(candCodes.has(c), `Expected candidate validator to catch ${c}`);
  }
});

test('lesson-practice.js consumes return position once, expires stale >2h positions, zeroes scrollY from #learning-center inline links, and skips hashchange DOM thrash', () => {
  const code = fs.readFileSync(path.join(ROOT, 'assets/lesson-practice.js'), 'utf8');
  const store = new Map();
  let now = 1_700_000_000_000;
  let renderCount = 0;
  const hashListeners = [];
  const win = {
    scrollY: 2450,
    location: { search: '', hash: '#dashboard' },
    NSHDiagnosticBank: { items: [], maintenancePractice: [], roundCatalog: {} },
    addEventListener(type, fn) { if (type === 'hashchange') hashListeners.push(fn); },
    scrollTo() {},
  };
  const doc = {
    querySelectorAll(sel) {
      if (sel === 'section.library-page') { renderCount++; return []; }
      return [];
    },
    querySelector(sel) {
      if (sel === 'section.library-page') return {};
      return null;
    },
    getElementById() { return null; },
  };
  const ctx = {
    window: win,
    location: win.location,
    document: doc,
    sessionStorage: {
      getItem: k => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: k => store.delete(k),
    },
    Date: { now: () => now },
    requestAnimationFrame: fn => fn(),
  };
  vm.runInNewContext(code, ctx);
  const api = win.NSHLessonPractice;
  assert.ok(api);

  // 1. Consume-once prevents repeat jumps on subsequent fresh visits
  api.saveReturnPosition('ndee/raas', '#learn-ndee--raas');
  const first = api.consumeReturnPosition('ndee/raas');
  assert.equal(first.scrollY, 2450);
  assert.equal(api.consumeReturnPosition('ndee/raas'), null, 'Second visit must not re-consume stale scrollY');

  // 2. Explicit scrollY=0 (used by #learning-center inline practice links) overrides window.scrollY
  api.saveReturnPosition('ndee/raas', '#learn-ndee--raas', 0);
  assert.equal(api.consumeReturnPosition('ndee/raas').scrollY, 0);

  // 3. Stale (>2h) return entries expire safely
  api.saveReturnPosition('ndee/raas', '#learn-ndee--raas', 1800);
  now += 2 * 60 * 60 * 1000 + 1000;
  assert.equal(api.consumeReturnPosition('ndee/raas'), null);

  // 4. hashchange only re-renders library bars when demoMappings=1 toggles
  const beforeCalls = renderCount;
  win.location.hash = '#flashcards';
  hashListeners.forEach(fn => fn());
  assert.equal(renderCount, beforeCalls, 'Unrelated hashchange must not rebuild 138 practice bars');
  win.location.hash = '#learn-ndee--raas?demoMappings=1';
  hashListeners.forEach(fn => fn());
  assert.equal(renderCount, beforeCalls + 1, 'Toggling demoMappings=1 triggers exactly one re-render');
});
