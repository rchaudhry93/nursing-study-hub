"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const reviews = require(path.join(ROOT, "assets", "content-reviews.js"));
const diagBank = require(path.join(ROOT, "assets", "diagnostic-bank.js"));

test("production review store starts truthfully empty (no Neon-granted Claude or human credit)", () => {
  assert.deepEqual(Object.keys(reviews.DOCUMENTED_REVIEWS), []);
  assert.deepEqual(reviews.getEntries("lesson:ron-bio/clinical-judgment"), []);
  assert.deepEqual(reviews.getEntries("diagnostic:clinical-judgment-01"), []);
  assert.deepEqual(reviews.getEntries("arcade:priority-a-change-since-breakfast"), []);
  assert.deepEqual(reviews.getEntries("n2-math:n2-setup-g-to-mg"), []);
  const html = reviews.renderHtml("lesson:ron-bio/clinical-judgment");
  assert.match(html, /No editorial reviews recorded yet\./);
  assert.doesNotMatch(html, /Reviewed by Claude Sonnet/);
  assert.doesNotMatch(html, /<details[^>]*\bopen\b/);
});

test("synthetic test entries render Claude Sonnet format and repeatable multiple reviewers in newest-first order", () => {
  try {
    reviews.setTestEntries({
      "lesson:ron-bio/clinical-judgment": [
        {
          reviewer: "Claude Sonnet",
          evidence: "synthetic fixture",
          date: "2026-12-24",
          role: "Editorial review",
          note: "Verified clinical cues and rationales.",
        },
        {
          reviewer: "Faculty Editor",
          date: "2026-12-26",
          role: "Faculty review",
        },
      ],
      "diagnostic:clinical-judgment-01": [
        {
          reviewer: "Claude Sonnet",
          evidence: "synthetic fixture",
          date: "2026-12-25",
          role: "Synthetic answer hint",
          note: "Synthetic answer note",
        },
      ],
    });

    const lessonHtml = reviews.renderHtml("lesson:ron-bio/clinical-judgment");
    assert.match(lessonHtml, /Reviewed by Faculty Editor · 2026-12-26/);
    assert.match(lessonHtml, /Reviewed by Claude Sonnet · 2026-12-24/);
    assert.ok(
      lessonHtml.indexOf("2026-12-26") < lessonHtml.indexOf("2026-12-24"),
      "multiple dated reviewer entries should render newest date first"
    );
    assert.doesNotMatch(lessonHtml, /<details[^>]*\bopen\b/, "disclosure must remain collapsed by default");

    const diagHtml = reviews.renderHtml("diagnostic:clinical-judgment-01");
    assert.match(diagHtml, /Reviewed by Claude Sonnet · 2026-12-25/);
    assert.match(diagHtml, /Synthetic answer note/);
    const preAnswer = reviews.renderHtml("diagnostic:clinical-judgment-01", { metadataOnly: true });
    assert.match(preAnswer, /Reviewed by Claude Sonnet · 2026-12-25/);
    assert.match(preAnswer, /data-review-metadata-only/);
    assert.doesNotMatch(preAnswer, /Synthetic answer (hint|note)/);
    reviews.setTestEntries({
      "diagnostic:clinical-judgment-01": [{ reviewer: "Claude Sonnet", date: "2026-12-25" }],
    });
    assert.doesNotMatch(reviews.renderHtml("diagnostic:clinical-judgment-01"), /Reviewed by Claude Sonnet/);

    const unreviewedHtml = reviews.renderHtml("arcade:sequence-apply-adpie");
    assert.match(unreviewedHtml, /No editorial reviews recorded yet\./);
    assert.doesNotMatch(unreviewedHtml, /Reviewed by Claude Sonnet/);
  } finally {
    reviews.setTestEntries(null);
  }
  // Confirm clearing test entries restores truthful empty state
  assert.deepEqual(reviews.getEntries("lesson:ron-bio/clinical-judgment"), []);
});

test("HTML escaping prevents XSS in synthetic reviewer fields", () => {
  try {
    reviews.setTestEntries({
      "lesson:ron-bio/clinical-judgment": [
        { reviewer: "<script>alert(1)</script>", date: "2026-12-24", note: '<b>"note"</b>' },
      ],
    });
    const html = reviews.renderHtml("lesson:ron-bio/clinical-judgment");
    assert.doesNotMatch(html, /<script>/);
    assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  } finally {
    reviews.setTestEntries(null);
  }
});

