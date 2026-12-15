// Run from the Hub root with Playwright available and Chrome installed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const origin = 'http://127.0.0.1:38992';
const dashboard = '/Nursing_Study_Hub_Layout_Revised.html';
const portable = '/convika/Nursing%20Study%20Hub.html';
const arcade = '/assets/arcade.html#essential-games';
const progressKey = 'n1-finals-arcade-v2-progress';
const caseId = 'cases-lunch-is-untouched';
const lessonIds = fs.readdirSync('learning-center', { withFileTypes: true })
  .filter(entry => entry.isDirectory())
  .flatMap(unit => fs.readdirSync('learning-center/' + unit.name)
    .filter(file => file.endsWith('.html'))
    .map(file => unit.name + '/' + file.slice(0, -5)));

async function createContext(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  // Serve only the files under test. No server, external requests, or student profile is needed.
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    const pathname = decodeURIComponent(url.pathname);
    const allowed = pathname === dashboard || pathname === decodeURIComponent(portable)
      || /^\/(assets|learning-center|N1 Learning Library)\/[\w ./-]+\.(html|png|svg|css|js)$/.test(pathname);
    if (url.origin !== origin || !allowed || pathname.includes('..')) return route.abort();
    const file = path.join(process.cwd(), pathname);
    return fs.existsSync(file) ? route.fulfill({ path: file }) : route.abort();
  });
  context.setDefaultTimeout(6000);
  return context;
}

async function savedCount(page, count) {
  await page.waitForFunction(n => document.querySelector('#review-only').textContent === 'Saved (' + n + ')', count);
}

async function flashcardTabs(browser, edition) {
  const context = await createContext(browser);
  const [a,b] = await Promise.all([context.newPage(), context.newPage()]);
  await Promise.all([a,b].map(p => p.goto(origin + edition + '#flashcards')));
  for (const p of [a,b]) {
    assert.equal(await p.locator('#account-trigger').innerText(), 'Guest mode');
    assert.equal(await p.evaluate(() => window.NSH_SUPABASE_CONFIG.url), '');
    assert.equal(await p.evaluate(() => window.NSH_SUPABASE_CONFIG.publishableKey), '');
  }
  await b.locator('#flashcard-next').click();
  await Promise.all([a,b].map(p => p.locator('#save-card').click()));
  for (const p of [a,b]) await savedCount(p, 2);
  await a.reload();
  await savedCount(a, 2);
  await b.locator('#flashcard-next').click();
  await Promise.all([a,b].map(p => p.locator('#save-card').click()));
  await a.reload();
  await savedCount(a, 2);
  assert.equal(await a.locator('#save-card').innerText(), 'Save card');
  await a.locator('#review-only').click();
  await a.locator('#save-card').click();
  await savedCount(b, 1);
  // A legacy save remains usable until an explicit per-card change overrides it.
  await a.evaluate(() => {
    const card = JSON.parse(document.querySelector('#flashcard-data').textContent)[0];
    localStorage.clear();
    localStorage.setItem('hub-saved', JSON.stringify([[card.deck,card.question,card.answer].join('|')]));
  });
  await a.reload();
  assert.equal(await a.locator('#save-card').innerText(), 'Unsave card');
  await a.locator('#save-card').click();
  await a.reload();
  await savedCount(a, 0);
  await context.close();
}

async function openRound(page, key = caseId) {
  await page.goto(origin + arcade);
  const button = page.locator('[data-round="'+key+'"]').first();
  if (!await button.isVisible()) await button.locator('xpath=ancestor::details/summary').first().click();
  await button.click();
}

async function waitForFlag(page, flagged) {
  await page.waitForFunction(([key,id,expected]) =>
    JSON.parse(localStorage.getItem(key) || '{}')['flagged-rounds']?.includes(id) === expected,
    [progressKey,caseId,flagged]);
}

async function storageFailure(browser, mode) {
  const context = await createContext(browser);
  await context.addInitScript(mode => {
    const storage = window.localStorage;
    const write = Storage.prototype.setItem;
    window.denySave = window.name !== 'storage-available';
    if (mode === 'access') Object.defineProperty(window,'localStorage',{ get() {
      if (window.denySave) throw new DOMException('Synthetic denial','SecurityError');
      return storage;
    }});
    else Storage.prototype.setItem = function (...args) {
      if (window.denySave) throw new DOMException('Synthetic quota','QuotaExceededError');
      return write.apply(this,args);
    };
  }, mode);
  const page = await context.newPage();
  await page.goto(origin + dashboard + '#flashcards');
  await page.locator('#save-card').click();
  await page.locator('#card-storage-warning').waitFor();
  await savedCount(page, 1);
  await page.evaluate(() => window.denySave = false);
  await page.locator('#retry-card-save').click();
  await page.locator('#card-storage-warning').waitFor({state:'hidden'});
  await page.evaluate(() => window.name = 'storage-available');
  await page.reload();
  await savedCount(page, 1);
  await openRound(page);
  await page.evaluate(() => window.denySave = true);
  await page.locator('[data-flag-round]').click();
  await page.locator('#progress-warning').waitFor();
  await page.evaluate(() => window.denySave = false);
  await page.locator('#retry-progress').click();
  await waitForFlag(page, true);
  await page.locator('#progress-warning').waitFor({state:'hidden'});
  await page.reload();
  await openRound(page);
  assert.equal(await page.locator('[data-flag-round]').getAttribute('aria-pressed'),'true');
  await context.close();
}

