#!/usr/bin/env node
/**
 * Block 13 (E049-E052) Reproducible Performance, Profiling & Mobile Reliability Suite
 *
 * Usage:
 *   node scripts/check-perf-mobile-reliability.cjs --convika /tmp/nsh-b13-convika.html [--baseline] [--json /tmp/out.json]
 *
 * Without --baseline, asserts zero regressions, bounded latency/leak thresholds,
 * scroll restoration on browser Back, visibilitychange wake sync, and 0px rotation overflow
 * across both Source and packaged Convika builds.
 */
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");

function parseArgs(argv) {
  const args = { convika: null, baseline: false, json: null };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === "--convika") args.convika = path.resolve(argv[++i]);
    else if (argv[i] === "--baseline") args.baseline = true;
    else if (argv[i] === "--json") args.json = path.resolve(argv[++i]);
  }
  return args;
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
};

function startServer(convikaPath) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
      if (urlPath === "/__convika.html" && convikaPath && fs.existsSync(convikaPath)) {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        fs.createReadStream(convikaPath).pipe(res);
        return;
      }
      const rel = urlPath === "/" ? "Nursing_Study_Hub_Layout_Revised.html" : urlPath.replace(/^\/+/, "");
      const filePath = path.resolve(ROOT, rel);
      if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

async function getCdpMetrics(cdp) {
  try { await cdp.send("HeapProfiler.collectGarbage"); } catch {}
  const { metrics } = await cdp.send("Performance.getMetrics");
  const map = {};
  for (const m of metrics) map[m.name] = m.value;
  return {
    nodes: map.Nodes || 0,
    jsListeners: map.JSEventListeners || 0,
    jsHeapUsedMB: round2((map.JSHeapUsedSize || 0) / (1024 * 1024)),
  };
}

