#!/usr/bin/env node
"use strict";

/**
 * Real headless Google Chrome browser verification for NSH-CONTENT-REVIEW-01.
 * Uses Chrome DevTools Protocol over --remote-debugging-pipe (zero npm dependencies,
 * no network or port binding required).
 *
 * Usage:
 *   node scripts/check-content-review-browser.cjs
 *   CHROME_BIN=/path/to/chrome node scripts/check-content-review-browser.cjs
 */

const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const ROOT = path.resolve(__dirname, "..");
const CHROME_BIN =
  process.env.CHROME_BIN ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

function fileUrl(relPath, hash = "") {
  const url = pathToFileURL(path.join(ROOT, relPath)).href;
  return hash ? url + hash : url;
}

class CDPBrowser {
  constructor(chromeProc, userDataDir) {
    this.proc = chromeProc;
    this.userDataDir = userDataDir;
    this.out = chromeProc.stdio[3];
    this.inp = chromeProc.stdio[4];
    this.nextId = 1;
    this.pending = new Map();
    this.eventListeners = new Map();
    this.buf = "";

    this.inp.on("data", (chunk) => {
      this.buf += chunk.toString("utf8");
      const parts = this.buf.split("\0");
      this.buf = parts.pop();
      for (const raw of parts) {
        if (!raw) continue;
        let msg;
        try {
          msg = JSON.parse(raw);
        } catch {
          continue;
        }
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve, reject } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) {
            reject(new Error(`CDP ${msg.error.code}: ${msg.error.message}`));
          } else {
            resolve(msg.result);
          }
        } else if (msg.method) {
          const key = `${msg.sessionId || ""}:${msg.method}`;
          for (const fn of this.eventListeners.get(key) || []) fn(msg.params);
          for (const fn of this.eventListeners.get(`*:${msg.method}`) || [])
            fn(msg.params, msg.sessionId);
        }
      }
    });
  }

  send(method, params = {}, sessionId = undefined) {
    const id = this.nextId++;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP timeout on ${method}`));
        }
      }, 15000);
      this.pending.set(id, {
        resolve: (v) => {
          clearTimeout(timer);
          resolve(v);
        },
        reject: (e) => {
          clearTimeout(timer);
          reject(e);
        },
      });
      this.out.write(JSON.stringify(payload) + "\0");
    });
  }

  on(sessionId, method, fn) {
    const key = `${sessionId || "*"}:${method}`;
    if (!this.eventListeners.has(key)) this.eventListeners.set(key, []);
    this.eventListeners.get(key).push(fn);
  }

  async newPage(width = 1280, height = 900) {
    const { targetId } = await this.send("Target.createTarget", {
      url: "about:blank",
    });
    const { sessionId } = await this.send("Target.attachToTarget", {
      targetId,
      flatten: true,
    });
    const page = new CDPPage(this, targetId, sessionId);
    await page.init(width, height);
    return page;
  }

  async close() {
    try {
      await this.send("Browser.close");
    } catch {
      // ignore
    }
    try {
      this.proc.kill("SIGKILL");
    } catch {
      // ignore
    }
    try {
      fs.rmSync(this.userDataDir, { recursive: true, force: true });
    } catch {
      // ignore
    }
  }
}

class CDPPage {
  constructor(browser, targetId, sessionId) {
    this.browser = browser;
    this.targetId = targetId;
    this.sessionId = sessionId;
    this.exceptions = [];
    this.consoleErrors = [];
  }

  send(method, params = {}) {
    return this.browser.send(method, params, this.sessionId);
  }

  async init(width, height) {
    await this.send("Page.enable");
    await this.send("Runtime.enable");
    await this.send("DOM.enable");
    await this.setViewport(width, height);

    this.browser.on(this.sessionId, "Runtime.exceptionThrown", (params) => {
      const desc =
        params?.exceptionDetails?.exception?.description ||
        params?.exceptionDetails?.text ||
        "Unknown exception";
      this.exceptions.push(desc);
    });
    this.browser.on(this.sessionId, "Runtime.consoleAPICalled", (params) => {
      if (params.type === "error") {
        const text = (params.args || [])
          .map((a) => a.value ?? a.description ?? "")
          .join(" ");
        this.consoleErrors.push(text);
      }
    });
  }

  async setViewport(width, height, mobile = false) {
    await this.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: mobile ? 2 : 1,
      mobile,
    });
  }

  async goto(url) {
    let loaded = false;
    const loadPromise = new Promise((resolve) => {
      this.browser.on(this.sessionId, "Page.loadEventFired", () => {
        if (!loaded) {
          loaded = true;
          resolve();
        }
      });
    });
    await this.send("Page.navigate", { url });
    await Promise.race([
      loadPromise,
      new Promise((r) => setTimeout(r, 6000)),
    ]);
    await this.wait(250);
  }

  wait(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  async eval(expression) {
    const res = await this.send("Runtime.evaluate", {
      expression: `(async () => { return (${expression}); })()`,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(
        `Page eval failed: ${
          res.exceptionDetails.exception?.description ||
          res.exceptionDetails.text
        }`
      );
    }
    return res.result?.value;
  }

  async pressKey(key, code, windowsVirtualKeyCode) {
    await this.send("Input.dispatchKeyEvent", {
      type: "keyDown",
      key,
      code,
      windowsVirtualKeyCode,
      nativeVirtualKeyCode: windowsVirtualKeyCode,
    });
    if (key === "Enter" || key === " ") {
      await this.send("Input.dispatchKeyEvent", {
        type: "char",
        text: key === "Enter" ? "\r" : " ",
        unmodifiedText: key === "Enter" ? "\r" : " ",
        key,
        code,
        windowsVirtualKeyCode,
      });
    }
    await this.send("Input.dispatchKeyEvent", {
      type: "keyUp",
      key,
      code,
      windowsVirtualKeyCode,
      nativeVirtualKeyCode: windowsVirtualKeyCode,
    });
    await this.wait(120);
  }

  async close() {
    await this.browser.send("Target.closeTarget", { targetId: this.targetId });
  }
}

async function launchChrome() {
  if (!fs.existsSync(CHROME_BIN)) {
    throw new Error(`Chrome binary not found at: ${CHROME_BIN}`);
  }
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "nsh-chrome-"));
  const proc = spawn(
    CHROME_BIN,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--disable-extensions",
      "--disable-background-networking",
      `--user-data-dir=${userDataDir}`,
      "--remote-debugging-pipe",
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] }
  );
  const browser = new CDPBrowser(proc, userDataDir);
  const version = await browser.send("Browser.getVersion");
  return { browser, version };
}

async function assertNoHorizontalOverflow(page, label) {
  const metrics = await page.eval(`(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth
  }))()`);
  assert.ok(
    metrics.scrollWidth <= metrics.innerWidth + 1,
    `Horizontal overflow on ${label}: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`
  );
}

async function verifyKeyboardDisclosure(page, selector, label) {
  const initiallyOpen = await page.eval(`(() => {
    const d = document.querySelector(${JSON.stringify(selector)});
    if (!d) throw new Error("Missing details: " + ${JSON.stringify(selector)});
    const s = d.querySelector("summary");
    if (!s) throw new Error("Missing summary inside " + ${JSON.stringify(selector)});
    s.focus();
    return { open: d.open, focused: document.activeElement === s };
  })()`);
  assert.equal(initiallyOpen.open, false, `${label}: must start collapsed`);
  assert.equal(initiallyOpen.focused, true, `${label}: summary must be keyboard-focusable`);

  await page.pressKey("Enter", "Enter", 13);
  const afterEnter = await page.eval(
    `document.querySelector(${JSON.stringify(selector)}).open`
  );
  assert.equal(afterEnter, true, `${label}: Enter key must open disclosure`);

  await page.pressKey(" ", "Space", 32);
  const afterSpace = await page.eval(
    `document.querySelector(${JSON.stringify(selector)}).open`
  );
  assert.equal(afterSpace, false, `${label}: Space key must close disclosure`);
}

async function run() {
  const { browser, version } = await launchChrome();
  console.log(`Chrome launched: ${version.product}`);
  const summary = [];

  try {
    // -----------------------------------------------------------------------
    // 1. Representative Learning Center unit lesson + standalone + excluded meta
    // -----------------------------------------------------------------------
    {
      const page = await browser.newPage(1280, 900);
      await page.goto(fileUrl("learning-center/ron-bio/clinical-judgment.html"));

      const state = await page.eval(`(() => {
        const d = document.querySelector("details.nsh-review-history");
        return {
          exists: !!d,
          id: d ? d.getAttribute("data-review-content-id") : null,
          open: d ? d.open : null,
          summaryText: d ? d.querySelector("summary")?.textContent?.trim() : null,
          bodyText: d ? d.querySelector(".nsh-review-history-body")?.textContent?.trim() : null,
          hasApi: !!window.NSHContentReviews
        };
      })()`);
      assert.equal(state.exists, true);
      assert.equal(state.hasApi, true);
      assert.equal(state.id, "lesson:ron-bio/clinical-judgment");
      assert.equal(state.open, false);
      assert.equal(state.summaryText, "Review history");
      assert.equal(state.bodyText, "No editorial reviews recorded yet.");
      assert.ok(!state.bodyText.includes("Reviewed by Claude Sonnet"));

      await verifyKeyboardDisclosure(page, "details.nsh-review-history", "Lesson clinical-judgment");

      // Synthetic multi-reviewer verification (newest-first, Claude Sonnet + Faculty Editor)
      const synth = await page.eval(`(() => {
        window.NSHContentReviews.setTestEntries({
          "lesson:ron-bio/clinical-judgment": [
            { reviewer: "Claude Sonnet", evidence: "synthetic fixture", date: "2026-12-24", role: "Editorial review", note: "Synthetic test entry" },
            { reviewer: "Faculty Editor", date: "2026-12-26", role: "Faculty review" }
          ]
        });
        const d = document.querySelector("details.nsh-review-history");
        const items = [...d.querySelectorAll(".nsh-review-item")].map(el => el.textContent.trim());
        d.open = true;
        return { open: d.open, items };
      })()`);
      assert.equal(synth.items.length, 2);
      assert.match(synth.items[0], /Reviewed by Faculty Editor · 2026-12-26/);
      assert.match(synth.items[1], /Reviewed by Claude Sonnet · 2026-12-24/);

      // 390px mobile viewport check (expanded & collapsed)
      await page.setViewport(390, 844, true);
      await page.wait(100);
      await assertNoHorizontalOverflow(page, "Lesson 390px expanded");
      await page.eval(`(() => {
        window.NSHContentReviews.setTestEntries(null);
        document.querySelector("details.nsh-review-history").open = false;
      })()`);
      await assertNoHorizontalOverflow(page, "Lesson 390px collapsed");

      // Standalone lesson
      await page.setViewport(1280, 900, false);
      await page.goto(fileUrl("learning-center/medications.html"));
      const standalone = await page.eval(`(() => {
        const d = document.querySelector("details.nsh-review-history");
        return {
          id: d?.getAttribute("data-review-content-id"),
          open: d?.open,
          body: d?.querySelector(".nsh-review-history-body")?.textContent?.trim()
        };
      })()`);
      assert.equal(standalone.id, "lesson:medications");
      assert.equal(standalone.open, false);
      assert.equal(standalone.body, "No editorial reviews recorded yet.");

      // Excluded meta page
      await page.goto(fileUrl("learning-center/index.html"));
      const metaCount = await page.eval(
        `document.querySelectorAll(".nsh-review-history").length`
      );
      assert.equal(metaCount, 0, "learning-center/index.html must exclude review history");

      assert.deepEqual(page.exceptions, [], `Lesson page exceptions: ${page.exceptions}`);
      assert.deepEqual(page.consoleErrors, [], `Lesson console errors: ${page.consoleErrors}`);
      await page.close();
      summary.push("PASS: Learning Center lessons (unit + standalone + excluded index + keyboard + synthetic multi-reviewer + 390px mobile)");
    }

    // -----------------------------------------------------------------------
    // 2. Hub: Flashcards, Study Guide exclusion, and Diagnostic (question + feedback)
    // -----------------------------------------------------------------------
    {
      const page = await browser.newPage(1280, 900);
      await page.goto(fileUrl("Nursing_Study_Hub_Layout_Revised.html", "#flashcards"));
      await page.wait(300);

      // 2a. Flashcards: concealment before reveal, collapsed after reveal, reset on Next
      const fcBefore = await page.eval(`(() => {
        const ans = document.getElementById("flashcard-answer");
        const rev = document.getElementById("flashcard-review-history");
        return {
          answerHidden: ans.hidden,
          revVisible: rev.offsetParent !== null,
          revId: rev.getAttribute("data-review-content-id"),
          revOpen: rev.open
        };
      })()`);
      assert.equal(fcBefore.answerHidden, true, "Flashcard answer must start hidden");
      assert.equal(fcBefore.revVisible, false, "Flashcard review history must be concealed with answer");
      assert.match(fcBefore.revId, /^flashcard:fc-[0-9a-f]{12}$/);
      assert.equal(fcBefore.revOpen, false);

      await page.eval(`document.getElementById("flashcard-reveal").click()`);
      await page.wait(100);

      const fcAfter = await page.eval(`(() => {
        const ans = document.getElementById("flashcard-answer");
        const rev = document.getElementById("flashcard-review-history");
        return {
          answerHidden: ans.hidden,
          revVisible: rev.offsetParent !== null,
          revOpen: rev.open,
          body: rev.querySelector(".nsh-review-history-body")?.textContent?.trim()
        };
      })()`);
      assert.equal(fcAfter.answerHidden, false);
      assert.equal(fcAfter.revVisible, true);
      assert.equal(fcAfter.revOpen, false);
      assert.equal(fcAfter.body, "No editorial reviews recorded yet.");

      await verifyKeyboardDisclosure(page, "#flashcard-review-history", "Hub Flashcard");

      // Inject synthetic review for current flashcard, open it, then click Next and confirm reset
      const fcSynth = await page.eval(`(() => {
        const rev = document.getElementById("flashcard-review-history");
        const id1 = rev.getAttribute("data-review-content-id");
        window.NSHContentReviews.setTestEntries({
          [id1]: [
            { reviewer: "Claude Sonnet", evidence: "synthetic fixture", date: "2026-12-24" },
            { reviewer: "Course Faculty", date: "2026-12-27" }
          ]
        });
        rev.open = true;
        const txt1 = rev.querySelector(".nsh-review-history-body").textContent.trim();
        document.getElementById("flashcard-next").click();
        const id2 = rev.getAttribute("data-review-content-id");
        const openAfterNext = rev.open;
        const hiddenAfterNext = document.getElementById("flashcard-answer").hidden;
        const txt2 = rev.querySelector(".nsh-review-history-body").textContent.trim();
        window.NSHContentReviews.setTestEntries(null);
        return { id1, id2, txt1, txt2, openAfterNext, hiddenAfterNext };
      })()`);
      assert.match(fcSynth.txt1, /Reviewed by Course Faculty · 2026-12-27.*Reviewed by Claude Sonnet · 2026-12-24/);
      assert.notEqual(fcSynth.id1, fcSynth.id2, "Next card must update stable flashcard ID");
      assert.equal(fcSynth.openAfterNext, false, "Next card must re-collapse review history");
      assert.equal(fcSynth.hiddenAfterNext, true, "Next card must re-hide answer");
      assert.equal(fcSynth.txt2, "No editorial reviews recorded yet.");

      // 2b. Study Guide exclusion (#study-guide)
      await page.eval(`location.hash = "#study-guide"`);
      await page.wait(200);
      const sgCheck = await page.eval(`(() => {
        const sec = document.getElementById("study-guide");
        return {
          visible: !sec.hidden,
          reviewCount: sec.querySelectorAll(".nsh-review-history").length
        };
      })()`);
      assert.equal(sgCheck.reviewCount, 0, "Hub #study-guide must have 0 review history widgets");

      // 2c. Diagnostic: question view (collapsed, no answer leak) + completed feedback view (rationales + review history)
      await page.eval(`location.hash = "#diagnostic-assessment"`);
      await page.wait(250);
      await page.eval(`(() => {
        const btn = document.querySelector('#diagnostic-assessment [data-diag-action="start-new"], #diagnostic-assessment [data-diag-action="resume"]');
        if (!btn) throw new Error("Missing Diagnostic start button");
        btn.click();
      })()`);
      await page.wait(200);

      const diagQ = await page.eval(`(() => {
        const shell = document.querySelector("#diagnostic-assessment .diag-question-shell");
        const rev = shell?.querySelector("details.nsh-review-history");
        const body = rev?.querySelector(".nsh-review-history-body")?.textContent?.trim() || "";
        return {
          hasShell: !!shell,
          hasRev: !!rev,
          id: rev?.getAttribute("data-review-content-id"),
          open: rev?.open,
          body
        };
      })()`);
      assert.equal(diagQ.hasShell, true);
      assert.equal(diagQ.hasRev, true);
      assert.match(diagQ.id, /^diagnostic:[a-z0-9-]+$/);
      assert.equal(diagQ.open, false);
      assert.equal(diagQ.body, "No editorial reviews recorded yet.");
      await verifyKeyboardDisclosure(page, "#diagnostic-assessment .diag-question-shell details.nsh-review-history", "Diagnostic question");

      // Answer two diagnostic questions, then review & submit to reach completed feedback view
      const diagComplete = await page.eval(`(() => {
        for (let step = 0; step < 2; step++) {
          const choice = document.querySelector('#diagnostic-assessment .diag-choice input, #diagnostic-assessment .diag-choice');
          if (choice) choice.click();
          const nextBtn = document.querySelector('#diagnostic-assessment [data-diag-action="next-question"]');
          if (nextBtn) nextBtn.click();
        }
        const reviewBtn = document.querySelector('#diagnostic-assessment [data-diag-action="open-review"]');
        if (reviewBtn) reviewBtn.click();
        const submitBtn = document.querySelector('#diagnostic-assessment [data-diag-action="submit-attempt"]');
        if (submitBtn) submitBtn.click();
        const confirmBtn = document.querySelector('#diagnostic-assessment [data-diag-action="confirm-submit"]');
        if (confirmBtn) confirmBtn.click();
        const cards = [...document.querySelectorAll('#diagnostic-assessment .diag-item-review-card')];
        const revs = cards.map(c => c.querySelector('details.nsh-review-history')).filter(Boolean);
        return {
          cardCount: cards.length,
          revCount: revs.length,
          firstId: revs[0]?.getAttribute("data-review-content-id"),
          secondId: revs[1]?.getAttribute("data-review-content-id"),
          anyOpen: revs.some(r => r.open),
          firstHasRationale: !!(cards[0]?.textContent?.includes("Rationale") || cards[0]?.querySelector("p"))
        };
      })()`);
      assert.equal(diagComplete.cardCount, 40, "Expected 40 diagnostic review cards");
      assert.equal(diagComplete.revCount, 40, "Expected 40 collapsed review history disclosures on feedback cards");
      assert.equal(diagComplete.anyOpen, false, "All feedback review history disclosures must start collapsed");

      // Synthetic multi-reviewer on first feedback card vs unreviewed second card
      const diagSynth = await page.eval(`(() => {
        const firstId = ${JSON.stringify(diagComplete.firstId)};
        window.NSHContentReviews.setTestEntries({
          [firstId]: [
            { reviewer: "Claude Sonnet", evidence: "synthetic fixture", date: "2026-12-24", role: "Editorial review" },
            { reviewer: "Human Editor", date: "2026-12-25" }
          ]
        });
        const cards = [...document.querySelectorAll('#diagnostic-assessment .diag-item-review-card')];
        const firstBody = cards[0].querySelector(".nsh-review-history-body").textContent.trim();
        const secondBody = cards[1].querySelector(".nsh-review-history-body").textContent.trim();
        window.NSHContentReviews.setTestEntries(null);
        return { firstBody, secondBody };
      })()`);
      assert.match(diagSynth.firstBody, /Reviewed by Human Editor · 2026-12-25.*Reviewed by Claude Sonnet · 2026-12-24/);
      assert.equal(diagSynth.secondBody, "No editorial reviews recorded yet.");

      // Mobile 390px on Diagnostic feedback
      await page.setViewport(390, 844, true);
      await page.wait(100);
      await assertNoHorizontalOverflow(page, "Hub Diagnostic feedback 390px");

      assert.deepEqual(page.exceptions, [], `Hub page exceptions: ${page.exceptions}`);
      assert.deepEqual(page.consoleErrors, [], `Hub console errors: ${page.consoleErrors}`);
      await page.close();
      summary.push("PASS: Hub Flashcards (concealment + reset + keyboard + multi-reviewer), #study-guide exclusion, Diagnostic (question + 40 feedback cards + multi-reviewer + 390px mobile)");
    }

    // -----------------------------------------------------------------------
    // 3. Arcade: N1 round, N2 Dosage Math, and 44 Study Guide pages exclusion
    // -----------------------------------------------------------------------
    {
      const page = await browser.newPage(1280, 900);
      await page.goto(fileUrl("assets/arcade.html", "#round=priority-a-change-since-breakfast"));
      await page.wait(300);

      // 3a. N1 round BEFORE answering: no review history / no answer leak
      const n1Before = await page.eval(`(() => ({
        hasApi: !!window.NSHContentReviews,
        reviewCountBeforeAnswer: document.querySelectorAll(".nsh-review-history").length,
        hasChoice: !!document.querySelector("[data-choice], .choice, button.option")
      }))()`);
      assert.equal(n1Before.hasApi, true);
      assert.equal(n1Before.reviewCountBeforeAnswer, 0, "Arcade N1 must not show review history before answering");

      // Answer the N1 round so inlineReview renders (p0 is the canonical correct choice)
      const n1After = await page.eval(`(() => {
        const choice = document.querySelector('[data-action="priority-choice"][data-key="p0"]');
        if (!choice) throw new Error("No N1 choice button found");
        choice.click();
        const rev = document.querySelector(".inline-review details.nsh-review-history");
        return {
          hasInlineReview: !!document.querySelector(".inline-review"),
          hasRev: !!rev,
          id: rev?.getAttribute("data-review-content-id"),
          open: rev?.open,
          body: rev?.querySelector(".nsh-review-history-body")?.textContent?.trim()
        };
      })()`);
      assert.equal(n1After.hasInlineReview, true, "Arcade N1 inlineReview must render after answering");
      assert.equal(n1After.hasRev, true, "Arcade N1 inlineReview must include Review history");
      assert.equal(n1After.id, "arcade:priority-a-change-since-breakfast");
      assert.equal(n1After.open, false);
      assert.equal(n1After.body, "No editorial reviews recorded yet.");

      await verifyKeyboardDisclosure(page, ".inline-review details.nsh-review-history", "Arcade N1 inlineReview");

      // Synthetic multi-reviewer on N1 round + 390px mobile fit
      const n1Synth = await page.eval(`(() => {
        window.NSHContentReviews.setTestEntries({
          "arcade:priority-a-change-since-breakfast": [
            { reviewer: "Claude Sonnet", evidence: "synthetic fixture", date: "2026-12-24" },
            { reviewer: "Nurse Educator", date: "2026-12-28" }
          ]
        });
        const rev = document.querySelector(".inline-review details.nsh-review-history");
        rev.open = true;
        return rev.querySelector(".nsh-review-history-body").textContent.trim();
      })()`);
      assert.match(n1Synth, /Reviewed by Nurse Educator · 2026-12-28.*Reviewed by Claude Sonnet · 2026-12-24/);

      await page.setViewport(390, 844, true);
      await page.wait(100);
      await assertNoHorizontalOverflow(page, "Arcade N1 390px expanded");
      await page.eval(`window.NSHContentReviews.setTestEntries(null)`);

      // 3b. Arcade Study Guide exclusion
      await page.setViewport(1280, 900, false);
      const guideCheck = await page.eval(`(() => {
        const guideBtn = document.querySelector('[data-guide-open]');
        if (guideBtn) guideBtn.click();
        const modal = document.querySelector("dialog[open], #guide-dialog");
        const revInsideGuide = modal ? modal.querySelectorAll(".nsh-review-history").length : -1;
        return { clickedGuide: !!guideBtn, hasModal: !!modal, revInsideGuide };
      })()`);
      assert.equal(guideCheck.clickedGuide, true, "Expected guide button on N1 inlineReview");
      assert.equal(guideCheck.hasModal, true, "Expected study guide dialog to open");
      assert.equal(guideCheck.revInsideGuide, 0, "Arcade study guide must exclude review history");

      // Close guide and navigate directly to N2 Dosage Math (#n2-setup)
      await page.eval(`(() => {
        const closeBtn = document.querySelector('[data-guide-close]');
        if (closeBtn) closeBtn.click();
      })()`);
      await page.goto(fileUrl("assets/arcade.html", "#n2-setup"));
      await page.wait(300);

      // 3c. N2 Dosage Math: no review history before submit, collapsed inside .n2-breakdown after submit
      const n2Flow = await page.eval(`(() => {
        const beforeCount = document.querySelectorAll(".n2-breakdown .nsh-review-history").length;
        const item = n2Session && n2Session.queue[n2Session.position];
        if (!item) throw new Error("Missing active n2Session item");
        if (item.setupChoices) {
          const btn = document.querySelector('.n2-choice[data-n2-setup="' + item.setupCorrect + '"]');
          if (btn) btn.click();
        }
        if (item.kind === "safety-num") {
          const sbtn = document.querySelector('.n2-choice[data-n2-safety="' + item.safetyCorrect + '"]');
          if (sbtn) sbtn.click();
        }
        const form = document.querySelector("form[data-n2-form]");
        if (!form) throw new Error("Missing N2 form[data-n2-form]");
        if (form.elements.n2val && item.answer !== undefined) {
          form.elements.n2val.value = String(item.answer);
        }
        if (form.elements.n2clock && item.answerClock) {
          form.elements.n2clock.value = String(item.answerClock);
        }
        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.click();
        else form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
        const rev = document.querySelector(".n2-breakdown details.nsh-review-history");
        return {
          beforeCount,
          hasBreakdown: !!document.querySelector(".n2-breakdown"),
          hasRev: !!rev,
          id: rev?.getAttribute("data-review-content-id"),
          open: rev?.open,
          body: rev?.querySelector(".nsh-review-history-body")?.textContent?.trim()
        };
      })()`);
      assert.equal(n2Flow.beforeCount, 0, "N2 math must not show review history before answering");
      assert.equal(n2Flow.hasBreakdown, true, "N2 breakdown must render after answering");
      assert.equal(n2Flow.hasRev, true, "N2 breakdown must include Review history");
      assert.match(n2Flow.id, /^n2-math:/);
      assert.equal(n2Flow.open, false);
      assert.equal(n2Flow.body, "No editorial reviews recorded yet.");

      await verifyKeyboardDisclosure(page, ".n2-breakdown details.nsh-review-history", "Arcade N2 breakdown");

      await page.setViewport(390, 844, true);
      await page.wait(100);
      await assertNoHorizontalOverflow(page, "Arcade N2 390px");

      assert.deepEqual(page.exceptions, [], `Arcade page exceptions: ${page.exceptions}`);
      assert.deepEqual(page.consoleErrors, [], `Arcade console errors: ${page.consoleErrors}`);
      await page.close();
      summary.push("PASS: Arcade N1 round (concealment + inlineReview + keyboard + multi-reviewer + 390px), Study Guide exclusion, N2 Dosage Math (concealment + .n2-breakdown + keyboard + 390px)");
    }

    console.log("\n=== BROWSER VERIFICATION SUMMARY ===");
    for (const line of summary) console.log(line);
    console.log("ALL REAL CHROME BROWSER VERIFICATION CHECKS PASSED.");
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error("BROWSER VERIFICATION FAILED:", err);
  process.exit(1);
});