async function arcadeTabsAndGuide(browser) {
  const context = await createContext(browser);
  const [a,b] = await Promise.all([context.newPage(), context.newPage()]);
  await Promise.all([a,b].map(p => openRound(p)));
  for (const p of [a,b]) {
    const button = p.locator('[data-flag-round]');
    assert.equal(await button.innerText(), 'Flag question');
    await button.click();
    await p.evaluate(key => navigator.locks.request(key, () => {}),progressKey);
    await waitForFlag(p,true);
  }
  await a.reload();
  await openRound(a);
  await a.locator('[data-flag-round]').click();
  await waitForFlag(a,false);
  await a.reload();
  await openRound(a,'cases-more-pillows-overnight');
  await a.locator('[data-guide-open]').first().press('Enter');
  const topic = a.locator('#guide-topics button').nth(1);
  await topic.press('Enter');
  assert.equal(await topic.getAttribute('aria-pressed'),'true');
  assert(await topic.evaluate(button => document.activeElement === button));
  await a.keyboard.press('Escape');
  assert(!await a.locator('#guide-dialog').isVisible());
  await context.close();
}

async function embeddedArcade(browser) {
  const context = await createContext(browser);
  const page = await context.newPage();
  await page.goto(origin + portable + '#essential-games');
  const frame = page.frameLocator('#arcade-frame');
  const button = frame.locator('[data-round="'+caseId+'"]').first();
  await button.locator('xpath=ancestor::details/summary').first().click();
  await button.click();
  await frame.locator('[data-flag-round]').click();
  await waitForFlag(page,true);
  await page.reload();
  await button.locator('xpath=ancestor::details/summary').first().click();
  await button.click();
  assert.equal(await frame.locator('[data-flag-round]').getAttribute('aria-pressed'),'true');
  await frame.locator('[data-home]').first().click();
  const remove = frame.locator('.focus-areas [data-flag-round="'+caseId+'"]').first();
  await remove.click();
  await waitForFlag(page,false);
  await context.close();
}

async function lessonNavigation(browser, edition) {
  const context = await createContext(browser);
  const page = await context.newPage();
  const hosted = edition === portable;
  const href = id => hosted ? '#learn-'+id.replace('/','--') : 'learning-center/'+id+'.html';
  const url = id => origin + (hosted ? edition : '/') + href(id);
  const reader = id => hosted ? page.locator(href(id)) : page.locator('.reader main');
  const first = 'ron-bio/clinical-judgment', second = 'ron-bio/communication-and-documentation';
  await page.goto(origin + edition + '#oxygen-circulation');
  const panels = page.locator('.unit-lessons .cross-unit-lessons');
  assert.equal(await panels.count(), 6);
  assert.equal(await panels.locator('a').count(), 42);
  assert.equal(await panels.locator('[data-file-title]').count(), 0);
  const oxygen = page.locator('#oxygen-circulation .cross-unit-lessons');
  assert.equal(await oxygen.evaluate(el => el.open), false);
  await oxygen.locator('summary').click();
  const link = oxygen.locator('a').first();
  const destination = new URL(await link.getAttribute('href'), page.url()).href;
  await link.click();
  await page.waitForURL(destination);
  await page.locator('.lesson-tools:visible').waitFor();
  await page.goto(url(first));
  await reader(first).locator('h1').waitFor();
  await page.goto(origin + edition + '#dashboard');
  await page.locator('#resume').waitFor();
  assert.equal(await page.locator('#resume').getAttribute('href'),href(first));
  await page.locator('#resume').click();
  await reader(first).locator('a[href="'+(hosted ? href(second) : 'communication-and-documentation.html')+'"]').last().click();
  await reader(second).getByRole('heading',{level:1,name:'Therapeutic communication, SBAR, and charting'}).waitFor();
  await page.goto(origin + edition + '#dashboard');
  assert.equal(await page.locator('#resume').getAttribute('href'),href(second));
  await page.locator('#resume').click();
  await reader(second).getByRole('heading',{level:1,name:'Therapeutic communication, SBAR, and charting'}).waitFor();
  let diagrams = 0;
  for (const id of lessonIds) {
    await page.goto(url(id));
    const nav = reader(id).getByRole('navigation',{name:'Jump within this lesson'});
    await nav.waitFor();
    for (const img of await reader(id).locator('img').all()) {
      await img.evaluate(el => el.decode());
      assert(await img.evaluate(el => el.naturalWidth && el.clientWidth <= el.parentElement.clientWidth), id);
      diagrams++;
    }
    for (const name of ['Worked example','Self-check','Key terms','Related lessons']) assert(await nav.getByRole('button',{name}).isVisible(),id);
    if (id === first) {
      for (const name of ['Worked example','Self-check','Key terms','Related lessons']) {
        await nav.getByRole('button',{name}).press('Enter');
        assert((await page.evaluate(()=>document.activeElement.textContent.trim())).startsWith(name));
        assert.equal(page.url(),url(id));
      }
    }
  }
  assert.equal(diagrams, 15);
  await context.close();
}

(async () => {
  const browser = await chromium.launch(process.env.CHROME_BIN
    ? {executablePath:process.env.CHROME_BIN} : {channel:'chrome'});
  try {
    for (const edition of [dashboard,portable]) {
      await flashcardTabs(browser,edition);
      await lessonNavigation(browser,edition);
      console.log(edition, 'passed cross-tab and legacy Flashcards, Continue, and',lessonIds.length,'lesson toolbars');
    }
    for (const mode of ['quota','access']) await storageFailure(browser,mode);
    await arcadeTabsAndGuide(browser);
    await embeddedArcade(browser);
    console.log('Passed storage-denial warnings and retry, stale Arcade flags, and keyboard guide focus');
  } finally { await browser.close(); }
})().catch(err => {console.error(err); process.exitCode = 1;});
