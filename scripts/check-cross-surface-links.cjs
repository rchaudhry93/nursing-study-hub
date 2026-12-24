#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function extractRepoSnapshot(rootDir) {
  const libDir = path.join(rootDir, 'N1 Learning Library');
  const lcDir = path.join(rootDir, 'learning-center');
  const unitDirs = fs.readdirSync(libDir, { withFileTypes: true })
    .filter(e => e.isDirectory() && !e.name.startsWith('.'))
    .map(e => e.name)
    .sort();

  const lessons = [];
  const lessonLinks = [];
  const htmlAnchors = {};
  const collectHtmlIds = htmlPath => {
    if (!fs.existsSync(htmlPath)) return [];
    const raw = fs.readFileSync(htmlPath, 'utf8');
    return [...raw.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  };
  for (const unit of unitDirs) {
    const files = fs.readdirSync(path.join(libDir, unit)).filter(f => f.endsWith('.md')).sort();
    for (const file of files) {
      const id = `${unit}/${file.slice(0, -3)}`;
      const mdPath = path.join(libDir, unit, file);
      const htmlPath = path.join(lcDir, `${id}.html`);
      const htmlExists = fs.existsSync(htmlPath);
      lessons.push({ id, unit, htmlExists });
      if (htmlExists) htmlAnchors[`${id}.md`] = collectHtmlIds(htmlPath);
      const md = fs.readFileSync(mdPath, 'utf8');
      for (const m of md.matchAll(/\[[^\]]+\]\(([^)#]+\.md)(?:#([^)]+))?\)/g)) {
        const href = m[1];
        const anchor = m[2] || '';
        if (/^https?:\/\//i.test(href)) continue;
        const resolved = path.posix.normalize(`${unit}/${href}`);
        lessonLinks.push({ from: id, href, resolved, anchor });
      }
    }
  }

  const refPages = fs.readdirSync(libDir).filter(f => f.endsWith('.md')).sort();
  for (const rf of refPages) {
    const refHtml = path.join(lcDir, rf === 'README.md' ? 'index.html' : rf.replace(/\.md$/, '.html'));
    if (fs.existsSync(refHtml)) htmlAnchors[rf] = collectHtmlIds(refHtml);
  }
  const refLessonTargets = [];
  for (const rf of refPages) {
    const md = fs.readFileSync(path.join(libDir, rf), 'utf8');
    for (const m of md.matchAll(/\[[^\]]+\]\(([^)#]+\.md)(?:#([^)]+))?\)/g)) {
      const href = m[1];
      const anchor = m[2] || '';
      if (/^https?:\/\//i.test(href)) continue;
      refLessonTargets.push({ from: rf, resolved: path.posix.normalize(href), anchor });
    }
  }

  const diagRaw = fs.readFileSync(path.join(rootDir, 'assets/diagnostic-bank.js'), 'utf8');
  const diagBank = JSON.parse(
    diagRaw.match(/"use strict";\s*return\s+(\{[\s\S]*\});\s*\}\);\s*$/)[1].replace(/\\\//g, '/')
  );

  const arcadeHtml = fs.readFileSync(path.join(rootDir, 'assets/arcade.html'), 'utf8');
  const arcadeScript = arcadeHtml.match(/<script>([\s\S]*?)<\/script>/)[1];
  const dummyEl = () => ({
    classList: { toggle() {}, add() {}, remove() {} },
    dataset: {},
    setAttribute() {},
    getAttribute: () => null,
    querySelectorAll: () => [],
    querySelector: () => null,
    append() {},
    addEventListener() {},
    select() {},
    focus() {},
    getBoundingClientRect: () => ({ width: 0, height: 0 }),
    innerHTML: '',
  });
  let arcade = null;
  vm.runInNewContext(
    arcadeScript + '\n__cap({ rounds: everyRound.map(r => ({ key: r.key, mode: r.mode.id, guide: r.data.guide || [], caseId: r.data.caseId || null })), guideKeys: Object.keys(guidePages).map(Number) });',
    {
      __cap: o => { arcade = o; },
      document: { getElementById: () => dummyEl(), querySelector: () => dummyEl(), querySelectorAll: () => [], createElement: () => dummyEl(), body: dummyEl(), documentElement: dummyEl(), addEventListener() {} },
      window: { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }), location: { hash: '', search: '', pathname: '/assets/arcade.html', protocol: 'http:' }, navigator: {}, parent: null, top: null },
      location: { hash: '', search: '', pathname: '/assets/arcade.html', protocol: 'http:' },
      localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
      sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
      navigator: {},
      history: { replaceState() {}, pushState() {} },
      URLSearchParams,
      console: { log() {}, warn() {}, error() {} },
      setTimeout: () => 0,
      clearTimeout() {},
      requestAnimationFrame: () => 0,
    }
  );

  const hubHtml = fs.readFileSync(path.join(rootDir, 'Nursing_Study_Hub_Layout_Revised.html'), 'utf8');
  const practiceTopics = [...hubHtml.matchAll(/data-practice-topic="([^"]+)"/g)].map(m => m[1]);
  const fcMatch = hubHtml.match(/<script type="application\/json" id="flashcard-data">([\s\S]*?)<\/script>/);
  const flashcards = JSON.parse(fcMatch[1]);
  const flashcardTopics = [...new Set(flashcards.map(c => c.topic))].sort();

  const diagnosticTargets = [
    ...diagBank.items.map(it => ({ source: it.id, lessonId: it.lessonId, roundKey: it.roundKey })),
    ...(diagBank.maintenancePractice || []).map((mp, idx) => ({ source: `maintenance-${idx}`, lessonId: mp.lessonId, roundKey: mp.roundKey })),
  ];

  return {
    lessons,
    refPages,
    htmlAnchors,
    lessonLinks,
    refLessonTargets,
    diagnosticTargets,
    rounds: arcade.rounds,
    guideKeys: arcade.guideKeys,
    practiceTopics,
    flashcardTopics,
  };
}

function validateCrossSurfaceLinks(snapshot) {
  const errors = [];
  const warnings = [];

  const lessonIds = new Set(snapshot.lessons.map(l => l.id));
  const refFiles = new Set(snapshot.refPages || []);
  const roundKeys = new Set(snapshot.rounds.map(r => r.key));
  const guideSet = new Set(snapshot.guideKeys);
  const flashcardTopicSet = new Set(snapshot.flashcardTopics);
  const practiceTopicSet = new Set(snapshot.practiceTopics);

  // 1. Built lesson HTML presence
  for (const l of snapshot.lessons) {
    if (!l.htmlExists) {
      errors.push({ code: 'MISSING_LESSON_HTML', source: l.id, detail: `Missing generated HTML for lesson ${l.id}` });
    }
  }

  // 2. Intra-library lesson links, optional #anchor targets & in-degree orphan detection
  const anchorMap = new Map(Object.entries(snapshot.htmlAnchors || {}).map(([k, ids]) => [k, new Set(ids)]));
  const inDegree = new Map(snapshot.lessons.map(l => [l.id, 0]));
  for (const link of snapshot.lessonLinks) {
    const noExt = link.resolved.replace(/\.md$/, '');
    const isRef = refFiles.has(link.resolved);
    const isLesson = lessonIds.has(noExt);
    if (!isRef && !isLesson) {
      errors.push({ code: 'BROKEN_LESSON_LINK', source: link.from, detail: `Unresolved markdown target ${link.href} (${link.resolved})` });
    } else {
      if (isLesson && noExt !== link.from) {
        inDegree.set(noExt, (inDegree.get(noExt) || 0) + 1);
      }
      if (link.anchor && anchorMap.has(link.resolved) && !anchorMap.get(link.resolved).has(link.anchor)) {
        errors.push({ code: 'BROKEN_LESSON_ANCHOR', source: link.from, detail: `Unresolved anchor #${link.anchor} in ${link.resolved}` });
      }
    }
  }
  for (const link of (snapshot.refLessonTargets || [])) {
    const noExt = link.resolved.replace(/\.md$/, '');
    if (lessonIds.has(noExt)) {
      inDegree.set(noExt, (inDegree.get(noExt) || 0) + 1);
      if (link.anchor && anchorMap.has(link.resolved) && !anchorMap.get(link.resolved).has(link.anchor)) {
        errors.push({ code: 'BROKEN_LESSON_ANCHOR', source: link.from, detail: `Unresolved anchor #${link.anchor} in ${link.resolved}` });
      }
    }
  }
  for (const [id, count] of inDegree.entries()) {
    if (count === 0) {
      errors.push({ code: 'DISCONNECTED_LESSON', source: id, detail: `Lesson ${id} has 0 incoming references from lessons or reference pages` });
    }
  }

  // 3. Diagnostic -> lesson & round destinations
  const mappedLessons = new Set();
  for (const t of snapshot.diagnosticTargets) {
    if (!lessonIds.has(t.lessonId)) {
      errors.push({ code: 'MISSING_DIAGNOSTIC_LESSON', source: t.source, detail: `Unknown lessonId ${t.lessonId}` });
    } else {
      mappedLessons.add(t.lessonId);
    }
    if (!roundKeys.has(t.roundKey)) {
      errors.push({ code: 'MISSING_DIAGNOSTIC_ROUND', source: t.source, detail: `Unknown roundKey ${t.roundKey}` });
    }
  }

  // 4. Arcade guide & caseId references + uncovered guide detection
  const usedGuides = new Set();
  for (const r of snapshot.rounds) {
    for (const g of (r.guide || [])) {
      if (!guideSet.has(g)) {
        errors.push({ code: 'MISSING_ARCADE_GUIDE', source: r.key, detail: `Round ${r.key} references missing guide ${g}` });
      } else {
        usedGuides.add(g);
      }
    }
    if (r.caseId) {
      if (!roundKeys.has(`cases-${r.caseId}`)) {
        errors.push({ code: 'BROKEN_CASE_LINK', source: r.key, detail: `Missing core case cases-${r.caseId}` });
      }
      if (!roundKeys.has(`hard-cases-${r.caseId}`)) {
        errors.push({ code: 'BROKEN_HARD_CASE_LINK', source: r.key, detail: `Missing hard case hard-cases-${r.caseId}` });
      }
    }
  }
  for (const g of snapshot.guideKeys) {
    if (!usedGuides.has(g)) {
      errors.push({ code: 'UNCOVERED_ARCADE_GUIDE', source: String(g), detail: `Study guide ${g} is not referenced by any Arcade round` });
    }
  }

  // 5. Hub unit -> Flashcard topic destinations
  for (const topic of snapshot.practiceTopics) {
    if (!flashcardTopicSet.has(topic)) {
      errors.push({ code: 'BROKEN_FLASHCARD_TOPIC', source: 'Hub unit practice link', detail: `data-practice-topic "${topic}" has no matching flashcards` });
    }
  }
  for (const topic of snapshot.flashcardTopics) {
    if (!practiceTopicSet.has(topic)) {
      errors.push({ code: 'DISCONNECTED_FLASHCARD_TOPIC', source: topic, detail: `Flashcard topic "${topic}" has no Hub unit data-practice-topic link` });
    }
  }

  const unmappedLessons = snapshot.lessons.filter(l => !mappedLessons.has(l.id)).map(l => l.id);
  if (unmappedLessons.length > 0) {
    warnings.push({
      code: 'UNMAPPED_DIAGNOSTIC_LESSONS',
      count: unmappedLessons.length,
      detail: `${unmappedLessons.length} of ${snapshot.lessons.length} lessons have no confirmed round-level diagnostic mapping (unit-level Flashcard practice remains available).`,
    });
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    stats: {
      lessons: snapshot.lessons.length,
      rounds: snapshot.rounds.length,
      guides: snapshot.guideKeys.length,
      confirmedRoundMappedLessons: mappedLessons.size,
      unmappedLessonsCount: unmappedLessons.length,
      flashcardTopics: snapshot.flashcardTopics.length,
    },
  };
}

function validateCandidatePacket(snapshot, packet) {
  const errors = [];
  const lessonIds = new Set(snapshot.lessons.map(l => l.id));
  const roundKeys = new Set(snapshot.rounds.map(r => r.key));
  const confirmedLessons = new Set(snapshot.diagnosticTargets.map(t => t.lessonId).filter(id => lessonIds.has(id)));
  const validStudioViews = new Set(['n2-math', 'n2-setup', 'n2-dosing', 'n2-iv', 'n2-mixed']);
  const seenCandidateLessons = new Set();

  for (const m of (packet.candidateLessonMappings || [])) {
    if (!lessonIds.has(m.lessonId)) {
      errors.push({ code: 'CANDIDATE_UNKNOWN_LESSON', source: m.proposalId || m.lessonId, detail: `Unknown lessonId ${m.lessonId}` });
    }
    if (confirmedLessons.has(m.lessonId)) {
      errors.push({ code: 'CANDIDATE_ALREADY_CONFIRMED', source: m.proposalId || m.lessonId, detail: `Lesson ${m.lessonId} is already confirmed in diagnostic bank` });
    }
    if (seenCandidateLessons.has(m.lessonId)) {
      errors.push({ code: 'CANDIDATE_DUPLICATE_LESSON', source: m.proposalId || m.lessonId, detail: `Duplicate candidate entry for ${m.lessonId}` });
    }
    seenCandidateLessons.add(m.lessonId);
    const hasRounds = Array.isArray(m.roundKeys) && m.roundKeys.length > 0;
    const hasView = Boolean(m.studioView);
    if (!hasRounds && !hasView) {
      errors.push({ code: 'CANDIDATE_EMPTY_TARGET', source: m.proposalId || m.lessonId, detail: `Candidate mapping must specify roundKeys or studioView` });
    }
    for (const rk of (m.roundKeys || [])) {
      if (!roundKeys.has(rk)) {
        errors.push({ code: 'CANDIDATE_UNKNOWN_ROUND', source: m.proposalId || m.lessonId, detail: `Unknown roundKey ${rk}` });
      }
    }
    if (hasView && !validStudioViews.has(m.studioView)) {
      errors.push({ code: 'CANDIDATE_INVALID_VIEW', source: m.proposalId || m.lessonId, detail: `Invalid studioView ${m.studioView}` });
    }
  }

  for (const d of (packet.practiceDeserts || [])) {
    if (!lessonIds.has(d.lessonId)) {
      errors.push({ code: 'DESERT_UNKNOWN_LESSON', source: d.proposalId || d.lessonId, detail: `Unknown desert lessonId ${d.lessonId}` });
    }
    if (confirmedLessons.has(d.lessonId) || seenCandidateLessons.has(d.lessonId)) {
      errors.push({ code: 'DESERT_OVERLAP_LESSON', source: d.proposalId || d.lessonId, detail: `Desert lesson ${d.lessonId} overlaps confirmed or candidate-mapped lessons` });
    }
    seenCandidateLessons.add(d.lessonId);
  }

  const seenSynonyms = new Set();
  for (const s of (packet.candidateSearchSynonyms || [])) {
    if (!s.proposalId || seenSynonyms.has(s.proposalId)) {
      errors.push({ code: 'SYNONYM_DUPLICATE_ID', source: s.proposalId || 'unknown', detail: `Duplicate or missing synonym proposalId` });
    }
    seenSynonyms.add(s.proposalId);
    if (!Array.isArray(s.terms) || s.terms.length === 0) {
      errors.push({ code: 'SYNONYM_EMPTY_TERMS', source: s.proposalId || 'unknown', detail: `Synonym proposal has no terms` });
    }
    for (const lid of (s.lessonIds || [])) {
      if (!lessonIds.has(lid)) {
        errors.push({ code: 'SYNONYM_UNKNOWN_LESSON', source: s.proposalId || 'unknown', detail: `Unknown synonym target lessonId ${lid}` });
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    stats: {
      confirmedLessons: confirmedLessons.size,
      candidateMappedLessons: (packet.candidateLessonMappings || []).length,
      practiceDeserts: (packet.practiceDeserts || []).length,
      totalCoveredLessons: confirmedLessons.size + seenCandidateLessons.size,
      candidateSynonyms: (packet.candidateSearchSynonyms || []).length,
    },
  };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  let rootDir = path.resolve(__dirname, '..');
  let candidatesPath = '';
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--candidates' && args[i + 1]) {
      candidatesPath = path.resolve(args[++i]);
    } else if (!args[i].startsWith('--')) {
      rootDir = path.resolve(args[i]);
    }
  }
  const snapshot = extractRepoSnapshot(rootDir);
  const result = validateCrossSurfaceLinks(snapshot);
  if (!result.ok) {
    console.error('Cross-surface link validation FAILED:', JSON.stringify(result.errors, null, 2));
    process.exit(1);
  }
  console.log('Cross-surface link validation PASSED:', JSON.stringify(result.stats));
  for (const w of result.warnings) {
    console.log(`NOTE [${w.code}]: ${w.detail}`);
  }
  if (candidatesPath) {
    const packet = JSON.parse(fs.readFileSync(candidatesPath, 'utf8'));
    const candRes = validateCandidatePacket(snapshot, packet);
    if (!candRes.ok) {
      console.error('Candidate packet validation FAILED:', JSON.stringify(candRes.errors, null, 2));
      process.exit(1);
    }
    console.log('Candidate mappings & synonyms validation PASSED:', JSON.stringify(candRes.stats));
  }
}

module.exports = { extractRepoSnapshot, validateCrossSurfaceLinks, validateCandidatePacket };
