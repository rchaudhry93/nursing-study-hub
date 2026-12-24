#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const origin = 'http://127.0.0.1:38996';
const SOURCE_PATH = '/Nursing_Study_Hub_Layout_Revised.html';
const CONVIKA_ARG = process.argv[2] || '/tmp/nsh-b3-convika.html';
const CONVIKA_ROUTE = '/convika-b3.html';

async function createContext(browser, viewport, opts = {}) {
  const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    const pathname = decodeURIComponent(url.pathname);
    if (url.origin !== origin || pathname.includes('..')) return route.abort();
    if (pathname === CONVIKA_ROUTE && fs.existsSync(CONVIKA_ARG)) {
      return route.fulfill({ path: CONVIKA_ARG });
    }
    const allowed = pathname === SOURCE_PATH
      || /^\/(assets|learning-center|N1 Learning Library)\/[\w ./-]+\.(html|png|svg|css|js)$/.test(pathname);
    if (!allowed) return route.abort();
    const file = path.join(process.cwd(), pathname);
    return fs.existsSync(file) ? route.fulfill({ path: file }) : route.abort();
  });
  if (opts.blockSessionStorage) {
    await context.addInitScript(() => {
      Object.defineProperty(window, 'sessionStorage', {
        get() { throw new DOMException('Blocked sessionStorage', 'SecurityError'); },
      });
    });
  }
  context.setDefaultTimeout(10000);
  return context;
}

async function scrollLesson(page, targetY) {
  await page.evaluate(y => window.scrollTo(0, y), targetY);
  await page.waitForTimeout(40);
  return page.evaluate(() => Math.round(window.scrollY));
}

async function waitForScrollNear(page, expectedY, tolerance = 80) {
  await page.waitForFunction(
    ([y, tol]) => Math.abs(window.scrollY - y) <= tol,
    [expectedY, tolerance]
  );
}

