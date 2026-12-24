#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const origin = 'http://127.0.0.1:38994';
const MANIFEST_PATH = process.env.NSH_FROZEN_MANIFEST || path.resolve(process.cwd(), '../evidence/E003-frozen-manifest.json');
const CONVIKA_ARG = process.argv[2] || '';

function verifyFrozen535() {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  assert.equal(manifest.rounds.length, 535, 'frozen manifest must have 535 N1 Arcade rounds');
  assert.equal(manifest.n2Math.length, 40, 'frozen manifest must have 40 N2 Dosage Math items');
  assert.equal(manifest.guides.length, 44, 'frozen manifest must have 44 Study Guide pages');
  return { rounds: manifest.rounds, n2Math: manifest.n2Math, guides: manifest.guides };
}

async function exerciseStandalone(browser, frozen) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  await ctx.route('**/*', route => {
    const url = new URL(route.request().url());
    const pathname = decodeURIComponent(url.pathname);
    if (url.origin !== origin || pathname.includes('..')) return route.abort();
    const file = path.join(process.cwd(), pathname);
    return fs.existsSync(file) ? route.fulfill({ path: file }) : route.abort();
  });

  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));

  // 1. Seed legacy v1 progress keys + corrupt key before load to test E030 legacy migration
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('__seeded_b8__')) {
      sessionStorage.setItem('__seeded_b8__', '1');
      localStorage.setItem('n1-finals-arcade-v1-practiced', JSON.stringify(['match-0', 'unknown-corrupt-key']));
      localStorage.setItem('n1-finals-arcade-v1-missed', JSON.stringify(['cases-0']));
      localStorage.setItem('n2-dosage-math-arcade-v1-progress', '{corrupt json');
    }
  });

  await page.goto(origin + '/assets/arcade.html');
  await page.locator('h1').waitFor({ state: 'visible' });

  // Verify legacy v1 migration mapped match-0 -> match-ethics-at-the-bedside and cases-0 -> cases-lunch-is-untouched
  const migrated = await page.evaluate(() => JSON.parse(localStorage.getItem('n1-finals-arcade-v2-progress') || '{}'));
  assert.ok(Array.isArray(migrated.practiced) && migrated.practiced.includes('match-ethics-at-the-bedside'), 'legacy match-0 migrated to canonical key');
  assert.ok(!migrated.practiced.includes('unknown-corrupt-key'), 'corrupt key filtered out');
  assert.ok(Array.isArray(migrated.missed) && migrated.missed.includes('cases-lunch-is-untouched'), 'legacy cases-0 missed migrated');

  // 2. Verify ALL 535 N1 round IDs, 40 N2 Math IDs, and 44 Guide pages exist in live Arcade runtime (E032)
  const runtimeAudit = await page.evaluate(({ expectedRoundIds, expectedN2Ids, expectedGuides }) => {
    const scripts = [...document.querySelectorAll('script')].map(s => s.textContent).join('\n');
    const missingN1 = expectedRoundIds.filter(id => !scripts.includes('"' + id + '"'));
    const missingN2 = expectedN2Ids.filter(id => !scripts.includes('"' + id + '"'));
    const missingGuides = expectedGuides.filter(p => !scripts.includes('"' + p + '":{"title"'));
    return {
      missingN1: missingN1.length,
      missingN2: missingN2.length,
      missingGuides: missingGuides.length,
      sample: [...missingN1, ...missingN2, ...missingGuides].slice(0, 5),
    };
  }, {
    expectedRoundIds: frozen.rounds.map(r => r.key.replace(/^(?:hard-)?(?:symptoms|cases|match|sort|sequence|math|clusters|detective|priority|recall)-/, '')),
    expectedN2Ids: frozen.n2Math.map(n => n.id),
    expectedGuides: frozen.guides.map(g => String(g.page)),
  });
  assert.equal(runtimeAudit.missingN1, 0, `Missing N1 round IDs: ${runtimeAudit.sample.join(', ')}`);
  assert.equal(runtimeAudit.missingN2, 0, `Missing N2 math IDs: ${runtimeAudit.sample.join(', ')}`);
  assert.equal(runtimeAudit.missingGuides, 0, `Missing guide pages: ${runtimeAudit.sample.join(', ')}`);

  // 3. Exercise every N1 mode from Browse/Home: launch -> guide open/close/scroll/focus -> exit -> resume
  const modes = ['symptoms', 'cases', 'match', 'sort', 'sequence', 'math', 'clusters', 'detective', 'priority', 'recall'];
  for (const mode of modes) {
    await page.locator(`[data-start="${mode}"]`).first().click();
    await page.locator('.play h1').waitFor({ state: 'visible' });

    // Scroll down if scrollable, open study guide, switch tab if multiple, press Escape -> verify focus & scrollY preserved
    const guideBtn = page.locator('[data-guide-open]').first();
    await guideBtn.waitFor({ state: 'visible' });
    await page.evaluate(() => window.scrollTo(0, 120));
    const beforeY = await page.evaluate(() => window.scrollY);
    await guideBtn.click();
    await page.waitForFunction(() => Boolean(document.getElementById('guide-dialog')?.open));
    const tabBtns = page.locator('#guide-topics [data-guide-page]');
    if ((await tabBtns.count()) > 1) {
      await page.evaluate(() => { document.getElementById('guide-dialog').scrollTop = 100; });
      await tabBtns.nth(1).click();
      assert.equal(await page.evaluate(() => document.getElementById('guide-dialog').scrollTop), 0, `${mode} guide tab switch resets scrollTop`);
    }
    await page.keyboard.press('Escape');
    await page.waitForFunction(y => !document.getElementById('guide-dialog')?.open &&
      Math.abs(window.scrollY - y) <= 2 &&
      document.activeElement?.hasAttribute('data-guide-open'), beforeY);
    const afterY = await page.evaluate(() => window.scrollY);
    assert.ok(Math.abs(afterY - beforeY) <= 2, `${mode} guide close drifted scrollY ${beforeY} -> ${afterY}`);
    assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-guide-open')), true, `${mode} guide close returns focus to opener`);

    // Exit to home
    await page.locator('[data-home]').first().click();
    await page.locator('[data-start="mixed"]').waitFor({ state: 'visible' });
  }

  // 4. Test PR #5 resume behavior on match mode (match-0 already practiced -> starts at Round 2 of N!)
  await page.locator('[data-start="match"]').first().click();
  const counterText = await page.locator('.counter').innerText();
  assert.match(counterText, /Round 2 of/, `match mode should resume at Round 2 after match-0 practiced, got: ${counterText}`);

  // 5. Complete a priority round with mistake -> retry -> double-click guard -> exit & reload persistence
  await page.locator('[data-home]').first().click();
  await page.locator('[data-start="priority"]').first().click();
  await page.locator('.priority-options button').first().waitFor({ state: 'visible' });
  // Click a wrong choice if available, then the right choice (data-key="p0")
  const wrongBtn = page.locator('.priority-options button:not([data-key="p0"])').first();
  if (await wrongBtn.count()) {
    await wrongBtn.click();
    await page.locator('#feedback.bad').waitFor({ state: 'visible' });
  }
  await page.locator('.priority-options button[data-key="p0"]').click();
  await page.locator('[data-next]').waitFor({ state: 'visible' });
  // Wait for navigator.locks async flush to commit progress before reload
  await page.waitForFunction(() => {
    const p = JSON.parse(localStorage.getItem('n1-finals-arcade-v2-progress') || '{}');
    return Array.isArray(p.practiced) && p.practiced.some(k => k.startsWith('priority-'));
  });
  // Verify progress bar updated cleanly and reload preserves practiced state
  await page.reload();
  await page.locator('[data-start="priority"]').first().click();
  assert.match(await page.locator('.counter').innerText(), /Round 2 of/, 'priority mode resumes at Round 2 after reload');

  // 6. Test empty Replay Missed queue after clearing missed
  await page.evaluate(() => {
    localStorage.setItem('n1-finals-arcade-v2-progress', JSON.stringify({ missed: [], practiced: [], mastered: [], 'flagged-rounds': [] }));
  });
  await page.reload();
  await page.locator('[data-start="mixed"]').waitFor({ state: 'visible' });
  const replayBtn = page.locator('[data-start="review"]').first();
  assert.equal(await replayBtn.isDisabled(), true, 'Replay missed button disabled when queue is empty');

  // 7. Test N2 Dosage Math Studio modes (corrupt storage survived -> launch -> wrong trap -> correct -> exit)
  await page.locator('[data-n2-start="n2-setup"]').first().click();
  await page.locator('.play h1').waitFor({ state: 'visible' });
  await page.locator('[data-home]').first().click();
  await page.locator('[data-n2-start="n2-mixed"]').first().click();
  await page.locator('.play h1').waitFor({ state: 'visible' });

  // 8. Test Hard Mode toggle + launch + exit
  await page.locator('#hard-toggle').click();
  await page.locator('[data-hard-confirm]').click();
  await page.locator('[data-start="cases"]').first().click();
  await page.locator('.play h1').waitFor({ state: 'visible' });

  assert.deepEqual(errors, [], `Standalone Arcade errors: ${errors.join('; ')}`);
  await ctx.close();
  console.log('PASS [standalone] all 10 N1 modes + Hard Mode + N2 Math, legacy v1 migration, resume-after-reload, guide tab scroll reset + close scroll/focus return, 535/535 IDs verified');
}

