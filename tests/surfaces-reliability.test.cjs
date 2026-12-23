const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");

test("standalone learning-center pages do not render an inert #account-trigger button", () => {
  const lcDir = path.join(ROOT, "learning-center");
  const files = fs.readdirSync(lcDir, { recursive: true })
    .filter(f => f.endsWith(".html"))
    .map(f => path.join(lcDir, f));
  assert(files.length >= 74, `Expected at least 74 Learning Center HTML files, found ${files.length}`);
  const offending = [];
  for (const file of files) {
    const html = fs.readFileSync(file, "utf8");
    if (html.includes('id="account-trigger"')) {
      offending.push(path.relative(ROOT, file));
    }
  }
  assert.deepEqual(offending, [], `Standalone Learning Center pages must not include inert #account-trigger: ${offending.join(", ")}`);
});

test("arcade.html resumes single-mode games after practiced rounds and updates progress bar", () => {
  const html = fs.readFileSync(path.join(ROOT, "assets", "arcade.html"), "utf8");
  assert.match(html, /const done=queue\.filter\(round=>practiced\.has\(round\.key\)\);/, "practiced rounds partition present");
  assert.match(html, /position=done\.length;/, "single-mode session resumes at first unpracticed round");
  assert.match(html, /const barDone=Math\.min\(queue\.length,\s*position\+\(state\.done\?1:0\)\);/, "progressbar reflects resumed position");
});

test("convika/build.py includes iframe health check and swipe-back recovery", () => {
  const py = fs.readFileSync(path.join(ROOT, "convika", "build.py"), "utf8");
  assert.match(py, /function isArcadeFrameHealthy\(\)/, "isArcadeFrameHealthy helper present");
  assert.match(py, /function mountArcadeFrame\(\)/, "mountArcadeFrame helper present");
  assert.match(py, /fresh\.srcdoc = arcadeHtmlCache;/, "srcdoc set before DOM insertion");
  assert.match(py, /window\.NSHAccountUI\?\.attachArcadeFrame\(arcadeFrame\);/, "remounted iframe re-attaches account bridge");
});