(async () => {
  const browser = await chromium.launch();
  try {
    // 1. Convika full lesson-to-practice & 4 return scenarios (desktop 1280x800)
    const ctx = await createContext(browser, { width: 1280, height: 800 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));

    const mappedHash = '#learn-maternal-newborn-reproduction--dating-and-gtpal';
    await page.goto(origin + CONVIKA_ROUTE + mappedHash);
    await page.locator(mappedHash).waitFor({ state: 'visible' });

    // Verify both confirmed rounds + unit flashcards render (one-to-many confirmed mapping)
    const chips = await page.locator(`${mappedHash} .lesson-practice-bar .practice-chip`).allInnerTexts();
    assert.ok(chips.some(t => t.includes('Convert a pregnancy duration')), 'missing confirmed round 1');
    assert.ok(chips.some(t => t.includes('Count living children')), 'missing confirmed round 2');
    assert.ok(chips.some(t => t.includes('Unit Flashcards (Maternity and Newborn)')), 'missing unit flashcards chip');
    assert.ok(!chips.some(t => t.includes('Synthetic Example')), 'synthetic demo must not show by default');

    // Unmapped lesson: unit flashcards only by default; ?demoMappings=1 shows dummy nonclinical placeholder
    const unmappedHash = '#learn-maternal-newborn-reproduction--fetal-circulation';
    await page.goto(origin + CONVIKA_ROUTE + unmappedHash);
    assert.equal(await page.locator(`${unmappedHash} .lesson-practice-top .confirmed-round`).count(), 0);
    assert.equal(await page.locator(`${unmappedHash} .lesson-practice-top .synthetic-demo`).count(), 0);
    await page.goto(origin + CONVIKA_ROUTE + unmappedHash + '?demoMappings=1');
    assert.equal(await page.locator(`${unmappedHash} .lesson-practice-top .synthetic-demo`).count(), 1);
    assert.match(await page.locator(`${unmappedHash} .lesson-practice-top .synthetic-demo`).innerText(), /Nonclinical Placeholder/);

    // Helper: click bottom practice link after scrolling naturally to it, returning exact scrollY at click
    async function clickBottomPractice(selector) {
      const loc = page.locator(`${mappedHash} .lesson-practice-bottom ${selector}`);
      await loc.scrollIntoViewIfNeeded();
      await page.waitForTimeout(40);
      const yBefore = await page.evaluate(() => Math.round(window.scrollY));
      assert.ok(yBefore >= 300, `Expected scrolled lesson position >= 300, got ${yBefore}`);
      await loc.click();
      return yBefore;
    }

    // Scenario A: Completion -> Return to lesson restores scrollY
    await page.goto(origin + CONVIKA_ROUTE + mappedHash);
    const yA = await clickBottomPractice('a[data-round-key="math-convert-a-pregnancy-duration"]');
    await page.locator('#arcade').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#header-back').innerText(), '← Back to lesson');
    assert.equal(await page.locator('#header-back').getAttribute('href'), mappedHash);
    const frame = page.frameLocator('#arcade-frame');
    await frame.locator('#answer').waitFor({ state: 'visible' });
    await frame.locator('#answer').fill('280');
    await frame.locator('[data-check-math]').click();
    await frame.locator('[data-next]').click();
    await frame.locator('[data-return-lesson]').waitFor({ state: 'visible' });
    await frame.locator('[data-return-lesson]').click();
    await page.locator(mappedHash).waitFor({ state: 'visible' });
    await waitForScrollNear(page, yA);
    console.log(`PASS [E012-completion] returned to lesson at scrollY=${await page.evaluate(() => Math.round(window.scrollY))} (saved ${yA})`);

    // Scenario B: Cancellation (mid-round exit via top-bar Back to lesson)
    const yB = await clickBottomPractice('a[data-round-key="math-convert-a-pregnancy-duration"]');
    await page.locator('#arcade').waitFor({ state: 'visible' });
    await frame.locator('#lesson-return-link').waitFor({ state: 'visible' });
    await frame.locator('#lesson-return-link').click();
    await page.locator(mappedHash).waitFor({ state: 'visible' });
    await waitForScrollNear(page, yB);
    console.log(`PASS [E012-cancellation] returned to lesson at scrollY=${await page.evaluate(() => Math.round(window.scrollY))} (saved ${yB})`);

    // Scenario C: Refresh mid-round -> Back to lesson still restores scrollY
    const yC = await clickBottomPractice('a[data-round-key="math-convert-a-pregnancy-duration"]');
    await page.locator('#arcade').waitFor({ state: 'visible' });
    await frame.locator('#answer').waitFor({ state: 'visible' });
    await page.reload();
    await page.locator('#arcade').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#header-back').getAttribute('href'), mappedHash);
    await page.locator('#header-back').click();
    await page.locator(mappedHash).waitFor({ state: 'visible' });
    await waitForScrollNear(page, yC);
    console.log(`PASS [E012-refresh] survived reload and returned at scrollY=${await page.evaluate(() => Math.round(window.scrollY))} (saved ${yC})`);

    // Scenario D: Interrupted play (wrong attempt + browser Back mid-round)
    const yD = await clickBottomPractice('a[data-round-key="math-convert-a-pregnancy-duration"]');
    await page.locator('#arcade').waitFor({ state: 'visible' });
    await frame.locator('#answer').waitFor({ state: 'visible' });
    await frame.locator('#answer').fill('999');
    await frame.locator('[data-check-math]').click();
    await page.goBack();
    await page.locator(mappedHash).waitFor({ state: 'visible' });
    await waitForScrollNear(page, yD);
    console.log(`PASS [E012-interrupted] browser Back mid-round restored scrollY=${await page.evaluate(() => Math.round(window.scrollY))} (saved ${yD})`);

    // Scenario E: Unit Flashcards round-trip from lesson
    const yE = await clickBottomPractice('a.unit-flashcards');
    await page.locator('#flashcards').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#flashcard-topic').inputValue(), 'Maternity and Newborn');
    assert.equal(await page.locator('#header-back').getAttribute('href'), mappedHash);
    await page.locator('#header-back').click();
    await page.locator(mappedHash).waitFor({ state: 'visible' });
    await waitForScrollNear(page, yE);
    console.log(`PASS [E012-flashcards] topic auto-filtered & returned at scrollY=${await page.evaluate(() => Math.round(window.scrollY))} (saved ${yE})`);

    // Scenario F (C009): Consume-once guarantee — subsequent fresh visit opens at top (scrollY = 0)
    await page.evaluate(() => { location.hash = '#dashboard'; });
    await page.locator('#dashboard').waitFor({ state: 'visible' });
    await page.evaluate(h => { location.hash = h; }, mappedHash);
    await page.locator(mappedHash).waitFor({ state: 'visible' });
    await waitForScrollNear(page, 0, 20);
    console.log('PASS [C009-consume-once] subsequent fresh visit to lesson starts cleanly at scrollY=0');

    assert.deepEqual(errors, [], `Convika page errors: ${errors.join('; ')}`);
    await ctx.close();

    // 2. Source Hub inline Learning Center confirmed links + standalone Arcade returnLesson
    const srcCtx = await createContext(browser, { width: 1280, height: 800 });
    const srcPage = await srcCtx.newPage();
    await srcPage.goto(origin + SOURCE_PATH + '#learning-center');
    await srcPage.locator('#learning-center details').first().locator('summary').click();
    const inlinePractice = srcPage.locator('#learning-center .lc-practice-link').first();
    assert.ok((await srcPage.locator('#learning-center .lc-practice-link').count()) >= 39, 'expected >= 39 confirmed inline practice links');
    const href = await inlinePractice.getAttribute('href');
    assert.match(href, /^assets\/arcade\.html#round=.*&returnLesson=/);
    await srcPage.goto(origin + '/' + href);
    await srcPage.locator('#lesson-return-link').waitFor({ state: 'visible' });
    assert.match(await srcPage.locator('#lesson-return-link').getAttribute('href'), /^\.\.\/learning-center\/.+\.html$/);
    await srcCtx.close();
    console.log('PASS [source] Learning Center confirmed links & standalone Arcade return-to-lesson link');

    // 3. Phone (390x844), Narrow phone (320x844), and blocked sessionStorage
    for (const vp of [{ name: 'phone-390', width: 390, height: 844 }, { name: 'narrow-320', width: 320, height: 844 }]) {
      const mCtx = await createContext(browser, { width: vp.width, height: vp.height });
      const mPage = await mCtx.newPage();
      await mPage.goto(origin + CONVIKA_ROUTE + mappedHash);
      const ov = await mPage.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
      assert.ok(ov.sw <= ov.iw + 1, `${vp.name}: horizontal overflow ${ov.sw} > ${ov.iw}`);
      await mCtx.close();
      console.log(`PASS [convika-${vp.name}] zero horizontal overflow on lesson practice bar`);
    }

    const blkCtx = await createContext(browser, { width: 390, height: 844 }, { blockSessionStorage: true });
    const blkPage = await blkCtx.newPage();
    const blkErrs = [];
    blkPage.on('pageerror', e => blkErrs.push(e.message));
    await blkPage.goto(origin + CONVIKA_ROUTE + mappedHash);
    await blkPage.locator(`${mappedHash} .lesson-practice-top a.unit-flashcards`).click();
    await blkPage.locator('#flashcards').waitFor({ state: 'visible' });
    await blkPage.locator('#header-back').click();
    await blkPage.locator(mappedHash).waitFor({ state: 'visible' });
    assert.deepEqual(blkErrs, [], `blocked sessionStorage errors: ${blkErrs.join('; ')}`);
    await blkCtx.close();
    console.log('PASS [convika-blocked-storage] lesson-to-practice navigation works cleanly when sessionStorage is blocked');

    console.log('ALL E011-E012 lesson-to-practice and return-to-lesson checks passed.');
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
