#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const DEFAULT_ROOT = process.cwd();
const CONVIKA_MAX_BYTES = 4_000_000;

function walkFiles(dir, extFilter = null) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, extFilter));
    else if (!extFilter || full.endsWith(extFilter)) out.push(full);
  }
  return out.sort();
}

function exactCaseExists(rootDir, absPath) {
  if (!fs.existsSync(absPath)) return { exists: false, caseMatch: false };
  const rel = path.relative(rootDir, absPath);
  if (rel.startsWith('..') || path.isAbsolute(rel)) return { exists: true, caseMatch: true };
  let cur = rootDir;
  for (const part of rel.split(path.sep)) {
    if (!part || part === '.') continue;
    const entries = fs.readdirSync(cur);
    if (!entries.includes(part)) return { exists: true, caseMatch: false };
    cur = path.join(cur, part);
  }
  return { exists: true, caseMatch: true };
}

function classifyHref(rootDir, rawHref, sourceFile) {
  const clean = String(rawHref || '').trim();
  if (
    !clean ||
    clean.startsWith('#') ||
    clean.startsWith('mailto:') ||
    clean.startsWith('javascript:') ||
    clean.startsWith('data:')
  ) {
    return { bucket: 'internal-anchor-or-scheme', raw: clean };
  }
  if (/^https?:\/\//i.test(clean)) {
    return { bucket: 'hosted-external', raw: clean };
  }
  const withoutHashQuery = clean.split('#')[0].split('?')[0];
  let decoded;
  try {
    decoded = decodeURIComponent(withoutHashQuery);
  } catch {
    decoded = withoutHashQuery;
  }
  const resolved = path.resolve(path.dirname(sourceFile), decoded);
  const relFromRoot = path.relative(rootDir, resolved).replace(/\\/g, '/');

  if (
    /(?:^|\/)Desktop\//.test(relFromRoot) ||
    relFromRoot.startsWith('resources/') ||
    path.basename(relFromRoot) === 'D2L-course-content-index.txt'
  ) {
    return { bucket: 'permission-dependent-private', raw: clean, rel: relFromRoot, resolved };
  }
  if (relFromRoot.startsWith('learning-center/') && relFromRoot.endsWith('.html')) {
    return { bucket: 'generated', raw: clean, rel: relFromRoot, resolved };
  }
  return { bucket: 'local-tracked', raw: clean, rel: relFromRoot, resolved };
}

function normalizeHeadingText(raw) {
  return String(raw || '')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[`*_]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMarkdownH2s(mdText) {
  const out = [];
  let inFence = false;
  for (const line of mdText.split(/\r?\n/)) {
    if (/^```/.test(line.trim())) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const m = line.match(/^##\s+(.+?)\s*$/);
    if (m) out.push(normalizeHeadingText(m[1]));
  }
  return out;
}

function extractHtmlH2s(htmlText) {
  const mainMatch = htmlText.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  const scope = mainMatch ? mainMatch[1] : htmlText;
  return [...scope.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => normalizeHeadingText(m[1]));
}

function computeConvikaComponentBreakdown(packaged) {
  const totalBytes = Buffer.byteLength(packaged, 'utf8');
  const arcadeMatch = packaged.match(/<script type="application\/json" id="arcade-document">([\s\S]*?)<\/script>/);
  const flashcardMatch = packaged.match(/<script type="application\/json" id="flashcard-data">([\s\S]*?)<\/script>/);
  const styleMatch = packaged.match(/<style>([\s\S]*?)<\/style>/);
  let embeddedBase64ImageBytes = 0;
  for (const m of packaged.matchAll(/src="(data:image\/[^"]+)"/g)) {
    embeddedBase64ImageBytes += Buffer.byteLength(m[1], 'utf8');
  }
  return {
    totalBytes,
    headroomBytes: CONVIKA_MAX_BYTES - totalBytes,
    arcadeDocumentBytes: arcadeMatch ? Buffer.byteLength(arcadeMatch[1], 'utf8') : 0,
    flashcardDataBytes: flashcardMatch ? Buffer.byteLength(flashcardMatch[1], 'utf8') : 0,
    inlineCssBytes: styleMatch ? Buffer.byteLength(styleMatch[1], 'utf8') : 0,
    embeddedBase64ImageBytes,
  };
}