test("pure-JS sha256Hex matches Node crypto SHA-256 and produces canonical flashcard stable IDs", () => {
  const hub = fs.readFileSync(path.join(ROOT, "Nursing_Study_Hub_Layout_Revised.html"), "utf8");
  const cards = JSON.parse(hub.match(/<script[^>]*id="flashcard-data"[^>]*>([\s\S]*?)<\/script>/)[1]);
  assert.equal(cards.length, 1901);
  for (const idx of [0, 1, 250, 1000, 1900]) {
    const card = cards[idx];
    const key = [card.deck, card.question, card.answer].join("|");
    const expected = "flashcard:fc-" + crypto.createHash("sha256").update(key).digest("hex").slice(0, 12);
    assert.equal(reviews.flashcardId(card), expected);
  }
});

test("all 71 in-scope Learning Center lessons include collapsed review history while index/meta pages exclude it", () => {
  const units = [
    "ron-bio",
    "oxygen-circulation",
    "neuromuscular-skeletal-sensory",
    "protection-and-regulation",
    "maternal-newborn-reproduction",
    "ndee",
  ];
  let lessonCount = 0;
  for (const unit of units) {
    const dir = path.join(ROOT, "learning-center", unit);
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".html"))) {
      const slug = `${unit}/${file.slice(0, -5)}`;
      const html = fs.readFileSync(path.join(dir, file), "utf8");
      assert.ok(
        html.includes(`data-review-content-id="lesson:${slug}"`),
        `Missing review history ID on learning-center/${slug}.html`
      );
      assert.ok(html.includes('src="../../assets/content-reviews.js"'));
      assert.doesNotMatch(html, /<details class="nsh-review-history"[^>]*\bopen\b/);
      lessonCount++;
    }
  }
  assert.equal(lessonCount, 69);

  for (const standalone of ["medications", "n2-dosage-math"]) {
    const html = fs.readFileSync(path.join(ROOT, "learning-center", `${standalone}.html`), "utf8");
    assert.ok(html.includes(`data-review-content-id="lesson:${standalone}"`));
    assert.ok(html.includes('src="../assets/content-reviews.js"'));
  }

  for (const excluded of ["index.html", "topic-map.html", "objective-and-source-audit.html"]) {
    const html = fs.readFileSync(path.join(ROOT, "learning-center", excluded), "utf8");
    assert.ok(!html.includes("nsh-review-history"), `Excluded meta page ${excluded} must not render review history`);
  }
});

test("study guides are excluded in Hub (#study-guide) and Arcade (showGuidePage)", () => {
  const hub = fs.readFileSync(path.join(ROOT, "Nursing_Study_Hub_Layout_Revised.html"), "utf8");
  const studyGuideSection = hub.match(/<section[^>]*id="study-guide"[\s\S]*?<\/section>/)[0];
  assert.ok(!studyGuideSection.includes("nsh-review-history"), "Hub #study-guide must exclude review history");

  const arcade = fs.readFileSync(path.join(ROOT, "assets", "arcade.html"), "utf8");
  const showGuideFn = arcade.slice(
    arcade.indexOf("function showGuidePage"),
    arcade.indexOf("function openGuide")
  );
  assert.ok(!showGuideFn.includes("nsh-review-history"), "Arcade showGuidePage must exclude review history");
  assert.ok(!showGuideFn.includes("reviewHistoryMarkup"), "Arcade showGuidePage must not call reviewHistoryMarkup");
});

test("Hub flashcards place review history inside #flashcard-answer to preserve answer concealment", () => {
  const hub = fs.readFileSync(path.join(ROOT, "Nursing_Study_Hub_Layout_Revised.html"), "utf8");
  const answerBlock = hub.match(/<div id="flashcard-answer" hidden>[\s\S]*?<\/div>\s*<\/div>/)[0];
  assert.ok(answerBlock.includes('id="flashcard-review-history"'));
  assert.ok(answerBlock.includes('class="nsh-review-history"'));
  assert.doesNotMatch(answerBlock, /<details[^>]*\bopen\b/);
});
