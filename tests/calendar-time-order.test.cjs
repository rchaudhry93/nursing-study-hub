const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("calendar ordering respects start time, explicit meridiem and shared ranges", () => {
  const source = fs.readFileSync(path.join(__dirname, "../assets/calendar.js"), "utf8");
  const helper = source.match(/function startMinutes\(item\) \{[\s\S]*?\n  \}/)[0];
  const startMinutes = new Function(helper + "\nreturn startMinutes;")();
  for (const [summary, expected] of [
    ["All-day clinical orientation.", -1],
    ["Due at midnight.", 0],
    ["9–10 a.m.", 540],
    ["9:00–12:00 p.m.", 540],
    ["10:00–1:00 p.m.", 600],
    ["11:00 a.m.–1:20 p.m.", 660],
    ["Due at noon.", 720],
    ["12:30–2:00 p.m.", 750],
    ["1:30–2:00 p.m.", 810],
    ["11:00 p.m.–1:20 a.m.", 1380],
    ["No specific clock time listed.", 1440],
  ]) {
    assert.equal(startMinutes({summary}), expected, summary);
  }
});