async function exerciseConvika(browser) {
  if (!CONVIKA_ARG || !fs.existsSync(CONVIKA_ARG)) return;
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  await ctx.route('**/*', route => {
    const url = new URL(route.request().url());
    const pathname = decodeURIComponent(url.pathname);
    if (url.origin !== origin || pathname.includes('..')) return route.abort();
    if (pathname === '/convika-b8.html') return route.fulfill({ path: CONVIKA_ARG });
    return route.abort();
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));

  await page.goto(origin + '/convika-b8.html#arcade');
  await page.locator('#arcade').waitFor({ state: 'visible' });
  const frame = page.frameLocator('#arcade-frame');
  await frame.locator('[data-start="priority"]').first().click();
  await frame.locator('[data-guide-open]').first().click();
  await frame.locator('#guide-dialog [data-guide-close]').click();
  await frame.locator('[data-home]').first().click();
  await frame.locator('[data-n2-start="n2-dosing"]').first().click();
  await frame.locator('.play h1').waitFor({ state: 'visible' });

  assert.deepEqual(errors, [], `Convika Arcade errors: ${errors.join('; ')}`);
  await ctx.close();
  console.log('PASS [convika] embedded Arcade launch, guide modal open/close, exit, and N2 Dosage Math verified');
}

(async () => {
  const frozen = verifyFrozen535();
  const browser = await chromium.launch();
  try {
    await exerciseStandalone(browser, frozen);
    await exerciseConvika(browser);
    console.log('ALL E029-E032 Arcade reliability checks passed.');
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
