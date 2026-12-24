#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const origin = 'http://127.0.0.1:38998';
const STANDALONE_ARCADE = '/assets/arcade.html';
const CONVIKA_ARG = process.argv[2] || '/tmp/nsh-b6-convika.html';
const CONVIKA_ROUTE = '/convika-b6.html';

async function createContext(browser, opts = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    const pathname = decodeURIComponent(url.pathname);
    if (url.origin !== origin || pathname.includes('..')) return route.abort();
    if (pathname === CONVIKA_ROUTE && fs.existsSync(CONVIKA_ARG)) {
      return route.fulfill({ path: CONVIKA_ARG });
    }
    const allowed = pathname === "/Nursing_Study_Hub_Layout_Revised.html" || /^\/(assets|learning-center|N1 Learning Library)\/[\w ./-]+\.(html|png|svg|css|js)$/.test(pathname);
    if (!allowed) return route.abort();
    const file = path.join(process.cwd(), pathname);
    return fs.existsSync(file) ? route.fulfill({ path: file }) : route.abort();
  });

  await context.addInitScript(() => {
    if (window !== window.top) return;
    const mockMailbox = [];
    const listeners = new Set();
    let currentUser = null;
    let failNextUpdate = false;
    let delayNextUpdate = false;
    let releaseUpdate = null;
    let updateCalls = 0;
    let verifyCalls = 0;

    window.__MOCK_MAIL__ = {
      mailbox: mockMailbox,
      setFailNextUpdate(v) { failNextUpdate = Boolean(v); },
      setDelayNextUpdate(v) { delayNextUpdate = Boolean(v); },
      releasePendingUpdate() { if (releaseUpdate) { const fn = releaseUpdate; releaseUpdate = null; fn(); } },
      counts() { return { updateCalls, verifyCalls }; },
      triggerRecovery(email) {
        currentUser = { id: '11111111-1111-4111-8111-111111111111', email };
        for (const cb of listeners) cb('PASSWORD_RECOVERY', currentUser);
      },
    };

    window.__NSH_TEST_ADAPTER__ = {
      async init() { return { ok: true }; },
      isAvailable() { return true; },
      onAuthStateChange(cb) { listeners.add(cb); return () => listeners.delete(cb); },
      async getSession() { return { ok: true, user: currentUser }; },
      async resetPasswordForEmail(email) {
        mockMailbox.push({ type: 'recovery', email, sentAt: Date.now() });
        return { ok: true };
      },
      async verifyInviteToken({ tokenHash, token }) {
        verifyCalls++;
        if (tokenHash === 'expired-token' || token === '000000') {
          return { ok: false, expired: true, code: 'otp_expired', message: 'Invite link expired or already used.' };
        }
        currentUser = { id: '11111111-1111-4111-8111-111111111111', email: 'invitee@example.test' };
        return { ok: true, user: currentUser };
      },
      async updatePassword() {
        updateCalls++;
        if (delayNextUpdate) {
          delayNextUpdate = false;
          await new Promise(resolve => { releaseUpdate = resolve; });
        }
        if (failNextUpdate) {
          failNextUpdate = false;
          return { ok: false, code: 'NETWORK_ERROR', message: 'Temporary connection drop while saving password.' };
        }
        return { ok: true, user: currentUser };
      },
      async signInWithPassword({ email }) {
        currentUser = { id: '11111111-1111-4111-8111-111111111111', email };
        return { ok: true, user: currentUser };
      },
      async signOut() {
        currentUser = null;
        return { ok: true };
      },
      async fetchArcadeProgress() { return { ok: true, rows: [] }; },
    };
  });
  context.setDefaultTimeout(8000);
  return context;
}

