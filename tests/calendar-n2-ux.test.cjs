const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");

test("calendar.js sorts same-day events chronologically, handles cross-noon ranges and all-day items", () => {
  const src = fs.readFileSync(path.join(ROOT, "assets", "calendar.js"), "utf8");
  const startMatch = src.match(/function startMinutes\(item\)\s*\{[\s\S]*?\n  \}/);
  assert(startMatch, "startMinutes helper must exist in assets/calendar.js");
  const startMinutes = new Function("item", startMatch[0].replace(/^function startMinutes\(item\)\s*\{/, "").replace(/\}\s*$/, ""));

  // Feb 1, 2027 order: 9:00 a.m. Math Exam #2 -> 11:00 a.m. Lecture -> 1:30 p.m. Remediation
  assert.equal(startMinutes({ summary: "9:00–10:00 a.m. · HPB 111." }), 9 * 60);
  assert.equal(startMinutes({ summary: "11:00 a.m.–1:20 p.m. · HPB 109. Curto/Boehm." }), 11 * 60);
  assert.equal(startMinutes({ summary: "1:30–2:00 p.m. · HPB 109. Boehm/Tran." }), 13 * 60 + 30);

  // Cross-noon ranges without explicit start meridiem must remain morning
  assert.equal(startMinutes({ summary: "9:00–12:00 p.m. · Clinical" }), 9 * 60);
  assert.equal(startMinutes({ summary: "10:00–1:00 p.m. · Lab" }), 10 * 60);
  assert.equal(startMinutes({ summary: "1:00–2:00 p.m. · HPB 102/103." }), 13 * 60);

  // All-day events sort before timed events; untimed deadlines sort after timed events
  assert.equal(startMinutes({ summary: "All-day clinical orientation." }), -1);
  assert.equal(startMinutes({ summary: "No specific clock time listed." }), 24 * 60);
  assert.equal(startMinutes({ summary: "Due at noon." }), 12 * 60);
});

test("calendar.js includes lab-group filter, mini-month focus preservation, and missing-resource fallback", () => {
  const src = fs.readFileSync(path.join(ROOT, "assets", "calendar.js"), "utf8");
  assert.match(src, /data-lab-group/, "lab-group filter attribute present");
  assert.match(src, /button\[data-mini-month="\s*'\s*\+\s*offset\s*\+\s*'"\]'\)\?\.focus/, "mini-month arrows restore keyboard focus");
  assert.match(src, /No course files are attached to this calendar item yet/, "missing-resource fallback copy present");
  assert.match(src, /#course-documents/, "fallback links to Course documents");
});

test("arcade.html syncs N2 form values before re-render and uses fieldset/legend for completion day", () => {
  const html = fs.readFileSync(path.join(ROOT, "assets", "arcade.html"), "utf8");
  assert.match(html, /function syncN2FormValues\(form\)/, "syncN2FormValues helper present");
  assert.match(html, /syncN2FormValues\(target\.form\);n2Session\.state\.selectedDay=/, "day toggle syncs typed clock time before re-render");
  assert.match(html, /<fieldset class="n2-fieldset"><legend>Completion day<\/legend>/, "Completion day uses accessible fieldset/legend");
  assert.match(html, /renderN2Play\(false,\s*st\.done \? "\[data-n2-next\]" : "\.n2-status"\)/, "N2 submit restores focus to next action or status");
});
