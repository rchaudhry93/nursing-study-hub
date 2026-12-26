const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const ROOT = path.join(__dirname, "..");
const PILOT_SCRIPT = path.join(ROOT, "tools", "post-lecture-pilot", "run_pilot.py");
const Engine = require(path.join(ROOT, "assets", "diagnostic-engine.js"));

test("ambiguous lecture packet stops with NEEDS_CLARIFICATION and writes zero staged files", () => {
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "nsh-pilot-ambig-"));
  try {
    const stdout = execFileSync("python3", [
      PILOT_SCRIPT,
      "--meta", "ambiguous-meta.json",
      "--out", outDir,
      "--skip-pdf"
    ], { encoding: "utf8" });
    const res = JSON.parse(stdout);
    assert.equal(res.status, "NEEDS_CLARIFICATION");
    assert.equal(res.stagedFilesWritten, 0);
    assert(Array.isArray(res.proposedUnits) && res.proposedUnits.length >= 2);
    assert.equal(fs.readdirSync(outDir).length, 0, "ambiguous packet must not write staged files");
  } finally {
    fs.rmSync(outDir, { recursive: true, force: true });
  }
});

test("synthetic post-lecture pilot builds repeatable lesson HTML, .apkg, mastery bank scored by diagnostic-engine, and Arcade fixture", () => {
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "nsh-pilot-run-"));
  try {
    const stdout = execFileSync("python3", [
      PILOT_SCRIPT,
      "--out", outDir,
      "--skip-pdf",
      "--verify-repeat"
    ], { encoding: "utf8" });
    const res = JSON.parse(stdout);
    assert.equal(res.status, "OK");
    assert.equal(res.semesterId, "NX");
    assert.equal(res.repeatability?.verified, true, "repeat run must produce identical artifact hashes");

    // Verify lesson HTML compiled with vendored Marked & reasoning disclosures
    const lessonHtml = fs.readFileSync(path.join(outDir, res.artifacts.lessonHtml.path), "utf8");
    assert.match(lessonHtml, /<details class="reasoning"><summary>Show the reasoning<\/summary>/);
    assert.match(lessonHtml, /Widget Flow Calibration and Sensor Checks/);

    // Verify .apkg exists and starts with ZIP header
    const apkgBuf = fs.readFileSync(path.join(outDir, res.artifacts.ankiApkg.path));
    assert.equal(apkgBuf.subarray(0, 2).toString("ascii"), "PK", ".apkg must be a valid ZIP archive");
    assert.equal(res.artifacts.ankiApkg.notes, 3);
    assert.equal(res.artifacts.ankiApkg.cards, 3);

    // Verify mastery bank scores cleanly with the real repo NSHDiagnosticEngine
    const bank = JSON.parse(fs.readFileSync(path.join(outDir, res.artifacts.masteryBankJson.path), "utf8"));
    const order = Engine.buildQuestionOrder(bank, 1);
    assert.equal(order.length, 4);

    // Perfect attempt
    const perfectAnswers = Object.fromEntries(bank.items.map(it => [it.id, it.correctChoiceId]));
    const perfect = Engine.scoreAttempt(bank, perfectAnswers);
    assert.equal(perfect.score, 4);
    assert.equal(perfect.maxScore, 4);
    assert.equal(perfect.safetyMisses, 0);

    // Safety-critical miss
    const unsafeAnswers = { ...perfectAnswers, [bank.items[0].id]: bank.items[0].safetyCriticalChoiceIds[0] };
    const unsafe = Engine.scoreAttempt(bank, unsafeAnswers);
    assert.equal(unsafe.score, 3);
    assert.equal(unsafe.safetyMisses, 1);

    // Verify pending-drive-uploads.json was created outside production drive-links.json
    const pendingDrive = JSON.parse(fs.readFileSync(path.join(outDir, "pending-drive-uploads.json"), "utf8"));
    assert(pendingDrive.length >= 3);
  } finally {
    fs.rmSync(outDir, { recursive: true, force: true });
  }
});
