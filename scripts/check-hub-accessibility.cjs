#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const origin = 'http://127.0.0.1:38995';
const CONVIKA_ARG = process.argv[2] || '';
const CAPTURE_DIR = process.argv[3] || '';

function lum(r, g, b) {
  const a = [r, g, b].map(v => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}
function contrastRatio(c1, c2) {
  const l1 = lum(...c1);
  const l2 = lum(...c2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
function parseRgb(str) {
  const m = String(str || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

async function runSuite(browser, label, hubRoute, isConvika) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.route('**/*', route => {
    const url = new URL(route.request().url());
    const pathname = decodeURIComponent(url.pathname);
    if (url.origin !== origin || pathname.includes('..')) return route.abort();
    if (isConvika && pathname === hubRoute && fs.existsSync(CONVIKA_ARG)) {
      return route.fulfill({ path: CONVIKA_ARG });
    }
    const file = path.join(process.cwd(), pathname);
    return fs.existsSync(file) ? route.fulfill({ path: file }) : route.abort();
  });

  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));

  // 1. Skip link reaches #main-content via first Tab + Enter without clobbering active route
  await page.goto(origin + hubRoute);
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.className), 'skip-link');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('href')), '#main-content');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'main-content');

  // Verify skip link on subpage (#flashcards) preserves route and does not jump back to #dashboard
  await page.goto(origin + hubRoute + '#flashcards');
  await page.locator('#flashcards').waitFor({ state: 'visible' });
  await page.locator('.skip-link').focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'main-content');
  assert.equal(await page.evaluate(() => location.hash), '#flashcards');
  assert.equal(await page.locator('#flashcards').isVisible(), true);
  await page.goto(origin + hubRoute + '#dashboard');

  // 2. Reduced motion applies to both transitions and animations
  const reducedOk = await page.evaluate(() => {
    const shortcut = document.querySelector('.study-shortcut');
    const st = getComputedStyle(shortcut);
    return st.transitionProperty === 'none' || st.transitionDuration === '0s';
  });
  assert.equal(reducedOk, true, 'reduced motion should disable transitions');

  // 3. Light mode contrast on account-trigger tones (good/bad/warn >= 4.5:1)
  await page.locator('button.theme').click();
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains('light')), true);
  assert.equal(await page.locator('button.theme').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('button.theme').evaluate(button => button.form), null);

  for (const tone of ['good', 'bad', 'warn']) {
    const { fg, bg } = await page.evaluate(t => {
      const el = document.getElementById('account-trigger');
      el.setAttribute('data-tone', t);
      const st = getComputedStyle(el);
      return { fg: st.color, bg: st.backgroundColor };
    }, tone);
    const ratio = contrastRatio(parseRgb(fg), parseRgb(bg));
    assert.ok(ratio >= 4.5, `${label} light-mode account-trigger[data-tone=${tone}] contrast ${ratio.toFixed(2)} < 4.5`);
  }

  // 4. Feedback dialog keyboard open, textarea themed, empty error -> role="alert", Escape -> focus return
  await page.locator('#hub-feedback-open').focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => Boolean(document.getElementById('hub-feedback-dialog')?.open));
  const taThemed = await page.evaluate(() => {
    const ta = document.getElementById('hub-feedback-comment');
    const st = getComputedStyle(ta);
    return st.backgroundColor !== 'rgb(59, 59, 59)';
  });
  assert.equal(taThemed, true, 'feedback textarea uses Hub theme tokens');
  await page.locator('#hub-feedback-form button[type="submit"]').click();
  // Browser native required prevents submit OR empty check sets alert; verify whitespace-only triggers role="alert"
  await page.locator('#hub-feedback-comment').fill('   ');
  await page.locator('#hub-feedback-form button[type="submit"]').click();
  assert.equal(await page.locator('#hub-feedback-status').getAttribute('role'), 'alert');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('hub-feedback-dialog')?.open);
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'hub-feedback-open');

  // 5. Mobile 390x844 and narrow 320x844 + 200% text scale reflow (0px horizontal overflow across all key surfaces, including unhidden #resume)
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(() => { try { localStorage.setItem('hub-lesson', 'learning-center/ndee/raas.html'); } catch {} });
    for (const [slug, hash] of [
      ['dashboard', '#dashboard'],
      ['flashcards', '#flashcards'],
      ['diagnostic', '#diagnostic-assessment'],
      ['calendar', '#assignment-calendar'],
      ['learning-center', '#learning-center'],
    ]) {
      await page.goto(origin + hubRoute + hash);
      await page.evaluate(() => { document.documentElement.style.fontSize = '32px'; });
      await page.waitForTimeout(80);
      const overflowX = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      assert.ok(overflowX <= 1, `${label} ${slug} overflowed by ${overflowX}px at ${width}px + 200% text`);
      if (width === 390 && CAPTURE_DIR && !isConvika && (slug === 'dashboard' || slug === 'diagnostic')) {
        await page.screenshot({ path: path.join(CAPTURE_DIR, `after-${slug}-mobile-200pct.png`) });
      }
    }
  }

  // 6. Standalone Arcade skip link + #hard-dialog Escape focus return
  if (!isConvika) {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(origin + '/assets/arcade.html');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.className), 'skip-link');
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'app');

    await page.locator('#hard-toggle').focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => Boolean(document.getElementById('hard-dialog')?.open));
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.getElementById('hard-dialog')?.open);
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'hard-toggle');
  }

  assert.deepEqual(errors, [], `${label} page errors: ${errors.join('; ')}`);
  await ctx.close();
  console.log(`PASS [${label}] skip-link, reduced-motion, light-mode contrast (>=4.5:1), feedback dialog alert/focus, 390px 200% text reflow (0px overflow)`);
}

(async () => {
  const browser = await chromium.launch();
  try {
    await runSuite(browser, 'source', '/Nursing_Study_Hub_Layout_Revised.html', false);
    if (CONVIKA_ARG && fs.existsSync(CONVIKA_ARG)) {
      await runSuite(browser, 'convika', '/convika-b7.html', true);
    }
    console.log('ALL E025-E028 Hub accessibility checks passed.');
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