async function exerciseFlows(browser, label, routePath, triggerSelector) {
  const ctx = await createContext(browser);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));

  // 1. Expired invite link -> URL scrubbed, dialog opens, role="alert" focused, cancel works
  await page.goto(origin + routePath + '#token_hash=expired-token&type=invite');
  await page.locator('#nsh-invite-confirm-form').waitFor({ state: 'visible' });
  assert.ok(!(await page.evaluate(() => location.hash.includes('expired-token'))), 'invite token scrubbed from URL');
  await page.locator('#nsh-invite-confirm-form input[name="password"]').fill('StrongPass123!');
  await page.locator('#nsh-invite-confirm-form input[name="confirm"]').fill('StrongPass123!');
  await page.locator('#nsh-invite-confirm-form button[type="submit"]').click();
  await page.locator('#nsh-account-dialog .nsh-feedback[role="alert"]').waitFor({ state: 'visible' });
  assert.match(await page.locator('#nsh-account-dialog .nsh-feedback[role="alert"]').innerText(), /expired/i);
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('role')), 'alert');

  // Refresh after scrubbed invite -> does NOT re-enter invite-confirm
  await page.reload();
  await page.locator(triggerSelector).waitFor({ state: 'visible' });
  assert.equal(await page.locator('#nsh-invite-confirm-form').count(), 0);

  // 1b (C010). Expired non-invite password recovery callback scrubs hash & opens forgot-password alert
  await page.goto(origin + routePath + '?case=expired-recovery#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired');
  await page.locator('#nsh-forgot-form').waitFor({ state: 'visible' });
  assert.equal(await page.evaluate(() => location.hash), '');
  await page.locator('#nsh-account-dialog .nsh-feedback[role="alert"]').waitFor({ state: 'visible' });
  await page.keyboard.press('Escape');

  // 2. Mock-mail Forgot Password -> view switch focuses email input -> sends mock mail
  await page.locator(triggerSelector).click();
  await page.locator('#nsh-account-dialog [data-nsh-view="forgot"]').click();
  assert.equal(await page.evaluate(() => document.activeElement?.name), 'email');
  await page.locator('#nsh-forgot-form input[name="email"]').fill('student@example.test');
  await page.locator('#nsh-forgot-form button[type="submit"]').click();
  await page.locator('#nsh-account-dialog .nsh-feedback[role="status"]').waitFor({ state: 'visible' });
  assert.equal(await page.evaluate(() => window.__MOCK_MAIL__.mailbox.length), 1);

  // 3. Recovery flow: password mismatch alert, double-click aria-busy guard, interrupted failure + retry -> success
  await page.evaluate(() => window.__MOCK_MAIL__.triggerRecovery('student@example.test'));
  await page.locator('#nsh-recovery-form').waitFor({ state: 'visible' });

  // Mismatch error -> role="alert" & focused
  await page.locator('#nsh-recovery-form input[name="password"]').fill('NewPass123!');
  await page.locator('#nsh-recovery-form input[name="confirm"]').fill('Different999!');
  await page.locator('#nsh-recovery-form button[type="submit"]').click();
  await page.locator('#nsh-account-dialog .nsh-feedback[role="alert"]').waitFor({ state: 'visible' });
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('role')), 'alert');

  // Interrupted updatePassword + double-click guard (aria-busy="true", single adapter call)
  await page.evaluate(() => {
    window.__MOCK_MAIL__.setDelayNextUpdate(true);
    window.__MOCK_MAIL__.setFailNextUpdate(true);
  });
  await page.locator('#nsh-recovery-form input[name="password"]').fill('NewPass123!');
  await page.locator('#nsh-recovery-form input[name="confirm"]').fill('NewPass123!');
  await page.locator('#nsh-recovery-form button[type="submit"]').click();
  await page.waitForFunction(() => document.getElementById('nsh-account-dialog-body')?.getAttribute('aria-busy') === 'true');
  assert.equal(await page.locator('#nsh-recovery-form button[type="submit"]').isDisabled(), true);
  // Release delayed failing update -> error alert shown & focused, stays in recovery for retry!
  await page.evaluate(() => window.__MOCK_MAIL__.releasePendingUpdate());
  await page.locator('#nsh-account-dialog .nsh-feedback[role="alert"]').waitFor({ state: 'visible' });
  assert.equal(await page.evaluate(() => window.__MOCK_MAIL__.counts().updateCalls), 1);

  // Retry succeeds -> dialog closes & focus returns to trigger button!
  await page.locator('#nsh-recovery-form input[name="password"]').fill('NewPass123!');
  await page.locator('#nsh-recovery-form input[name="confirm"]').fill('NewPass123!');
  await page.locator('#nsh-recovery-form button[type="submit"]').click();
  await page.waitForFunction(() => !document.getElementById('nsh-account-dialog')?.open);
  assert.equal(await page.evaluate(sel => document.activeElement === document.querySelector(sel), triggerSelector), true);

  // 4. Sign out & Escape close focus return
  await page.locator(triggerSelector).click();
  await page.locator('[data-nsh-dialog-action="sign-out"]').click();
  await page.locator('#nsh-signin-form').waitFor({ state: 'visible' });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('nsh-account-dialog')?.open);
  assert.equal(await page.evaluate(sel => document.activeElement === document.querySelector(sel), triggerSelector), true);

  // 5. Embedded Convika iframe bridge button opens parent dialog cleanly
  if (label === 'convika') {
    await page.goto(origin + routePath + '#arcade');
    await page.locator('#arcade').waitFor({ state: 'visible' });
    const frame = page.frameLocator('#arcade-frame');
    await frame.locator('#account-button').waitFor({ state: 'visible' });
    await frame.locator('#account-button').click();
    await page.waitForFunction(() => Boolean(document.getElementById('nsh-account-dialog')?.open));
    await page.keyboard.press('Escape');
  }

  assert.deepEqual(errors, [], `${label} page errors: ${errors.join('; ')}`);
  await ctx.close();
  console.log(`PASS [${label}] expired invite, scrub/refresh, mock-mail recovery, double-click aria-busy, alert focus, retry, sign-out & close focus return`);
}

(async () => {
  const browser = await chromium.launch();
  try {
    await exerciseFlows(browser, 'standalone-arcade', STANDALONE_ARCADE, '#account-button');
    await exerciseFlows(browser, 'source-hub', '/Nursing_Study_Hub_Layout_Revised.html', '#account-trigger');
    if (fs.existsSync(CONVIKA_ARG)) {
      await exerciseFlows(browser, 'convika', CONVIKA_ROUTE, '#account-trigger');
    }
    console.log('ALL E021-E024 account recovery & accessibility checks passed.');
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exit(1);
});
