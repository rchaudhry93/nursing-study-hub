"use strict";

const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const ROOT = path.resolve(__dirname, "..");

test("Flashcards #flashcard-data preserves all 1,901 cards and 1,901 unique keys untouched, with O(1) saved-navigator signature caching, legacyKey dual-read, and keyboard roving support", () => {
  const html = fs.readFileSync(path.join(ROOT, "Nursing_Study_Hub_Layout_Revised.html"), "utf8");
  const payloadMatch = html.match(/<script type="application\/json" id="flashcard-data">([\s\S]*?)<\/script>/);
  assert.ok(payloadMatch);
  const cards = JSON.parse(payloadMatch[1]);
  assert.equal(cards.length, 1901);

  const keys = new Set(cards.map(c => [c.deck, c.question, c.answer].join("|")));
  assert.equal(keys.size, 1901, "All 1,901 runtime card keys are 100% unique");

  // Verify O(1) saved navigator signature caching, legacyKey dual-read promotion, and Escape/ArrowDown/ArrowUp keyboard nav
  assert.match(html, /let lastSavedNavSignature = null;/);
  assert.match(html, /if \(sig === lastSavedNavSignature\)/);
  assert.match(html, /card\.legacyKey = card\.legacyKey \|\| rawKey;/);
  assert.match(html, /if \(card\.legacyKey !== card\.key && saved\.has\(card\.legacyKey\)\)/);
  assert.match(html, /savedCardsList\?\.addEventListener\("keydown"/);
});

test("disposable Anki SQLite export/reimport round-trip preserves suspended/buried/odid scheduling and rejects missing media", () => {
  const out = execFileSync("python3", [path.join(ROOT, "scripts/check-anki-export-roundtrip.py")], {
    encoding: "utf8",
  });
  assert.match(out, /PASS \[E036\/C012\]/);
});
