#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const origin = 'http://127.0.0.1:38992';
const CONVIKA_ARG = process.argv[2] || '';

async function exerciseSurface(browser, label, routePath, isConvika) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route('**/*', route => {
    const url = new URL(route.request().url());
    const pathname = decodeURIComponent(url.pathname);
    if (url.origin !== origin || pathname.includes('..')) return route.abort();
    if (isConvika && pathname === routePath && fs.existsSync(CONVIKA_ARG)) {
      return route.fulfill({ path: CONVIKA_ARG });
    }
    const file = path.join(process.cwd(), pathname);
    return fs.existsSync(file) ? route.fulfill({ path: file }) : route.abort();
  });

  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));

  // 1. E038: Seed corrupt/stale draft + test invalid result link before starting clean attempt
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('__seeded_b10__')) {
      sessionStorage.setItem('__seeded_b10__', '1');
      localStorage.setItem('nsh-diagnostic-v1:draft', '{corrupt json');
    }
  });

  await page.goto(origin + routePath + '#diagnostic-assessment?result=nonexistent-attempt-xyz');
  await page.locator('#diagnostic-assessment').waitFor({ state: 'visible' });
  await page.locator('.diag-alert').first().waitFor({ state: 'visible' });
  assert.match(await page.locator('#diagnostic-app').innerText(), /not found|start a new|saved/i);

  // 2. E037: Start new attempt -> keyboard select -> clear choice (focus preserved!) -> re-select -> flag -> next -> backtrack -> pause -> reload -> resume
  await page.locator('[data-diag-action="start-new"]').click();
  await page.locator('#diag-q-heading').waitFor({ state: 'visible' });

  // E040: Answer leakage check on active Question view!
  const qLeak = await page.evaluate(() => {
    const app = document.getElementById('diagnostic-app');
    const html = app.innerHTML;
    const bank = window.NSHDiagnosticBank;
    const stem = app.querySelector('.diag-stem')?.innerText?.trim() || '';
    const item = bank.items.find(it => stem.includes(it.stem.slice(0, 40)));
    if (!item) return { foundItem: false };
    const correctChoice = item.choices.find(c => c.id === item.correctChoiceId);
    const leakedRationale = Boolean(correctChoice?.rationale && html.includes(correctChoice.rationale.slice(0, 35)));
    const leakedTag = /is-correct-choice|diag-tag-correct|data-correct/i.test(html);
    return { foundItem: true, leakedRationale, leakedTag };
  });
  assert.equal(qLeak.foundItem, true, 'matched active diagnostic item in bank');
  assert.equal(qLeak.leakedRationale, false, `${label} leaked rationale during active attempt!`);
  assert.equal(qLeak.leakedTag, false, `${label} leaked correctness attribute during active attempt!`);

  // Keyboard answer selection + Clear choice focus preservation
  const firstRadio = page.locator('input[type="radio"][name="diag-answer"]').first();
  await firstRadio.focus();
  await page.keyboard.press('Space');
  assert.equal(await firstRadio.isChecked(), true);
  await page.locator('[data-diag-action="clear-choice"]').click();
  assert.equal(await firstRadio.isChecked(), false);
  assert.equal(await page.evaluate(() => document.activeElement?.name), 'diag-answer', 'clear-choice preserves keyboard focus on radio group');

  // Select choice 1, flag item 1, advance to item 2, select choice 2, backtrack to item 1 -> confirm answer & flag intact
  await page.locator('input[type="radio"][name="diag-answer"]').first().check();
  await page.locator('[data-diag-action="toggle-flag"]').click();
  assert.equal(await page.locator('[data-diag-action="toggle-flag"]').getAttribute('aria-pressed'), 'true');
  await page.locator('[data-diag-action="next-question"]').click();
  await page.locator('input[type="radio"][name="diag-answer"]').nth(1).check();
  await page.locator('[data-diag-action="prev-question"]').click();
  assert.equal(await page.locator('input[type="radio"][name="diag-answer"]').first().isChecked(), true);
  assert.equal(await page.locator('[data-diag-action="toggle-flag"]').getAttribute('aria-pressed'), 'true');

  // E040: Narrow-screen 320px check during active question
  await page.setViewportSize({ width: 320, height: 844 });
  const qOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(qOverflow <= 1, `${label} question view overflowed by ${qOverflow}px at 320px`);

  // Pause -> Reload -> Resume -> verify answers & flags survived reload
  await page.locator('[data-diag-action="exit-to-start"]').click();
  await page.locator('[data-diag-action="resume"]').waitFor({ state: 'visible' });
  await page.reload();
  await page.locator('#diagnostic-assessment').waitFor({ state: 'visible' });
  await page.locator('[data-diag-action="resume"]').click();
  assert.equal(await page.locator('input[type="radio"][name="diag-answer"]').first().isChecked(), true);
  assert.equal(await page.locator('[data-diag-action="toggle-flag"]').getAttribute('aria-pressed'), 'true');

  // 3. E038: Open pre-submit review (answer leakage check!) -> partial submit confirm -> double-click guard -> exactly 1 attempt saved!
  await page.locator('[data-diag-action="open-review"]').click();
  await page.locator('#diag-review-heading').waitFor({ state: 'visible' });
  const reviewLeak = await page.evaluate(() => /is-correct-choice|diag-tag-correct|diag-rationale/i.test(document.getElementById('diagnostic-app').innerHTML));
  assert.equal(reviewLeak, false, `${label} leaked answers on pre-submit review screen!`);

  await page.locator('[data-diag-action="submit-attempt"]').click();
  await page.locator('[data-diag-action="confirm-submit"]').waitFor({ state: 'visible' });
  await page.locator('[data-diag-action="confirm-submit"]').dblclick();
  await page.locator('#diag-results-heading').waitFor({ state: 'visible' });

  // Verify exactly 1 saved attempt (no duplicate from dblclick) & 320px results reflow
  const attemptCount = await page.evaluate(() => {
    const mgr = window.NSHDiagnosticEngine.createStorageManager(localStorage);
    return mgr.loadAttempts().length;
  });
  assert.equal(attemptCount, 1, `${label} expected exactly 1 attempt after dblclick submit, got ${attemptCount}`);
  const resOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(resOverflow <= 1, `${label} results view overflowed by ${resOverflow}px at 320px`);

  // Verify result-link routing to Learning Center lesson & Arcade round exists and is well-formed
  const targetLinks = await page.evaluate(() => [...document.querySelectorAll('.diag-target-link')].map(a => a.getAttribute('href')));
  assert.ok(targetLinks.length >= 2, `${label} results should include lesson + Arcade target links`);
  assert.ok(targetLinks.some(h => h && (h.includes('learning-center/') || h.includes('#learn-'))), `${label} has lesson target link`);
  assert.ok(targetLinks.some(h => h && (h.includes('arcade.html') || h.includes('#arcade'))), `${label} has Arcade target link`);

  assert.deepEqual(errors, [], `${label} page errors: ${errors.join('; ')}`);
  await ctx.close();
  console.log(`PASS [${label}] corrupt draft recovery, invalid result notice, keyboard/clear-choice focus, backtrack/reload resume, 0 answer leakage, double-submit guard (1 attempt), 320px reflow (0px overflow)`);
}

(async () => {
  const browser = await chromium.launch();
  try {
    await exerciseSurface(browser, 'source', '/Nursing_Study_Hub_Layout_Revised.html', false);
    if (CONVIKA_ARG && fs.existsSync(CONVIKA_ARG)) {
      await exerciseSurface(browser, 'convika', '/convika-b10.html', true);
    }
    console.log('ALL E037-E040 Diagnostic & feedback checks passed.');
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
