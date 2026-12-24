#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const origin = 'http://127.0.0.1:38993';
const CONVIKA_ARG = process.argv[2] || '';

async function runFlow(browser, label, routePath, isConvika) {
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

  // 1. Seed legacy hub-saved key + unknown stale key before load (E034)
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('__seeded_b9__')) {
      sessionStorage.setItem('__seeded_b9__', '1');
      localStorage.setItem('hub-saved', JSON.stringify(['legacy-nonexistent-deck|old-q|old-a']));
    }
  });

  await page.goto(origin + routePath + '#flashcards');
  await page.locator('#flashcards').waitFor({ state: 'visible' });

  // Stale unknown key does not inflate Saved count or crash UI
  assert.equal(await page.locator('#review-only').innerText(), 'Saved (0)');
  assert.equal(await page.locator('#saved-cards-nav').isHidden(), true);

  // 2. Save 2 cards across 2 distinct decks -> verify Saved Cards Navigator groups by existing deck labels (E033, E035)
  await page.locator('#flashcard-deck').selectOption('Maternity');
  const matQ = await page.locator('#flashcard-question').innerText();
  await page.locator('#save-card').click();
  assert.equal(await page.locator('#save-card').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#review-only').innerText(), 'Saved (1)');

  await page.locator('#flashcard-deck').selectOption('NDEE Diabetes and Nutrition');
  const ndeeQ = await page.locator('#flashcard-question').innerText();
  await page.locator('#save-card').click();
  assert.equal(await page.locator('#review-only').innerText(), 'Saved (2)');

  // 3. Reload -> verify both saved cards persist and Saved Cards Navigator shows both existing deck labels
  await page.reload();
  await page.locator('#flashcards').waitFor({ state: 'visible' });
  assert.equal(await page.locator('#review-only').innerText(), 'Saved (2)');
  assert.equal(await page.locator('#saved-cards-nav').isVisible(), true);
  await page.locator('#saved-cards-summary').click();
  const summaryText = await page.locator('#saved-cards-summary').innerText();
  assert.match(summaryText, /2 across 2 decks/);

  const deckBadges = await page.locator('.saved-deck-badge').allInnerTexts();
  assert.ok(deckBadges.includes('Maternity'), 'Maternity deck label displayed');
  assert.ok(deckBadges.includes('NDEE Diabetes and Nutrition'), 'NDEE deck label displayed');

  // 4. Filter to Maternity only, then click NDEE saved card in navigator -> clears conflicting filter, jumps & focuses question!
  await page.locator('#flashcard-deck').selectOption('Maternity');
  const ndeeBtn = page.locator('.saved-jump-btn', { hasText: ndeeQ.slice(0, 24) }).first();
  await ndeeBtn.click();
  assert.equal(await page.locator('#flashcard-question').innerText(), ndeeQ);
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'flashcard-question');

  // 5. Reveal answer & check narrow-screen (320px) reflow on longest card (E034)
  await page.setViewportSize({ width: 320, height: 844 });
  await page.locator('#reset-cards').click();
  await page.locator('#card-search').fill('hypotension');
  await page.locator('#flashcard-reveal').click();
  assert.equal(await page.locator('#flashcard-answer').isVisible(), true);
  const overflowX = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(overflowX <= 1, `${label} flashcards overflowed by ${overflowX}px at 320px`);

  // 6. Unsave both cards in Saved-only mode -> clean empty state & navigator hides
  await page.locator('#reset-cards').click();
  await page.locator('#review-only').click();
  assert.equal(await page.locator('#review-only').getAttribute('aria-pressed'), 'true');
  await page.locator('#save-card').click();
  await page.locator('#save-card').click();
  assert.equal(await page.locator('#review-only').innerText(), 'Saved (0)');
  assert.equal(await page.locator('#saved-cards-nav').isHidden(), true);
  assert.match(await page.locator('#flashcard-count').innerText(), /No cards match/);

  // Reload confirms unsave persisted
  await page.reload();
  await page.locator('#flashcards').waitFor({ state: 'visible' });
  assert.equal(await page.locator('#review-only').innerText(), 'Saved (0)');

  assert.deepEqual(errors, [], `${label} page errors: ${errors.join('; ')}`);
  await ctx.close();
  console.log(`PASS [${label}] save/unsave/filter/reload, stale legacy keys, saved-card deck navigator jump+focus, 320px narrow reflow (0px overflow)`);
}

(async () => {
  const browser = await chromium.launch();
  try {
    await runFlow(browser, 'source', '/Nursing_Study_Hub_Layout_Revised.html', false);
    if (CONVIKA_ARG && fs.existsSync(CONVIKA_ARG)) {
      await runFlow(browser, 'convika', '/convika-b9.html', true);
    }
    console.log('ALL E033-E035 Flashcards & saved study checks passed.');
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
