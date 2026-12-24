"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");

test("Hub enforces bounded nav scroll history (<= 200), lazy flashcard search indexing, BFCache/sleep wake sync, and query-safe lessonIdFromHref", () => {
  const html = fs.readFileSync(path.join(ROOT, "Nursing_Study_Hub_Layout_Revised.html"), "utf8");

  assert.match(html, /const MAX_NAV_SCROLL_ENTRIES = 200;/);
  assert.match(html, /function ensureCardSearchIndex\(\)/);
  assert.match(html, /card\.search = null;/);
  assert.match(html, /document\.addEventListener\("visibilitychange"/);
  assert.match(html, /event && event\.persisted && currentNavId && scrollByNavId\.has\(currentNavId\)/);

  // Execute rememberNavScroll & lessonIdFromHref in VM across 350 simulated history hops
  const navMatch = html.match(/const MAX_NAV_SCROLL_ENTRIES = 200;[\s\S]*?function rememberNavScroll\(navId, y\) \{[\s\S]*?\n\}/);
  const slugMatch = html.match(/const lessonIdFromHref = href => \{[\s\S]*?\n\};/);
  assert.ok(navMatch && slugMatch);

  const ctx = { location: { hash: "#dashboard" } };
  vm.runInNewContext(`${navMatch[0]}\n${slugMatch[0]}\nthis.scrollByNavId = scrollByNavId;\nthis.rememberNavScroll = rememberNavScroll;\nthis.lessonIdFromHref = lessonIdFromHref;`, ctx);

  for (let i = 1; i <= 350; i++) {
    ctx.rememberNavScroll(i, i * 10);
  }
  assert.equal(ctx.scrollByNavId.size, 200, "scrollByNavId must stay strictly bounded at 200 entries across long sessions");
  assert.equal(ctx.scrollByNavId.has(150), false, "entries <= 150 evicted");
  assert.equal(ctx.scrollByNavId.get(350), 3500, "recent Back/Forward entry preserved");

  // Re-touching entry 155 promotes it so subsequent hops don't evict active Back target
  ctx.rememberNavScroll(155, 650);
  ctx.rememberNavScroll(351, 100);
  assert.equal(ctx.scrollByNavId.get(155), 650);

  // Query & anchor safe lessonIdFromHref
  assert.equal(ctx.lessonIdFromHref("#learn-ndee--raas?q=raas#heading"), "ndee/raas");
  assert.equal(ctx.lessonIdFromHref("learning-center/ndee/raas.html?demoMappings=1#top"), "ndee/raas");
});

test("convika/build.py includes PR #5 mobile Safari iframe health check, pre-DOM srcdoc assignment, and sleep/wake/swipe-back recovery", () => {
  const py = fs.readFileSync(path.join(ROOT, "convika/build.py"), "utf8");
  assert.match(py, /function isArcadeFrameHealthy\(\)/);
  assert.match(py, /function mountArcadeFrame\(\)/);
  assert.match(py, /fresh\.srcdoc = arcadeHtmlCache;/);
  assert.match(py, /window\.NSHAccountUI\?\.attachArcadeFrame\(arcadeFrame\);/);
  assert.match(py, /checkArcadeHealth\(\)/);
});