function auditRepository(options = {}) {
  const rootDir = path.resolve(options.rootDir || DEFAULT_ROOT);
  const syntheticLinksPath =
    options.syntheticLinksPath !== undefined
      ? options.syntheticLinksPath
      : path.resolve(rootDir, '../evidence/E004-synthetic-fixtures/synthetic-drive-links.json');
  const runConvikaBuild = options.runConvikaBuild !== false;

  const counts = {
    'local-tracked': 0,
    generated: 0,
    'hosted-external': 0,
    'permission-dependent-private': 0,
    'internal-anchor-or-scheme': 0,
  };
  const missingLocal = [];
  const caseMismatches = [];
  const privateInputs = new Set();

  const hubPath = path.join(rootDir, 'Nursing_Study_Hub_Layout_Revised.html');
  const arcadePath = path.join(rootDir, 'assets/arcade.html');
  const htmlFiles = [
    hubPath,
    ...(fs.existsSync(arcadePath) ? [arcadePath] : []),
    ...walkFiles(path.join(rootDir, 'learning-center'), '.html'),
  ];

  const attrRe = /\b(?:href|src)="([^"]+)"/g;
  for (const file of htmlFiles) {
    const text = fs.readFileSync(file, 'utf8');
    let m;
    while ((m = attrRe.exec(text)) !== null) {
      const c = classifyHref(rootDir, m[1], file);
      counts[c.bucket]++;
      if (c.bucket === 'permission-dependent-private') {
        privateInputs.add(c.rel);
      } else if (c.bucket === 'local-tracked' || c.bucket === 'generated') {
        const chk = exactCaseExists(rootDir, c.resolved);
        if (!chk.exists) missingLocal.push({ source: path.relative(rootDir, file), target: c.rel });
        else if (!chk.caseMatch) caseMismatches.push({ source: path.relative(rootDir, file), target: c.rel });
      }
    }
  }

  // 2. Classify #calendar-schedule material paths & validate JSON payloads
  const hubHtml = fs.readFileSync(hubPath, 'utf8');
  const calendarPrivatePaths = new Set();
  const calMatch = hubHtml.match(/<script type="application\/json" id="calendar-schedule">([\s\S]*?)<\/script>/);
  if (calMatch) {
    const schedule = JSON.parse(calMatch[1]);
    const records = [...(schedule.assignments || []), ...(schedule.realAssignments || [])];
    for (const rec of records) {
      for (const mat of rec.materials || []) {
        if (mat && typeof mat.path === 'string') {
          calendarPrivatePaths.add(mat.path);
          privateInputs.add(mat.path);
        }
      }
    }
  }

  // 3. Check 1-to-1 bijection between N1 Learning Library/*.md and learning-center/*.html
  const mdFiles = walkFiles(path.join(rootDir, 'N1 Learning Library'), '.md').map((f) =>
    path.relative(path.join(rootDir, 'N1 Learning Library'), f).replace(/\\/g, '/')
  );
  const expectedHtml = new Set(mdFiles.map((m) => (m === 'README.md' ? 'index.html' : m.replace(/\.md$/, '.html'))));
  const actualHtml = new Set(
    walkFiles(path.join(rootDir, 'learning-center'), '.html').map((f) =>
      path.relative(path.join(rootDir, 'learning-center'), f).replace(/\\/g, '/')
    )
  );
  const missingGenerated = [...expectedHtml].filter((x) => !actualHtml.has(x));
  const orphanGenerated = [...actualHtml].filter((x) => !expectedHtml.has(x));

  // 4. Duplicate lesson link / manifest check in #learning-center rows
  const lcMatch = hubHtml.match(/<section[^>]*id="learning-center"[\s\S]*?<\/section>/);
  const duplicateLc = [];
  let lcRowCount = 0;
  if (lcMatch) {
    const lcHrefs = [...lcMatch[0].matchAll(/data-search-terms="[^"]*"\s+href="(learning-center\/[^"]+\.html)"/g)].map(
      (m) => m[1]
    );
    lcRowCount = lcHrefs.length;
    const seenLc = new Set();
    for (const h of lcHrefs) {
      if (seenLc.has(h)) duplicateLc.push(h);
      seenLc.add(h);
    }
  }

  // 5. Deep generated-page staleness check (H1 + H2 section heading parity)
  const staleHtml = [];
  for (const relMd of mdFiles) {
    const relHtml = relMd === 'README.md' ? 'index.html' : relMd.replace(/\.md$/, '.html');
    const htmlFile = path.join(rootDir, 'learning-center', relHtml);
    if (!fs.existsSync(htmlFile)) continue;
    const mdText = fs.readFileSync(path.join(rootDir, 'N1 Learning Library', relMd), 'utf8');
    const htmlText = fs.readFileSync(htmlFile, 'utf8');
    const h1 = (mdText.match(/^#\s+(.+)$/m) || [])[1]?.trim();
    const normH1 = normalizeHeadingText(h1);
    const htmlH1 = normalizeHeadingText((htmlText.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || '');
    if (normH1 && htmlH1 !== normH1) {
      staleHtml.push({ relMd, relHtml, reason: 'H1_MISMATCH', expected: normH1, actual: htmlH1 });
      continue;
    }
    const isUnitLesson = relMd.includes('/');
    const mdH2Raw = extractMarkdownH2s(mdText);
    const hasSourcesMd = isUnitLesson && mdH2Raw.includes('Course sources and references');
    const mdH2 = isUnitLesson ? mdH2Raw.filter((h) => h !== 'Course sources and references') : mdH2Raw;
    const htmlH2 = extractHtmlH2s(htmlText);
    if (JSON.stringify(mdH2) !== JSON.stringify(htmlH2)) {
      staleHtml.push({ relMd, relHtml, reason: 'H2_SECTION_DRIFT', expected: mdH2, actual: htmlH2 });
    } else if (hasSourcesMd && !/<details>\s*<summary>Course sources and references<\/summary>/i.test(htmlText)) {
      staleHtml.push({ relMd, relHtml, reason: 'MISSING_SOURCES_DISCLOSURE' });
    }
  }

  // 6. Resolve synthetic-drive-links.json (auto-synthesizing a disposable fixture from #calendar-schedule when running in a standalone clone/CI)
  const missingSyntheticDriveKeys = [];
  let folderFallbackTargets = 0;
  let effectiveLinksPath = syntheticLinksPath;
  let cleanupLinksDir = null;
  if (effectiveLinksPath && !fs.existsSync(effectiveLinksPath) && options.syntheticLinksPath === undefined) {
    cleanupLinksDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nsh-synth-links-'));
    effectiveLinksPath = path.join(cleanupLinksDir, 'synthetic-drive-links.json');
    const autoLinks = { '.': 'https://drive.google.com/drive/folders/synthetic-n1-hub-root' };
    for (const calPath of [...calendarPrivatePaths].sort()) {
      autoLinks[calPath] = 'https://drive.google.com/file/d/synthetic-calendar-material/view';
    }
    fs.writeFileSync(effectiveLinksPath, JSON.stringify(autoLinks, null, 2) + '\n', 'utf8');
  }
  try {
    if (effectiveLinksPath && fs.existsSync(effectiveLinksPath)) {
      const linksMap = JSON.parse(fs.readFileSync(effectiveLinksPath, 'utf8'));
      if (!linksMap['.']) missingSyntheticDriveKeys.push('.');
      for (const calPath of [...calendarPrivatePaths].sort()) {
        if (!linksMap[calPath]) missingSyntheticDriveKeys.push(calPath);
      }
      for (const p of privateInputs) {
        if ((p.startsWith('resources/') || p === 'D2L-course-content-index.txt') && !linksMap[p]) {
          folderFallbackTargets++;
        }
      }
    }

    // 7. Synthetic Convika deterministic build + size budget breakdown + embedded routing check
    let convikaSummary = null;
    if (runConvikaBuild && effectiveLinksPath && fs.existsSync(effectiveLinksPath)) {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nsh-c13-'));
      try {
        const outA = path.join(tmpDir, 'convika-a.html');
        const outB = path.join(tmpDir, 'convika-b.html');
        const buildPy = path.join(rootDir, 'convika/build.py');
        const argsBase = [buildPy, '--links', effectiveLinksPath, '--allow-folder-fallback'];
        const stdoutA = execFileSync('python3', [...argsBase, '--output', outA], {
          cwd: rootDir,
          encoding: 'utf8',
        }).trim();
        execFileSync('python3', [...argsBase, '--output', outB], { cwd: rootDir, encoding: 'utf8' });
        const bufA = fs.readFileSync(outA);
        const bufB = fs.readFileSync(outB);
        const shaA = crypto.createHash('sha256').update(bufA).digest('hex');
        const shaB = crypto.createHash('sha256').update(bufB).digest('hex');
        assert.equal(shaA, shaB, 'Synthetic Convika build is non-deterministic!');
        assert.ok(bufA.length < CONVIKA_MAX_BYTES, `Convika size ${bufA.length} >= ${CONVIKA_MAX_BYTES}`);
        const packaged = bufA.toString('utf8');
        const embeddedSections = (packaged.match(/id="learn-[a-z0-9-]+"/g) || []).length;
        const strayLocalLessons = (packaged.match(/href="learning-center\/[^"]+\.html"/g) || []).length;
        assert.ok(embeddedSections >= 74, `Expected >=74 embedded #learn-* sections, got ${embeddedSections}`);
        assert.equal(strayLocalLessons, 0, `Found ${strayLocalLessons} unrewritten local lesson hrefs in packaged Convika`);
        const breakdown = computeConvikaComponentBreakdown(packaged);
        convikaSummary = {
          bytes: bufA.length,
          headroomBytes: CONVIKA_MAX_BYTES - bufA.length,
          sha256: shaA,
          deterministic: shaA === shaB,
          embeddedSections,
          strayLocalLessons,
          breakdown,
          buildLine: stdoutA,
        };
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    }

    return {
      ok:
        missingLocal.length === 0 &&
        caseMismatches.length === 0 &&
        missingGenerated.length === 0 &&
        orphanGenerated.length === 0 &&
        duplicateLc.length === 0 &&
        staleHtml.length === 0 &&
        missingSyntheticDriveKeys.length === 0,
      linkClassification: counts,
      calendarMaterialTargets: calendarPrivatePaths.size,
      uniquePermissionDependentTargets: privateInputs.size,
      mdCount: mdFiles.length,
      htmlCount: actualHtml.size,
      lcRowCount,
      missingLocal,
      caseMismatches,
      missingGenerated,
      orphanGenerated,
      duplicateLc,
      staleHtml,
      missingSyntheticDriveKeys,
      folderFallbackTargets,
      convika: convikaSummary,
    };
  } finally {
    if (cleanupLinksDir) fs.rmSync(cleanupLinksDir, { recursive: true, force: true });
  }
}

function runCli() {
  const summary = auditRepository();
  assert.equal(summary.lcRowCount, 70, `Expected 70 lesson rows in #learning-center, got ${summary.lcRowCount}`);
  assert.deepEqual(summary.missingLocal, [], `Missing local/generated targets: ${JSON.stringify(summary.missingLocal)}`);
  assert.deepEqual(summary.caseMismatches, [], `Case mismatches detected: ${JSON.stringify(summary.caseMismatches)}`);
  assert.deepEqual(summary.missingGenerated, [], `Missing generated HTML pages: ${summary.missingGenerated.join(', ')}`);
  assert.deepEqual(summary.orphanGenerated, [], `Orphan generated HTML pages: ${summary.orphanGenerated.join(', ')}`);
  assert.deepEqual(summary.duplicateLc, [], `Duplicate Learning Center links: ${summary.duplicateLc.join(', ')}`);
  assert.deepEqual(summary.staleHtml, [], `Stale generated HTML pages: ${JSON.stringify(summary.staleHtml)}`);
  assert.deepEqual(
    summary.missingSyntheticDriveKeys,
    [],
    `Missing synthetic-drive-links.json keys: ${summary.missingSyntheticDriveKeys.join(', ')}`
  );
  console.log(JSON.stringify(summary, null, 2));
  console.log('ALL E041-E044 / C013 resource & build reliability checks passed.');
}

if (require.main === module) {
  runCli();
}

module.exports = { auditRepository, exactCaseExists, classifyHref, computeConvikaComponentBreakdown };
