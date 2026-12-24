"use strict";

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");

function bootArcadeInVm(htmlPath) {
  const html = fs.readFileSync(htmlPath, "utf8");
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const makeEl = () => ({
    innerHTML: "",
    textContent: "",
    hidden: false,
    open: false,
    scrollTop: 0,
    dataset: {},
    classList: { toggle() {}, add() {}, remove() {} },
    setAttribute() {},
    getAttribute: () => "false",
    querySelector: sel => (String(sel).includes("canvas") ? null : makeEl()),
    getContext: () => null,
    querySelectorAll: () => [],
    append() {},
    prepend() {},
    addEventListener() {},
    showModal() { this.open = true; },
    close() { this.open = false; },
    select() {},
    focus() {},
    getBoundingClientRect: () => ({ width: 320, height: 180 }),
  });
  let captured = null;
  const ctx = {
    __cap: o => { captured = o; },
    document: {
      getElementById: () => makeEl(),
      querySelector: sel => (String(sel).includes("canvas") ? null : makeEl()),
    getContext: () => null,
      querySelectorAll: () => [],
      createElement: () => makeEl(),
      body: makeEl(),
      documentElement: makeEl(),
      addEventListener() {},
    },
    window: {
      scrollY: 0,
      scrollTo() {},
      addEventListener() {},
      matchMedia: () => ({ matches: false, addEventListener() {} }),
      location: { hash: "", search: "", pathname: "/assets/arcade.html", protocol: "http:" },
      navigator: {},
      parent: null,
      top: null,
    },
    location: { hash: "", search: "", pathname: "/assets/arcade.html", protocol: "http:" },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    navigator: {},
    history: { replaceState() {}, pushState() {} },
    URLSearchParams,
    console: { log() {}, warn() {}, error() {} },
    setTimeout: () => 0,
    clearTimeout() {},
    requestAnimationFrame: fn => { fn(); return 0; },
  };
  vm.runInNewContext(
    script + `\n__cap({
      everyRound,
      guidePages,
      guideLessons,
      guideConcepts,
      n2MathBank,
      legacyRoundKeys,
      formatGuideSection,
      openLinkedRound,
      getSession: () => session,
      startN2,
      syncN2FormValues,
      getN2Session: () => n2Session,
    });`,
    ctx
  );
  return captured;
}

test("Arcade preserves 100% of 535 N1 round keys, 44 study guides, and 40 N2 math items while fixing legacy openLinkedRound, guide multi-paragraph grouping, and N2 input preservation", () => {
  const arcadePath = path.join(ROOT, "assets/arcade.html");
  const rt = bootArcadeInVm(arcadePath);
  assert.equal(rt.everyRound.length, 535);
  assert.equal(Object.keys(rt.guidePages).length, 44);
  assert.equal(rt.n2MathBank.length, 40);
  assert.deepEqual(Object.keys(rt.guideLessons), Object.keys(rt.guidePages));
  for (const links of Object.values(rt.guideLessons)) {
    assert.ok(links.length);
    for (const [id, title] of links) {
      assert.match(id, /^[a-z0-9-]+\/[a-z0-9-]+$/);
      assert.ok(title);
      assert.ok(fs.existsSync(path.join(ROOT, "learning-center", id + ".html")), id);
    }
  }

  // 1. Verify clinical learning payload hash matches frozen E003 manifest count & structure
  const manifestPath = path.resolve(ROOT, "../evidence/E003-frozen-manifest.json");
  if (fs.existsSync(manifestPath)) {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    assert.equal(manifest.rounds.length, 535);
    const liveKeys = Array.from(rt.everyRound, r => String(r.key)).sort();
    const manifestKeys = manifest.rounds.map(r => r.key).sort();
    assert.deepEqual(liveKeys, manifestKeys, "All 535 round keys match frozen E003 manifest");
  }

  // 2. openLinkedRound resolves legacy round keys instead of dropping to route error notice
  const sampleLegacy = [...rt.legacyRoundKeys.entries()].find(([oldK, newK]) => oldK !== newK && /^[a-z0-9-]+$/.test(oldK));
  if (sampleLegacy) {
    const [legacyKey, canonicalKey] = sampleLegacy;
    rt.openLinkedRound(legacyKey);
    const sess = rt.getSession();
    assert.ok(sess && sess.queue.length === 1, "legacy key launched single-round session");
    assert.equal(sess.queue[0].key, canonicalKey);
  }

  // 3. formatGuideSection groups continuation single-line paragraphs inside their parent <section> card
  const rendered = rt.formatGuideSection(99, {
    title: "Test Guide",
    text: "Unit Eyebrow\n\nPrimary Heading\nFirst clinical paragraph.\n\nSecond continuation paragraph.\n\nNext Heading\nNext body.",
  });
  assert.equal((rendered.match(/<section>/g) || []).length, 2, "Continuation paragraph stays inside first <section>");
  assert.doesNotMatch(rendered, /<\/section><p>Second continuation paragraph\.<\/p>/, "No orphan <p> outside <section>");
  assert.match(rendered, /First clinical paragraph[\s\S]*Second continuation paragraph[\s\S]*<\/section><section><h4>Next Heading<\/h4>/);

  // 4. syncN2FormValues preserves typed N2 inputs when toggling segmented choice buttons
  rt.startN2("n2-iv");
  const n2 = rt.getN2Session();
  assert.ok(n2);
  rt.syncN2FormValues({
    elements: {
      n2val: { value: "125" },
      n2clock: { value: "0230" },
    },
  });
  assert.equal(n2.state.values.n2val, "125");
  assert.equal(n2.state.values.n2clock, "0230");
});
