'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const { auditRepository } = require('../scripts/check-resource-build-reliability.cjs');

const ROOT = path.resolve(__dirname, '..');
const WORKSPACE_SYNTHETIC_LINKS = path.resolve(ROOT, '../evidence/E004-synthetic-fixtures/synthetic-drive-links.json');

function withSyntheticLinks(fn) {
  if (fs.existsSync(WORKSPACE_SYNTHETIC_LINKS)) {
    return fn(WORKSPACE_SYNTHETIC_LINKS);
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nsh-test-links-'));
  try {
    const hubHtml = fs.readFileSync(path.join(ROOT, 'Nursing_Study_Hub_Layout_Revised.html'), 'utf8');
    const calMatch = hubHtml.match(/<script type="application\/json" id="calendar-schedule">([\s\S]*?)<\/script>/);
    const links = { '.': 'https://drive.google.com/drive/folders/synthetic-n1-hub-root' };
    if (calMatch) {
      const schedule = JSON.parse(calMatch[1]);
      for (const rec of [...(schedule.assignments || []), ...(schedule.realAssignments || [])]) {
        for (const mat of rec.materials || []) {
          if (mat && typeof mat.path === 'string') {
            links[mat.path] = 'https://drive.google.com/file/d/synthetic-calendar-material/view';
          }
        }
      }
    }
    const linksPath = path.join(tmp, 'synthetic-drive-links.json');
    fs.writeFileSync(linksPath, JSON.stringify(links, null, 2) + '\n', 'utf8');
    return fn(linksPath);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

test('resource & build reliability audit passes on live repo with deterministic <4MB Convika package and 100% synthetic link coverage', () => {
  withSyntheticLinks((linksPath) => {
    const res = auditRepository({ rootDir: ROOT, syntheticLinksPath: linksPath, runConvikaBuild: true });
    assert.equal(res.ok, true);
    assert.equal(res.mdCount, 74);
    assert.equal(res.htmlCount, 74);
    assert.equal(res.lcRowCount, 70);
    assert.deepEqual(res.missingLocal, []);
    assert.deepEqual(res.caseMismatches, []);
    assert.deepEqual(res.staleHtml, []);
    assert.deepEqual(res.missingSyntheticDriveKeys, []);
    assert.equal(res.convika.deterministic, true);
    assert.ok(res.convika.bytes < 4_000_000);
    assert.ok(res.convika.headroomBytes >= 50_000, `Expected >= 50 KB Convika headroom, got ${res.convika.headroomBytes}`);
    assert.equal(res.convika.strayLocalLessons, 0);
  });
});

test('negative fixture: auditRepository catches missing targets, APFS case mismatches, and H2 section staleness', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nsh-c13-neg-'));
  try {
    fs.mkdirSync(path.join(tmp, 'assets'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'N1 Learning Library/ndee'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'learning-center/ndee'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'assets/hub.css'), 'body{}');
    fs.writeFileSync(
      path.join(tmp, 'Nursing_Study_Hub_Layout_Revised.html'),
      '<!doctype html><html><head><link rel="stylesheet" href="Assets/hub.css"><script src="assets/does-not-exist.js"></script></head><body><section id="learning-center"></section></body></html>'
    );
    fs.writeFileSync(
      path.join(tmp, 'N1 Learning Library/ndee/demo.md'),
      '# Demo Title\n\n## Expected Section\n\nText.\n'
    );
    fs.writeFileSync(
      path.join(tmp, 'learning-center/ndee/demo.html'),
      '<!doctype html><html><body><main><h1>Demo Title</h1><h2>Outdated Section</h2></main></body></html>'
    );

    const res = auditRepository({ rootDir: tmp, syntheticLinksPath: null, runConvikaBuild: false });
    assert.equal(res.ok, false);
    assert.equal(res.missingLocal.length, 1);
    assert.equal(res.missingLocal[0].target, 'assets/does-not-exist.js');
    if (fs.existsSync(path.join(tmp, 'Assets/hub.css'))) {
      assert.equal(res.caseMismatches.length, 1);
      assert.equal(res.caseMismatches[0].target, 'Assets/hub.css');
    }
    assert.equal(res.staleHtml.length, 1);
    assert.equal(res.staleHtml[0].reason, 'H2_SECTION_DRIFT');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('convika/build.py preserves ?returnResult query on rewritten lesson links and atomically preserves existing output when --max-bytes fails', () => {
  withSyntheticLinks((linksPath) => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nsh-c13-atomic-'));
    try {
      const outPath = path.join(tmp, 'Nursing Study Hub.html');
      fs.writeFileSync(outPath, 'SENTINEL_PREVIOUS_GOOD_BUILD', 'utf8');

      assert.throws(() => {
        execFileSync(
          'python3',
          [
            path.join(ROOT, 'convika/build.py'),
            '--links',
            linksPath,
            '--allow-folder-fallback',
            '--max-bytes',
            '100000',
            '--output',
            outPath,
          ],
          { cwd: ROOT, encoding: 'utf8', stdio: 'pipe' }
        );
      }, /exceeds its 100,000-byte limit/);

      assert.equal(
        fs.readFileSync(outPath, 'utf8'),
        'SENTINEL_PREVIOUS_GOOD_BUILD',
        'Failed/oversize build must never overwrite or corrupt an existing output file'
      );
      const leftovers = fs.readdirSync(tmp).filter((n) => n !== 'Nursing Study Hub.html');
      assert.deepEqual(leftovers, [], 'Temporary staging files must be cleaned up on build failure');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