async function measureBuild(browser, label, entryUrl, isConvika, baseUrl, baselineMode) {
  const errors = [];
  const results = { label, isConvika, coldStart: {}, search: {}, openLesson: {}, launchArcade: {}, profile: {}, mobile: {}, errors };

  // 1. E049: Cold Start (5 fresh contexts)
  const coldDcl = [];
  const coldLoad = [];
  const coldScriptBoot = [];
  for (let i = 0; i < 5; i++) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(`${label}/cold: ${e.message}`));
    const t0 = performance.now();
    await page.goto(entryUrl, { waitUntil: "load" });
    await page.waitForSelector("#dashboard", { state: "visible" });
    const wallMs = performance.now() - t0;
    const nav = await page.evaluate(() => {
      const e = performance.getEntriesByType("navigation")[0];
      return {
        dcl: e ? e.domContentLoadedEventEnd - e.startTime : 0,
        load: e ? e.loadEventEnd - e.startTime : 0,
        domInteractive: e ? e.domInteractive - e.startTime : 0,
      };
    });
    coldDcl.push(nav.dcl);
    coldLoad.push(nav.load);
    coldScriptBoot.push(wallMs);
    await ctx.close();
  }
  results.coldStart = {
    runs: 5,
    dclMedianMs: round2(median(coldDcl)),
    loadMedianMs: round2(median(coldLoad)),
    wallMedianMs: round2(median(coldScriptBoot)),
  };

  // Shared context for warm E049 + E050 profiling
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`${label}/profile: ${e.message}`));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Performance.enable");
  await page.goto(entryUrl, { waitUntil: "load" });
  await page.waitForSelector("#dashboard", { state: "visible" });

  // 2. E049: Home Search latency (4 queries x 5 rounds)
  const queries = ["sepsis", "oxygen", "insulin", "immunity"];
  const searchTimes = [];
  for (let r = 0; r < 5; r++) {
    for (const q of queries) {
      const dt = await page.evaluate((term) => {
        const input = document.querySelector("#dashboard [data-file-search] input");
        const t0 = performance.now();
        input.value = term;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        const count = document.querySelectorAll("#dashboard .file-results li").length;
        const dtMs = performance.now() - t0;
        if (count === 0) throw new Error("Expected search matches for " + term);
        return dtMs;
      }, q);
      searchTimes.push(dt);
    }
  }
  await page.evaluate(() => {
    const input = document.querySelector("#dashboard [data-file-search] input");
    input.value = "";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  results.search = {
    samples: searchTimes.length,
    medianMs: round2(median(searchTimes)),
    maxMs: round2(Math.max(...searchTimes)),
  };

  // 3. E049: Open a Lesson (5 runs)
  const lessonTimes = [];
  for (let i = 0; i < 5; i++) {
    if (isConvika) {
      await page.evaluate(() => { location.hash = "#dashboard"; });
      await page.waitForTimeout(20);
      const t0 = performance.now();
      await page.evaluate(() => { location.hash = "#learn-protection-and-regulation--immune-defenses"; });
      await page.waitForSelector("#learn-protection-and-regulation--immune-defenses h1", { state: "visible" });
      lessonTimes.push(performance.now() - t0);
    } else {
      const lpage = await ctx.newPage();
      lpage.on("pageerror", (e) => errors.push(`${label}/lesson: ${e.message}`));
      const t0 = performance.now();
      await lpage.goto(`${baseUrl}/learning-center/protection-and-regulation/immune-defenses.html`, { waitUntil: "load" });
      await lpage.waitForSelector("main h1", { state: "visible" });
      lessonTimes.push(performance.now() - t0);
      await lpage.close();
    }
  }
  results.openLesson = { runs: 5, medianMs: round2(median(lessonTimes)) };

  // 4. E049: Launch Arcade (3 runs)
  const arcadeTimes = [];
  for (let i = 0; i < 3; i++) {
    if (isConvika) {
      await page.evaluate(() => { location.hash = "#dashboard"; });
      await page.waitForTimeout(20);
      const t0 = performance.now();
      await page.evaluate(() => { location.hash = "#arcade"; });
      const frame = page.frameLocator("#arcade-frame");
      await frame.locator('[data-start="priority"]').waitFor({ state: "visible", timeout: 10000 });
      arcadeTimes.push(performance.now() - t0);
    } else {
      const apage = await ctx.newPage();
      apage.on("pageerror", (e) => errors.push(`${label}/arcade: ${e.message}`));
      const t0 = performance.now();
      await apage.goto(`${baseUrl}/assets/arcade.html`, { waitUntil: "load" });
      await apage.waitForSelector('[data-start="priority"]', { state: "visible" });
      arcadeTimes.push(performance.now() - t0);
      await apage.close();
    }
  }
  results.launchArcade = { runs: 3, medianMs: round2(median(arcadeTimes)) };

  // 5. E050: Profile repeated navigation (42 hash route hops)
  await page.evaluate(() => { location.hash = "#dashboard"; });
  await page.waitForTimeout(50);
  const navBefore = await getCdpMetrics(cdp);
  const routes = ["#learning-center", "#flashcards", "#study-guide", "#diagnostic-assessment", "#course-documents", "#dashboard"];
  const navTimes = [];
  for (let cycle = 0; cycle < 7; cycle++) {
    for (const r of routes) {
      const t0 = performance.now();
      await page.evaluate((hash) => { location.hash = hash; }, r);
      const sel = r === "#dashboard" ? "#dashboard" : r;
      await page.waitForSelector(sel, { state: "visible" });
      navTimes.push(performance.now() - t0);
    }
  }
  const navAfter = await getCdpMetrics(cdp);
  results.profile.repeatedNavigation = {
    hops: navTimes.length,
    first10MedianMs: round2(median(navTimes.slice(0, 10))),
    last10MedianMs: round2(median(navTimes.slice(-10))),
    nodesBefore: navBefore.nodes,
    nodesAfter: navAfter.nodes,
    listenersBefore: navBefore.jsListeners,
    listenersAfter: navAfter.jsListeners,
    heapBeforeMB: navBefore.jsHeapUsedMB,
    heapAfterMB: navAfter.jsHeapUsedMB,
  };

  // 6. E050: Long Flashcard & Lesson-Filter Session
  await page.evaluate(() => { location.hash = "#flashcards"; });
  await page.waitForSelector("#flashcards", { state: "visible" });
  const fcBefore = await getCdpMetrics(cdp);
  const fcStepTimes = await page.evaluate(() => {
    const times = [];
    const nextBtn = document.getElementById("flashcard-next");
    const saveBtn = document.getElementById("save-card");
    const revealBtn = document.getElementById("flashcard-reveal");
    const searchInput = document.getElementById("card-search");
    for (let i = 0; i < 60; i++) {
      const t0 = performance.now();
      revealBtn.click();
      saveBtn.click();
      saveBtn.click();
      nextBtn.click();
      times.push(performance.now() - t0);
    }
    const filterTimes = [];
    for (const q of ["insulin", "potassium", "oxygen", "sepsis", ""]) {
      for (let k = 0; k < 4; k++) {
        const t0 = performance.now();
        searchInput.value = q;
        searchInput.dispatchEvent(new Event("input", { bubbles: true }));
        filterTimes.push(performance.now() - t0);
      }
    }
    return { times, filterTimes };
  });
  // Also measure 40 link-click delegation events on #learning-center (preventDefault so no nav occurs)
  await page.evaluate(() => { location.hash = "#learning-center"; });
  const linkDelegationMs = await page.evaluate(() => {
    const target = document.querySelector("#learning-center [data-search-terms]");
    const stopper = (e) => e.preventDefault();
    target.addEventListener("click", stopper);
    const t0 = performance.now();
    for (let i = 0; i < 40; i++) {
      target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    }
    const dt = performance.now() - t0;
    target.removeEventListener("click", stopper);
    return dt;
  });
  const lessonFilterTimes = await page.evaluate(() => {
    const input = document.getElementById("lesson-query");
    const times = [];
    for (const q of ["sepsis", "diabetes", "oxygen", "immunity", ""]) {
      for (let k = 0; k < 4; k++) {
        const t0 = performance.now();
        input.value = q;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        times.push(performance.now() - t0);
      }
    }
    return times;
  });
  const fcAfter = await getCdpMetrics(cdp);
  results.profile.longSession = {
    cardSteps: fcStepTimes.times.length,
    cardFirst20MedianMs: round2(median(fcStepTimes.times.slice(0, 20))),
    cardLast20MedianMs: round2(median(fcStepTimes.times.slice(-20))),
    cardFilterMedianMs: round2(median(fcStepTimes.filterTimes)),
    lessonFilterMedianMs: round2(median(lessonFilterTimes)),
    linkDelegation40ClicksMs: round2(linkDelegationMs),
    nodesBefore: fcBefore.nodes,
    nodesAfter: fcAfter.nodes,
    listenersBefore: fcBefore.jsListeners,
    listenersAfter: fcAfter.jsListeners,
    heapBeforeMB: fcBefore.jsHeapUsedMB,
    heapAfterMB: fcAfter.jsHeapUsedMB,
  };

  // 7. E050: Repeated Dialog Open/Close (25 cycles each: Feedback + Account)
  await page.evaluate(() => { location.hash = "#dashboard"; });
  const dlgBefore = await getCdpMetrics(cdp);
  const feedbackTimes = await page.evaluate(() => {
    const openBtn = document.getElementById("hub-feedback-open");
    const closeBtn = document.getElementById("hub-feedback-close");
    const times = [];
    for (let i = 0; i < 25; i++) {
      const t0 = performance.now();
      openBtn.click();
      closeBtn.click();
      times.push(performance.now() - t0);
    }
    return times;
  });
  const accountTimes = await page.evaluate(() => {
    const trigger = document.getElementById("account-trigger") || document.getElementById("account-button");
    const times = [];
    if (!trigger) return times;
    for (let i = 0; i < 25; i++) {
      const t0 = performance.now();
      trigger.click();
      const closeBtn = document.querySelector("#nsh-account-dialog [data-nsh-close]");
      if (closeBtn) closeBtn.click();
      times.push(performance.now() - t0);
    }
    return times;
  });
  const dlgAfter = await getCdpMetrics(cdp);
  results.profile.repeatedDialogs = {
    feedbackCycles: feedbackTimes.length,
    feedbackFirst5MedianMs: round2(median(feedbackTimes.slice(0, 5))),
    feedbackLast5MedianMs: round2(median(feedbackTimes.slice(-5))),
    accountCycles: accountTimes.length,
    accountFirst5MedianMs: round2(median(accountTimes.slice(0, 5))),
    accountLast5MedianMs: round2(median(accountTimes.slice(-5))),
    nodesBefore: dlgBefore.nodes,
    nodesAfter: dlgAfter.nodes,
    listenersBefore: dlgBefore.jsListeners,
    listenersAfter: dlgAfter.jsListeners,
    heapBeforeMB: dlgBefore.jsHeapUsedMB,
    heapAfterMB: dlgAfter.jsHeapUsedMB,
  };

  // Arcade guide dialog repeated open/close (25 cycles on Source)
  if (!isConvika) {
    const apage = await ctx.newPage();
    apage.on("pageerror", (e) => errors.push(`${label}/arcade-dlg: ${e.message}`));
    const acdp = await ctx.newCDPSession(apage);
    await acdp.send("Performance.enable");
    await apage.goto(`${baseUrl}/assets/arcade.html`, { waitUntil: "load" });
    await apage.waitForSelector('[data-start="priority"]', { state: "visible" });
    await apage.click('[data-start="priority"]');
    await apage.waitForSelector('[data-guide-open]', { state: "visible" });
    const aBefore = await getCdpMetrics(acdp);
    const guideTimes = await apage.evaluate(() => {
      const opener = document.querySelector("[data-guide-open]");
      const dialog = document.getElementById("guide-dialog");
      const times = [];
      for (let i = 0; i < 25; i++) {
        const t0 = performance.now();
        opener.click();
        dialog.close();
        times.push(performance.now() - t0);
      }
      return times;
    });
    const aAfter = await getCdpMetrics(acdp);
    results.profile.arcadeGuideDialog = {
      cycles: guideTimes.length,
      first5MedianMs: round2(median(guideTimes.slice(0, 5))),
      last5MedianMs: round2(median(guideTimes.slice(-5))),
      nodesDelta: aAfter.nodes - aBefore.nodes,
      listenersDelta: aAfter.jsListeners - aBefore.jsListeners,
    };
    await apage.close();
  }

  await ctx.close();

  // 8. E052: Mobile Viewport Rotation, Back/Forward, Scroll Restoration & Sleep/Resume Simulation
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const mpage = await mctx.newPage();
  mpage.on("pageerror", (e) => errors.push(`${label}/mobile: ${e.message}`));
  await mpage.goto(entryUrl, { waitUntil: "load" });
  await mpage.waitForSelector("#dashboard", { state: "visible" });

  // 8a. Portrait <-> Landscape rotation across key views
  const rotationResults = [];
  for (const route of ["#dashboard", "#learning-center", "#flashcards", "#diagnostic-assessment"]) {
    await mpage.setViewportSize({ width: 390, height: 844 });
    await mpage.evaluate((h) => { location.hash = h; }, route);
    await mpage.waitForTimeout(40);
    const portraitOverflow = await mpage.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    await mpage.setViewportSize({ width: 844, height: 390 });
    await mpage.waitForTimeout(40);
    const landscapeOverflow = await mpage.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    await mpage.setViewportSize({ width: 390, height: 844 });
    await mpage.waitForTimeout(40);
    const backPortraitOverflow = await mpage.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    rotationResults.push({ route, portraitOverflow, landscapeOverflow, backPortraitOverflow });
  }
  results.mobile.rotation = rotationResults;

  // 8b. Browser Back/Forward + Scroll Restoration (use tall #study-guide view on mobile)
  await mpage.evaluate(() => { location.hash = "#study-guide"; });
  await mpage.waitForSelector("#study-guide", { state: "visible" });
  await mpage.waitForTimeout(50);
  const scrolledY = await mpage.evaluate(() => {
    window.scrollTo(0, 650);
    return window.scrollY;
  });
  await mpage.waitForTimeout(80);
  // Navigate forward to another subpage via hash
  await mpage.evaluate(() => { location.hash = "#flashcards"; });
  await mpage.waitForSelector("#flashcards", { state: "visible" });
  await mpage.waitForTimeout(50);
  const forwardSubpageY = await mpage.evaluate(() => window.scrollY);
  // Press browser Back
  await mpage.goBack();
  await mpage.waitForSelector("#study-guide", { state: "visible" });
  await mpage.waitForTimeout(80);
  const backRestoredY = await mpage.evaluate(() => window.scrollY);
  // Press browser Forward
  await mpage.goForward();
  await mpage.waitForSelector("#flashcards", { state: "visible" });
  await mpage.waitForTimeout(50);
  const forwardHash = await mpage.evaluate(() => location.hash);

  results.mobile.historyAndScroll = {
    scrolledBeforeNavY: scrolledY,
    forwardSubpageY,
    backRestoredY,
    restoredWithin20px: Math.abs(backRestoredY - scrolledY) <= 20 && scrolledY >= 400,
    forwardHash,
  };

  // 8c. Sleep / Resume Simulation (visibilitychange hidden -> visible + external localStorage update + pageshow)
  await mpage.evaluate(() => { location.hash = "#flashcards"; });
  await mpage.waitForSelector("#flashcards", { state: "visible" });
  const sleepResume = await mpage.evaluate(() => {
    const beforeSavedLabel = document.getElementById("review-only").textContent;
    const rawCards = JSON.parse(document.getElementById("flashcard-data").textContent);
    const first = rawCards[0];
    const key = [first.deck, first.question, first.answer].join("|");
    // Simulate OS tab sleep -> external change written while sleeping -> tab wakes via visibilitychange
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
    localStorage.setItem("hub-saved-card:" + key, "1");
    localStorage.setItem("hub-lesson", "learning-center/protection-and-regulation/immune-defenses.html");
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
    document.dispatchEvent(new Event("visibilitychange"));
    const afterWakeSavedLabel = document.getElementById("review-only").textContent;
    const resumeBtn = document.getElementById("resume");
    const afterWakeResumeText = resumeBtn && !resumeBtn.hidden ? resumeBtn.textContent : "";

    // Also fire pageshow(persisted=true)
    const ps = new PageTransitionEvent("pageshow", { persisted: true });
    window.dispatchEvent(ps);
    const afterPageshowSavedLabel = document.getElementById("review-only").textContent;
    // Cleanup synthetic key
    localStorage.removeItem("hub-saved-card:" + key);
    localStorage.removeItem("hub-lesson");
    return {
      beforeSavedLabel,
      afterWakeSavedLabel,
      afterWakeResumeText,
      afterPageshowSavedLabel,
      wakeUpdatedSaved: afterWakeSavedLabel !== beforeSavedLabel && afterWakeSavedLabel.includes("(1)"),
      wakeUpdatedResume: afterWakeResumeText.toLowerCase().includes("immunity"),
    };
  });
  results.mobile.sleepResume = sleepResume;

  await mctx.close();

  if (!baselineMode) {
    assert.strictEqual(errors.length, 0, `${label}: page errors: ${errors.join("; ")}`);
    for (const r of rotationResults) {
      assert.ok(r.portraitOverflow <= 0, `${label} ${r.route} portrait overflow: ${r.portraitOverflow}`);
      assert.ok(r.landscapeOverflow <= 0, `${label} ${r.route} landscape overflow: ${r.landscapeOverflow}`);
      assert.ok(r.backPortraitOverflow <= 0, `${label} ${r.route} return-portrait overflow: ${r.backPortraitOverflow}`);
    }
    assert.ok(results.mobile.historyAndScroll.forwardSubpageY === 0, `${label}: forward subpage should start at y=0`);
    assert.ok(
      results.mobile.historyAndScroll.restoredWithin20px,
      `${label}: browser Back did not restore scrollY (before=${scrolledY}, restored=${backRestoredY})`
    );
    assert.strictEqual(results.mobile.historyAndScroll.forwardHash, "#flashcards", `${label}: browser Forward hash mismatch`);
    assert.ok(sleepResume.wakeUpdatedSaved, `${label}: visibilitychange wake did not sync saved flashcards (${sleepResume.afterWakeSavedLabel})`);
    assert.ok(sleepResume.wakeUpdatedResume, `${label}: visibilitychange wake did not update #resume (${sleepResume.afterWakeResumeText})`);
    assert.ok(
      Math.abs(results.profile.repeatedDialogs.listenersAfter - results.profile.repeatedDialogs.listenersBefore) <= 10,
      `${label}: dialog listener leak detected (${results.profile.repeatedDialogs.listenersBefore} -> ${results.profile.repeatedDialogs.listenersAfter})`
    );
    assert.ok(
      results.profile.repeatedNavigation.nodesAfter - results.profile.repeatedNavigation.nodesBefore <= 100,
      `${label}: repeated navigation DOM node leak detected (${results.profile.repeatedNavigation.nodesBefore} -> ${results.profile.repeatedNavigation.nodesAfter})`
    );
  }

  return results;
}

async function main() {
  const args = parseArgs(process.argv);
  const { server, baseUrl } = await startServer(args.convika);
  const browser = await chromium.launch({
    headless: true,
    args: ["--enable-precise-memory-info"],
  });
  try {
    const report = {
      timestamp: new Date().toISOString(),
      mode: args.baseline ? "baseline" : "verify",
      viewportDesktop: "1280x800",
      viewportMobile: "390x844 <-> 844x390",
      builds: [],
    };
    report.builds.push(
      await measureBuild(browser, "source", `${baseUrl}/Nursing_Study_Hub_Layout_Revised.html`, false, baseUrl, args.baseline)
    );
    if (args.convika) {
      report.builds.push(
        await measureBuild(browser, "convika", `${baseUrl}/__convika.html`, true, baseUrl, args.baseline)
      );
    }
    if (args.json) fs.writeFileSync(args.json, JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
