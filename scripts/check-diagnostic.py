#!/usr/bin/env python3
"""Dependency-free Python verifier for NSH-DIAGNOSTIC-01.

Verifies the 40-item bank against local lesson sources, HTML files, the Convika preview,
and runs the JS scoring/storage/routing checks via Node.js (if present) or macOS JSC.
"""

import json
import re
import shutil
import subprocess
import sys
from collections import Counter
from pathlib import Path

PROJECT = Path(__file__).resolve().parents[1]
BANK_JS = PROJECT / "assets/diagnostic-bank.js"
ENGINE_JS = PROJECT / "assets/diagnostic-engine.js"
FIXTURES_JSON = PROJECT / "fixtures/diagnostic-test-cases.json"
ARCADE_HTML = PROJECT / "assets/arcade.html"
PREVIEW_HTML = PROJECT / "convika/Nursing Study Hub.html"
NODE_TEST = PROJECT / "scripts/check-diagnostic.cjs"
JSC_PATH = Path("/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc")


def load_bank():
    raw = BANK_JS.read_text(encoding="utf-8")
    m = re.search(r"\"use strict\";\s*return\s+(\{[\s\S]*\});\s*\}\);\s*$", raw)
    assert m, "Could not parse bank JSON from assets/diagnostic-bank.js"
    return json.loads(m.group(1).replace("\\/", "/"))


def verify_static_bank_and_targets(bank):
    assert bank["assessmentId"] == "n1-diagnostic"
    assert str(bank["assessmentVersion"]) == "1"
    assert bank["statusLabel"] == "N1 study practice · Not faculty validated"
    assert len(bank["units"]) == 6
    assert len(bank["skills"]) == 20
    assert len(bank["items"]) == 40

    lessons = bank["lessonCatalog"]
    rounds = bank["roundCatalog"]
    assert len(lessons) == 69
    assert len(rounds) == 535

    preview_text = PREVIEW_HTML.read_text(encoding="utf-8") if PREVIEW_HTML.is_file() else ""
    if preview_text:
        assert len(preview_text.encode("utf-8")) < 4_000_000, "convika-preview.html exceeds 4 MB"

    letters = Counter()
    seen_ids = set()
    unit_index_by_id = {u["id"]: i for i, u in enumerate(bank["units"])}

    for item in bank["items"]:
        qid = item["id"]
        assert qid not in seen_ids, f"Duplicate item ID: {qid}"
        seen_ids.add(qid)
        cids = [c["id"] for c in item["choices"]]
        assert len(cids) == 4 and len(set(cids)) == 4, qid
        assert item["correctChoiceId"] in cids, qid
        assert set(item["rationales"].keys()) == set(cids), qid
        for sc in item["safetyCriticalChoiceIds"]:
            assert sc in cids and sc != item["correctChoiceId"], qid

        key_label = next(c["label"] for c in item["choices"] if c["id"] == item["correctChoiceId"])
        letters[key_label] += 1

        src = PROJECT / item["sourceLessonPath"]
        assert src.is_file(), f"Missing source markdown: {item['sourceLessonPath']}"
        assert f"## {item['sourceSectionHeading']}" in src.read_text(encoding="utf-8"), (
            f"Missing section heading {item['sourceSectionHeading']!r} in {item['sourceLessonPath']}"
        )

        lesson = lessons[item["lessonId"]]
        assert (PROJECT / lesson["localHref"]).is_file(), lesson["localHref"]
        if preview_text:
            assert f'id="{lesson["hostedHref"][1:]}"' in preview_text, lesson["hostedHref"]

        rnd = rounds[item["roundKey"]]
        assert rnd["unitIndex"] == unit_index_by_id[item["unitId"]], (qid, item["roundKey"])

    assert letters == {"A": 10, "B": 10, "C": 10, "D": 10}, letters
    print("Static bank & target checks PASSED: 40 items (10A/10B/10C/10D), 69 lessons, 535 rounds.")


def run_js_suite():
    node = shutil.which("node")
    if node:
        res = subprocess.run([node, str(NODE_TEST)], check=False)
        sys.exit(res.returncode)
    if JSC_PATH.is_file():
        harness = r"""
load(arguments[0]);
load(arguments[1]);
const bank = globalThis.NSHDiagnosticBank;
const engine = globalThis.NSHDiagnosticEngine;
const fixtures = JSON.parse(readFile(arguments[2]));
function assert(cond, msg) { if (!cond) throw new Error("FAIL: " + msg); }
function resolveChoice(item, sym) {
  if (sym === "skipped") return undefined;
  if (sym === "correct") return item.correctChoiceId;
  if (sym === "safety-distractor") return item.safetyCriticalChoiceIds[0];
  return item.choices.find(c => c.id !== item.correctChoiceId && !item.safetyCriticalChoiceIds.includes(c.id)).id;
}
function buildRes(c) {
  const out = {};
  for (const it of bank.items) {
    const sym = Object.prototype.hasOwnProperty.call(c.overrides, it.id) ? c.overrides[it.id] : c.default;
    const ch = resolveChoice(it, sym);
    if (ch !== undefined) out[it.id] = ch;
  }
  return out;
}
const order = engine.buildQuestionOrder(bank, 0);
assert(order.length === 40 && new Set(order).size === 40, "order");
for (const c of fixtures.scoringCases) {
  const r = engine.scoreAttempt(bank, buildRes(c), { hosted: false, returnResultId: "res-1" });
  const e = c.expected;
  if (e.submissionBlocked !== undefined) { assert(r.submissionBlocked === e.submissionBlocked, c.name); continue; }
  assert(r.score === e.score && r.incorrect === e.incorrect && r.skipped === e.skipped, c.name);
  if (e.prioritySkills) assert(JSON.stringify(r.prioritySkills.map(s=>s.skillId)) === JSON.stringify(e.prioritySkills), c.name);
  if (e.moreEvidenceNeeded) assert(JSON.stringify(r.moreEvidenceNeeded.map(s=>s.skillId)) === JSON.stringify(e.moreEvidenceNeeded), c.name);
  if (e.moreEvidenceNeededCount !== undefined) assert(r.moreEvidenceNeeded.length === e.moreEvidenceNeededCount, c.name);
  if (e.firstLessonId) assert(r.firstLessonId === e.firstLessonId, c.name);
  if (e.firstRoundKey) assert(r.firstRoundKey === e.firstRoundKey, c.name);
  if (e.maintenancePractice) assert(r.maintenancePractice === true, c.name);
  if (e.firstSkillDeduplicatedSteps) assert(r.prioritySkills[0].practiceSteps.length === e.firstSkillDeduplicatedSteps, c.name);
}
print("JS engine + fixture scoring checks PASSED via JSC (" + fixtures.scoringCases.length + " cases).");
"""
        res = subprocess.run(
            [str(JSC_PATH), "-e", harness, "--", str(BANK_JS), str(ENGINE_JS), str(FIXTURES_JSON)],
            check=False,
        )
        sys.exit(res.returncode)
    print("Note: Neither node nor jsc found in PATH; only Python static bank checks ran.")


def main():
    bank = load_bank()
    verify_static_bank_and_targets(bank)
    run_js_suite()


if __name__ == "__main__":
    main()
