#!/usr/bin/env python3
"""
NSH-VACATION-01 · Workstream 5 Post-Lecture Workflow Pilot

Proves an end-to-end, semester-neutral, repeatable post-lecture workflow on one
synthetic lecture packet (dummy non-clinical content) while keeping all test
artifacts strictly outside the student-facing Hub library.

Stages:
  1. Deterministic intake, path confinement, ambiguity stop-gate (NEEDS_CLARIFICATION),
     SHA-256 hashing, repeatable placement, class-packet.json + pending-drive-uploads.json.
  2. Buildable Learning Center Markdown lesson -> HTML (via repo vendored Marked) + PDF
     (via headless Chrome --print-to-pdf when available).
  3. Authoritative reviewed card records -> valid Anki .apkg (pure stdlib sqlite3+zipfile)
     + Hub #flashcard-data JSON compatibility check (via convika/export_anki.py CardText).
  4. Playable mastery bank JSON (exact assets/diagnostic-bank.js schema, scored by
     assets/diagnostic-engine.js) + Arcade priority/recall fixture + standalone playable HTML.
"""

import argparse
import hashlib
import importlib.util
import json
import os
import re
import shutil
import sqlite3
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

PILOT_DIR = Path(__file__).resolve().parent
REPO_ROOT = PILOT_DIR.parents[1]
DEFAULT_CONFIG = PILOT_DIR / "course-config.example.json"
DEFAULT_PACKET = PILOT_DIR / "fixtures" / "synthetic-lecture-packet"
DEFAULT_CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_file(path: Path) -> str:
    return sha256_bytes(path.read_bytes())


def safe_resolve_under(base: Path, rel: str) -> Path:
    base_resolved = base.resolve()
    candidate = (base_resolved / rel).resolve()
    try:
        candidate.relative_to(base_resolved)
    except ValueError as exc:
        raise ValueError(f"Path traversal blocked: {rel!r} escapes {base_resolved}") from exc
    if not candidate.is_file():
        raise FileNotFoundError(f"Missing packet file: {candidate}")
    return candidate


def deterministic_int_id(seed_text: str, digits: int = 13) -> int:
    digest = int(hashlib.sha256(seed_text.encode("utf-8")).hexdigest()[:12], 16)
    base = 10 ** (digits - 1)
    return base + (digest % (9 * base))


def deterministic_guid(seed_text: str) -> str:
    alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
    val = int(hashlib.sha256(seed_text.encode("utf-8")).hexdigest()[:16], 16)
    out = []
    for _ in range(10):
        val, rem = divmod(val, len(alphabet))
        out.append(alphabet[rem])
    return "".join(out)


def load_export_anki_plain():
    spec = importlib.util.spec_from_file_location("export_anki", REPO_ROOT / "convika" / "export_anki.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.plain


def build_apkg(cards: list, deck_name: str, apkg_path: Path) -> dict:
    """Create a deterministic standard Anki2 .apkg (collection.anki2 + media) using pure stdlib."""
    apkg_path.parent.mkdir(parents=True, exist_ok=True)
    deck_id = deterministic_int_id(f"deck:{deck_name}")
    model_id = deterministic_int_id("model:nsh-pilot-basic-v1")
    fixed_ts = 1768435200  # 2026-01-15T00:00:00Z deterministic timestamp

    models = {
        str(model_id): {
            "id": model_id,
            "name": "NSH Pilot Basic",
            "type": 0,
            "mod": fixed_ts,
            "usn": 0,
            "sortf": 0,
            "did": deck_id,
            "tmpls": [
                {
                    "name": "Card 1",
                    "ord": 0,
                    "qfmt": "{{Question}}",
                    "afmt": "{{FrontSide}}<hr id=answer>{{Answer}}<br><small>{{Source}}</small>",
                    "bqfmt": "",
                    "bafmt": "",
                    "did": None,
                }
            ],
            "flds": [
                {"name": "Question", "ord": 0, "sticky": False, "rtl": False, "font": "Arial", "size": 20},
                {"name": "Answer", "ord": 1, "sticky": False, "rtl": False, "font": "Arial", "size": 20},
                {"name": "Source", "ord": 2, "sticky": False, "rtl": False, "font": "Arial", "size": 14},
            ],
            "css": ".card { font-family: system-ui, sans-serif; font-size: 18px; }",
            "latexPre": "",
            "latexPost": "",
            "tags": [],
            "vers": [],
        }
    }
    decks = {
        "1": {"id": 1, "name": "Default", "mod": fixed_ts, "usn": 0, "lrnToday": [0, 0], "revToday": [0, 0], "newToday": [0, 0], "timeToday": [0, 0], "collapsed": False, "desc": "", "dyn": 0, "conf": 1},
        str(deck_id): {"id": deck_id, "name": deck_name, "mod": fixed_ts, "usn": 0, "lrnToday": [0, 0], "revToday": [0, 0], "newToday": [0, 0], "timeToday": [0, 0], "collapsed": False, "desc": "Synthetic pilot deck", "dyn": 0, "conf": 1},
    }
    dconf = {
        "1": {"id": 1, "name": "Default", "mod": 0, "usn": 0, "maxTaken": 60, "autoplay": True, "timer": 0, "replayq": True, "new": {"delays": [1, 10], "ints": [1, 4, 7], "initialFactor": 2500, "order": 1, "perDay": 20}, "rev": {"perDay": 200, "ease4": 1.3, "fuzz": 0.05, "minSpace": 1, "ivlFct": 1, "maxIvl": 36500}, "lapse": {"delays": [10], "mult": 0, "minInt": 1, "leechFails": 8, "leechAction": 0}}
    }
    conf = {"activeDecks": [deck_id], "curDeck": deck_id, "newSpread": 0, "collapseTime": 1200, "timeLim": 0, "estTimes": True, "dueCounts": True, "curModel": str(model_id), "nextPos": len(cards) + 1, "sortType": "noteFld", "sortBackwards": False, "addToCur": True}

    with tempfile.TemporaryDirectory() as tmp:
        db_path = Path(tmp) / "collection.anki2"
        conn = sqlite3.connect(db_path)
        conn.executescript("""
            CREATE TABLE col (
                id integer primary key, crt integer not null, mod integer not null,
                scm integer not null, ver integer not null, dty integer not null,
                usn integer not null, ls integer not null, conf text not null,
                models text not null, decks text not null, dconf text not null, tags text not null
            );
            CREATE TABLE notes (
                id integer primary key, guid text not null, mid integer not null,
                mod integer not null, usn integer not null, tags text not null,
                flds text not null, sfld text not null, csum integer not null,
                flags integer not null, data text not null
            );
            CREATE TABLE cards (
                id integer primary key, nid integer not null, did integer not null,
                ord integer not null, mod integer not null, usn integer not null,
                type integer not null, queue integer not null, due integer not null,
                ivl integer not null, factor integer not null, reps integer not null,
                lapses integer not null, left integer not null, odue integer not null,
                odid integer not null, flags integer not null, data text not null
            );
            CREATE TABLE revlog (
                id integer primary key, cid integer not null, usn integer not null,
                ease integer not null, ivl integer not null, lastIvl integer not null,
                factor integer not null, time integer not null, type integer not null
            );
            CREATE TABLE graves (usn integer not null, oid integer not null, type integer not null);
        """)
        conn.execute(
            "INSERT INTO col VALUES (1, ?, ?, ?, 11, 0, 0, 0, ?, ?, ?, ?, '{}')",
            (fixed_ts, fixed_ts, fixed_ts * 1000, json.dumps(conf, sort_keys=True), json.dumps(models, sort_keys=True), json.dumps(decks, sort_keys=True), json.dumps(dconf, sort_keys=True)),
        )
        for idx, card in enumerate(cards, start=1):
            nid = deterministic_int_id(f"note:{card['sourceId']}")
            cid = deterministic_int_id(f"card:{card['sourceId']}:0")
            guid = card["ankiGuid"]
            flds = "\x1f".join([card["question"], card["answer"], card["source"]])
            csum = int(hashlib.sha1(card["question"].encode("utf-8")).hexdigest()[:8], 16)
            tags = " " + " ".join(card.get("tags", [])) + " "
            conn.execute(
                "INSERT INTO notes VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?, 0, '')",
                (nid, guid, model_id, fixed_ts, tags, flds, card["question"], csum),
            )
            conn.execute(
                "INSERT INTO cards VALUES (?, ?, ?, 0, ?, 0, 0, 0, ?, 0, 0, 0, 0, 0, 0, 0, 0, '')",
                (cid, nid, deck_id, fixed_ts, idx),
            )
        conn.commit()
        conn.close()

        # Pack deterministically with fixed ZIP timestamps
        with zipfile.ZipFile(apkg_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
            info_db = zipfile.ZipInfo("collection.anki2", date_time=(2026, 1, 15, 0, 0, 0))
            zf.writestr(info_db, db_path.read_bytes())
            info_media = zipfile.ZipInfo("media", date_time=(2026, 1, 15, 0, 0, 0))
            zf.writestr(info_media, b"{}")

    # Validate round-trip SQLite integrity + convika/export_anki.py plain() field compatibility
    plain = load_export_anki_plain()
    with tempfile.TemporaryDirectory() as verify_tmp:
        with zipfile.ZipFile(apkg_path, "r") as zf:
            names = sorted(zf.namelist())
            assert names == ["collection.anki2", "media"], f"Unexpected .apkg members: {names}"
            zf.extract("collection.anki2", verify_tmp)
        conn = sqlite3.connect(Path(verify_tmp) / "collection.anki2")
        note_count = conn.execute("SELECT COUNT(*) FROM notes").fetchone()[0]
        card_count = conn.execute("SELECT COUNT(*) FROM cards").fetchone()[0]
        rows = conn.execute("SELECT guid, flds FROM notes ORDER BY id").fetchall()
        conn.close()
        assert note_count == len(cards) and card_count == len(cards)
        for guid, flds in rows:
            parts = flds.split("\x1f")
            assert len(parts) == 3
            assert plain(parts[0]) and plain(parts[1])

    return {
        "apkgPath": str(apkg_path),
        "bytes": apkg_path.stat().st_size,
        "sha256": sha256_file(apkg_path),
        "notes": len(cards),
        "cards": len(cards),
        "deckId": deck_id,
        "modelId": model_id,
    }


def render_pdf(html_path: Path, pdf_path: Path) -> dict:
    chrome = os.environ.get("CHROME_BIN") or (DEFAULT_CHROME if Path(DEFAULT_CHROME).is_file() else shutil.which("chromium") or shutil.which("google-chrome"))
    if not chrome:
        return {"status": "skipped", "reason": "No headless Chrome/Chromium binary found"}
    pdf_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        chrome,
        "--headless=new",
        "--disable-gpu",
        "--no-pdf-header-footer",
        f"--print-to-pdf={pdf_path}",
        html_path.resolve().as_uri(),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
    if proc.returncode != 0 or not pdf_path.is_file():
        return {"status": "failed", "returncode": proc.returncode, "stderr": proc.stderr[-400:]}
    raw = pdf_path.read_bytes()
    if not raw.startswith(b"%PDF-"):
        return {"status": "failed", "reason": "Output does not start with %PDF-"}
    pages = len(re.findall(rb"/Type\s*/Page\b", raw))
    return {
        "status": "ok",
        "renderer": Path(chrome).name,
        "pdfPath": str(pdf_path),
        "bytes": len(raw),
        "pages": pages,
    }


def run_pilot(config_path: Path, packet_dir: Path, meta_name: str, out_dir: Path, skip_pdf: bool = False) -> dict:
    config = json.loads(config_path.read_text(encoding="utf-8"))
    meta = json.loads(safe_resolve_under(packet_dir, meta_name).read_text(encoding="utf-8"))
    units_by_id = {u["id"]: u for u in config["units"]}

    # Stage 1: Ambiguity / Clarification Stop Gate
    unit_id = (meta.get("unitId") or "").strip()
    subheader_id = (meta.get("subheaderId") or "").strip()
    if unit_id not in units_by_id:
        return {
            "status": "NEEDS_CLARIFICATION",
            "reason": f"Unit {unit_id!r} is missing or not in course-config.json",
            "proposedUnits": [{"id": u["id"], "label": u["label"]} for u in config["units"]],
            "stagedFilesWritten": 0,
        }
    unit = units_by_id[unit_id]
    valid_subheaders = {s["id"]: s for s in unit["subheaders"]}
    if subheader_id not in valid_subheaders:
        return {
            "status": "NEEDS_CLARIFICATION",
            "reason": f"Subheader {subheader_id!r} is not defined for unit {unit_id!r}",
            "proposedSubheaders": unit["subheaders"],
            "stagedFilesWritten": 0,
        }

    # Deterministic placement into isolated out_dir
    out_dir = out_dir.resolve()
    res_root = out_dir / config["resourcesRoot"] / unit_id
    lib_root = out_dir / config["libraryRoot"] / unit_id
    cards_root = out_dir / "cards"
    assess_root = out_dir / "assessments"
    arcade_root = out_dir / "arcade"
    for d in (res_root, res_root / "transcripts", res_root / "study-guides", lib_root, cards_root, assess_root, arcade_root):
        d.mkdir(parents=True, exist_ok=True)

    placed_sources = []
    pending_drive = []
    for entry in meta["sourceFiles"]:
        src = safe_resolve_under(packet_dir, entry["path"])
        subdir = entry.get("targetSubdir", "").strip("/")
        dest_dir = (res_root / subdir) if subdir else res_root
        dest_dir.mkdir(parents=True, exist_ok=True)
        dest_name = f"{meta['lectureDate']}_{meta['lessonSlug']}_{src.name}"
        dest = dest_dir / dest_name
        shutil.copyfile(src, dest)
        rel_from_out = dest.relative_to(out_dir).as_posix()
        digest = sha256_file(dest)
        placed_sources.append({
            "role": entry["role"],
            "sourceName": src.name,
            "stagedPath": rel_from_out,
            "sha256": digest,
        })
        pending_drive.append({
            "stagedPath": rel_from_out,
            "unitId": unit_id,
            "subheaderId": subheader_id,
            "sha256": digest,
            "driveAction": "upload-pending-approval",
            "audience": "synthetic-pilot-only",
        })

    # Stage 2: Learning Center Lesson Markdown + HTML + PDF
    slug = meta["lessonSlug"]
    lesson_md_path = lib_root / f"{slug}.md"
    lesson_html_path = out_dir / "rendered-library" / unit_id / f"{slug}.html"
    pdf_path = res_root / "study-guides" / f"{slug}.pdf"

    rel_transcript = os.path.relpath(out_dir / placed_sources[0]["stagedPath"], lesson_md_path.parent).replace(os.sep, "/")
    rel_slides = os.path.relpath(out_dir / placed_sources[1]["stagedPath"], lesson_md_path.parent).replace(os.sep, "/")

    lesson_md = f"""# {meta['title']}

**Search terms:** widget flow, intake patency, optical sensor, cavitation, calibration drift, 60-second reassessment

> **Synthetic pilot fixture.** Dummy non-clinical teaching text used strictly to validate the post-lecture workflow outside the student-facing N1 library.

## Check the physical line before trusting the screen

A demonstration widget reports low flow on its digital gauge while the pump motor hums steadily. Inspecting the physical intake tube first reveals whether fluid can actually enter the pump before recalibrating the optical sensor.

## Gradual drift versus sudden drop

| Pattern | Likely cause | First action |
| --- | --- | --- |
| Gradual 2% drift over a week | Optical sensor drift | Schedule routine calibration |
| Abrupt 40% drop with cavitation noise | Physical intake kink or occlusion | Pause run and inspect intake tube immediately |

## Worked example — clearing a kinked intake tube

During a routine bench test, flow drops abruptly from `110 mL/min` to `64 mL/min` and the pump begins to cavitate. Rather than silencing the alarm or zeroing the optical sensor, the technician pauses the cycle, inspects the intake line, straightens a kinked clamp, restarts the loop, and re-measures output for **60 seconds** to verify flow holds inside `100–120 mL/min`.

## Self-check

Try each synthetic scenario before opening the reasoning.

### 1. What comes before recalibrating the optical sensor?

The output readout drops by 40% over 30 seconds and the pump hums unevenly. Should you recalibrate the sensor or inspect the intake tube first?

### Show the reasoning

Inspect the physical intake tube first. An abrupt drop with cavitation points to mechanical restriction rather than slow sensor drift. Silencing the alarm without inspection risks dry-running the pump head.

### 2. How do you confirm the fix worked?

After releasing a pinched intake tube, the digital readout briefly flashes `108 mL/min`. What completes the loop?

### Show the reasoning

Re-measure the output rate over a full **60-second** window (per Slide 4) to confirm sustained flow within the `100–120 mL/min` target band.

## Key terms at a glance

| Term | Meaning |
| --- | --- |
| Intake patency | Unobstructed fluid path from reservoir to pump head |
| Cavitation | Audible vapor-bubble turbulence when pump intake is starved |
| Reassessment window | Timed 60-second output check confirming restored flow |

## Course sources and references

- Synthetic transcript lines `[00:00]`–`[05:20]`. [{placed_sources[0]['sourceName']}]({rel_transcript}).
- Synthetic slides 1–5. [{placed_sources[1]['sourceName']}]({rel_slides}).

**Source note:** Logged synthetic discrepancy (`conflict-01`): Slide 4 uses a 60-second reassessment window while an older handout cited 30 seconds; using 60 seconds pending review.
"""
    lesson_md_path.write_text(lesson_md, encoding="utf-8")

    # Copy hub.css and diagnostic-engine.js into out_dir/assets so staged HTML is self-contained & portable
    staged_assets = out_dir / "assets"
    staged_assets.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(REPO_ROOT / "assets" / "hub.css", staged_assets / "hub.css")
    shutil.copyfile(REPO_ROOT / "assets" / "diagnostic-engine.js", staged_assets / "diagnostic-engine.js")

    node_proc = subprocess.run(
        ["node", str(PILOT_DIR / "build_lesson_html.mjs"), str(lesson_md_path), str(lesson_html_path), "../../assets/hub.css"],
        capture_output=True,
        text=True,
        check=True,
    )
    html_info = json.loads(node_proc.stdout.strip())
    pdf_info = {"status": "skipped", "reason": "--skip-pdf"} if skip_pdf else render_pdf(lesson_html_path, pdf_path)
    if pdf_info.get("status") == "ok":
        pending_drive.append({
            "stagedPath": pdf_path.relative_to(out_dir).as_posix(),
            "unitId": unit_id,
            "subheaderId": "study-guides",
            "sha256": sha256_file(pdf_path),
            "driveAction": "upload-pending-approval",
            "audience": "synthetic-pilot-only",
        })

    # Stage 3: Reviewed Source Cards -> Anki .apkg + Hub-compatible JSON
    deck_full = f"{unit['ankiDeckRoot']}::{unit['ankiDeckLeaf']}"
    source_cards = [
        {
            "sourceId": f"{meta['lectureId']}:card-01",
            "ankiGuid": deterministic_guid(f"{meta['lectureId']}:card-01"),
            "deck": unit["ankiDeckLeaf"],
            "topic": unit["label"],
            "question": "A synthetic widget shows an abrupt 40% flow drop with cavitation. What should be checked before recalibrating the optical sensor?",
            "answer": "Pause the run and inspect the physical intake tube for kinks or obstruction.",
            "explanation": "Sudden flow loss with cavitation points to intake restriction; recalibrating the sensor first leaves the pump starved.",
            "source": f"{meta['title']} · Slide 2–3",
            "priority": "Pilot",
            "tags": ["synthetic_pilot", unit_id.replace("-", "_")],
        },
        {
            "sourceId": f"{meta['lectureId']}:card-02",
            "ankiGuid": deterministic_guid(f"{meta['lectureId']}:card-02"),
            "deck": unit["ankiDeckLeaf"],
            "topic": unit["label"],
            "question": "How does gradual 2% weekly readout drift differ in urgency from an abrupt 40% flow drop?",
            "answer": "Gradual 2% drift warrants routine calibration, whereas an abrupt 40% drop with cavitation requires immediate pause and line inspection.",
            "explanation": "Rate of change and accompanying mechanical cues separate routine drift from acute obstruction.",
            "source": f"{meta['title']} · Slide 3",
            "priority": "Pilot",
            "tags": ["synthetic_pilot", unit_id.replace("-", "_")],
        },
        {
            "sourceId": f"{meta['lectureId']}:card-03",
            "ankiGuid": deterministic_guid(f"{meta['lectureId']}:card-03"),
            "deck": unit["ankiDeckLeaf"],
            "topic": unit["label"],
            "question": "After straightening a kinked intake tube in the synthetic widget exercise, how do you verify the intervention worked?",
            "answer": "Re-measure output rate for 60 seconds and confirm it stays within 100–120 mL/min.",
            "explanation": "A brief normal flash does not confirm sustained flow; the 60-second check verifies stability.",
            "source": f"{meta['title']} · Slide 4",
            "priority": "Pilot",
            "tags": ["synthetic_pilot", unit_id.replace("-", "_")],
        },
    ]
    cards_json_path = cards_root / "cards.json"
    cards_json_path.write_text(json.dumps(source_cards, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    # Hub #flashcard-data compatible payload (escaping '<' as '\u003c')
    hub_cards = [
        {k: c[k] for k in ("question", "answer", "deck", "topic", "source", "priority", "explanation")}
        for c in source_cards
    ]
    hub_cards_path = cards_root / "hub-flashcard-delta.json"
    hub_cards_path.write_text(
        json.dumps(hub_cards, indent=2, ensure_ascii=False).replace("<", "\\u003c") + "\n",
        encoding="utf-8",
    )
    apkg_info = build_apkg(source_cards, deck_full, cards_root / f"{slug}.apkg")

    # Stage 4: Playable Mastery Bank (assets/diagnostic-bank.js schema) + Arcade Fixture
    lesson_id = f"{unit_id}/{slug}"
    round_key = f"priority-{slug}-triage"
    assessment_id = f"{config['semesterId'].lower()}-lesson-{slug}"
    mastery_bank = {
        "assessmentId": assessment_id,
        "assessmentVersion": "1.0.0-pilot",
        "bankVersion": "1.0.0-pilot",
        "scoringVersion": "1.0.0",
        "statusLabel": "Synthetic Pilot Mastery Check · Dummy Content",
        "units": [
            {
                "id": unit_id,
                "label": unit["label"],
                "shortLabel": unit["shortLabel"],
                "localHref": f"#{unit_id}",
                "hostedHref": f"#{unit_id}",
                "arcadeUnitIndex": unit["arcadeUnitIndex"],
            }
        ],
        "skills": [
            {
                "id": "intake-triage",
                "label": "Physical line inspection before sensor reset",
                "unitId": unit_id,
                "blueprintIndex": 0,
                "slotIds": [f"{slug}-01", f"{slug}-02"],
            },
            {
                "id": "reassessment-loop",
                "label": "Reassessment after clearing obstruction",
                "unitId": unit_id,
                "blueprintIndex": 1,
                "slotIds": [f"{slug}-03", f"{slug}-04"],
            },
        ],
        "items": [
            {
                "id": f"{slug}-01",
                "bankVersion": "1.0.0-pilot",
                "skillId": "intake-triage",
                "unitId": unit_id,
                "subskillLabel": "Prioritizing physical inspection",
                "objective": "Distinguish physical intake obstruction from sensor drift.",
                "stem": "Flow drops abruptly by 40% and the pump cavitates. What is the first action?",
                "choices": [
                    {"id": f"{slug}-01-a", "label": "A", "text": "Pause the run and inspect the physical intake tube."},
                    {"id": f"{slug}-01-b", "label": "B", "text": "Silence the low-flow alarm and continue running."},
                    {"id": f"{slug}-01-c", "label": "C", "text": "Recalibrate the optical sensor to match the lower value."},
                    {"id": f"{slug}-01-d", "label": "D", "text": "Schedule routine maintenance for next week."},
                ],
                "correctChoiceId": f"{slug}-01-a",
                "safetyCriticalChoiceIds": [f"{slug}-01-b"],
                "safetyRationale": "Silencing a low-flow alarm without inspecting the tube risks dry-running the pump head.",
                "rationales": {
                    f"{slug}-01-a": "Inspecting the intake tube directly addresses the mechanical obstruction causing cavitation.",
                    f"{slug}-01-b": "Silencing the alarm ignores an active obstruction and risks pump damage.",
                    f"{slug}-01-c": "Sensor recalibration does not clear a physical kink.",
                    f"{slug}-01-d": "Waiting a week is only for minor gradual drift, not abrupt 40% loss.",
                },
                "sourceLessonPath": lesson_md_path.relative_to(out_dir).as_posix(),
                "sourceSectionHeading": "Gradual drift versus sudden drop",
                "lessonId": lesson_id,
                "roundKey": round_key,
                "studyCuePrompt": "Compare gradual 2% drift with abrupt 40% flow loss.",
                "reviewStatus": "Synthetic pilot fixture",
                "reviewNotes": "Dummy non-clinical pilot item.",
            },
            {
                "id": f"{slug}-02",
                "bankVersion": "1.0.0-pilot",
                "skillId": "intake-triage",
                "unitId": unit_id,
                "subskillLabel": "Recognizing routine drift",
                "objective": "Match gradual drift cues to scheduled calibration.",
                "stem": "Over seven days the optical sensor drifts down by 2% with smooth pump sound and patent tubing. Which action fits?",
                "choices": [
                    {"id": f"{slug}-02-a", "label": "A", "text": "Emergency shutdown and replace the pump head."},
                    {"id": f"{slug}-02-b", "label": "B", "text": "Schedule routine optical sensor recalibration."},
                    {"id": f"{slug}-02-c", "label": "C", "text": "Silence all alarms permanently."},
                    {"id": f"{slug}-02-d", "label": "D", "text": "Ignore the drift because it is under 5%."},
                ],
                "correctChoiceId": f"{slug}-02-b",
                "safetyCriticalChoiceIds": [],
                "safetyRationale": "",
                "rationales": {
                    f"{slug}-02-a": "No acute obstruction or cavitation is present.",
                    f"{slug}-02-b": "Gradual 2% drift with patent tubing matches scheduled recalibration.",
                    f"{slug}-02-c": "Disabling alarms removes safety monitoring.",
                    f"{slug}-02-d": "Drift should still be corrected during scheduled calibration.",
                },
                "sourceLessonPath": lesson_md_path.relative_to(out_dir).as_posix(),
                "sourceSectionHeading": "Gradual drift versus sudden drop",
                "lessonId": lesson_id,
                "roundKey": round_key,
                "studyCuePrompt": "What separates drift from obstruction?",
                "reviewStatus": "Synthetic pilot fixture",
                "reviewNotes": "Dummy non-clinical pilot item.",
            },
            {
                "id": f"{slug}-03",
                "bankVersion": "1.0.0-pilot",
                "skillId": "reassessment-loop",
                "unitId": unit_id,
                "subskillLabel": "Confirming restored flow",
                "objective": "Verify restored flow with a 60-second reassessment.",
                "stem": "You release a kinked intake tube and restart the widget. How do you verify recovery?",
                "choices": [
                    {"id": f"{slug}-03-a", "label": "A", "text": "Glance at a single 1-second digital flash."},
                    {"id": f"{slug}-03-b", "label": "B", "text": "Turn off the optical sensor to save power."},
                    {"id": f"{slug}-03-c", "label": "C", "text": "Re-measure output for 60 seconds within 100–120 mL/min."},
                    {"id": f"{slug}-03-d", "label": "D", "text": "Record the earlier low flow and move on."},
                ],
                "correctChoiceId": f"{slug}-03-c",
                "safetyCriticalChoiceIds": [],
                "safetyRationale": "",
                "rationales": {
                    f"{slug}-03-a": "A single instant readout does not confirm sustained flow.",
                    f"{slug}-03-b": "Disabling monitoring prevents detecting recurrence.",
                    f"{slug}-03-c": "Slide 4 specifies a 60-second reassessment confirming 100–120 mL/min.",
                    f"{slug}-03-d": "Leaving without reassessing fails to close the loop.",
                },
                "sourceLessonPath": lesson_md_path.relative_to(out_dir).as_posix(),
                "sourceSectionHeading": "Worked example — clearing a kinked intake tube",
                "lessonId": lesson_id,
                "roundKey": round_key,
                "studyCuePrompt": "Why measure for 60 seconds?",
                "reviewStatus": "Synthetic pilot fixture",
                "reviewNotes": "Dummy non-clinical pilot item.",
            },
            {
                "id": f"{slug}-04",
                "bankVersion": "1.0.0-pilot",
                "skillId": "reassessment-loop",
                "unitId": unit_id,
                "subskillLabel": "Handling persistent low flow",
                "objective": "Escalate when reassessment stays below target.",
                "stem": "After straightening a visible kink, the 60-second reassessment still measures 72 mL/min. What should you do next?",
                "choices": [
                    {"id": f"{slug}-04-a", "label": "A", "text": "Assume the flow will self-correct overnight."},
                    {"id": f"{slug}-04-b", "label": "B", "text": "Edit the target band to 70 mL/min."},
                    {"id": f"{slug}-04-c", "label": "C", "text": "Mute the low-flow buzzer."},
                    {"id": f"{slug}-04-d", "label": "D", "text": "Pause again and inspect the remaining intake path and reservoir level."},
                ],
                "correctChoiceId": f"{slug}-04-d",
                "safetyCriticalChoiceIds": [f"{slug}-04-c"],
                "safetyRationale": "Muting the buzzer while output remains below target hides an unresolved obstruction.",
                "rationales": {
                    f"{slug}-04-a": "Persistent sub-target flow indicates an unresolved cause.",
                    f"{slug}-04-b": "Lowering the target masks the problem.",
                    f"{slug}-04-c": "Muting an active alarm risks dry-running the pump.",
                    f"{slug}-04-d": "Persistent abnormal reassessment triggers a second focused inspection of the full path.",
                },
                "sourceLessonPath": lesson_md_path.relative_to(out_dir).as_posix(),
                "sourceSectionHeading": "Worked example — clearing a kinked intake tube",
                "lessonId": lesson_id,
                "roundKey": round_key,
                "studyCuePrompt": "What does persistent abnormal reassessment require?",
                "reviewStatus": "Synthetic pilot fixture",
                "reviewNotes": "Dummy non-clinical pilot item.",
            },
        ],
        "maintenancePractice": [{"lessonId": lesson_id, "roundKey": round_key}],
        "lessonCatalog": {
            lesson_id: {
                "title": meta["title"],
                "unitId": unit_id,
                "localHref": lesson_html_path.relative_to(out_dir).as_posix(),
                "hostedHref": f"#learn-{unit_id}--{slug}",
            }
        },
        "roundCatalog": {
            round_key: {
                "mode": "priority",
                "title": "Abrupt flow drop with cavitation",
                "unitId": unit_id,
            }
        },
    }
    mastery_path = assess_root / f"{assessment_id}.json"
    mastery_path.write_text(json.dumps(mastery_bank, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    arcade_fixture = {
        "schema": "nsh-arcade-priority-v1",
        "key": round_key,
        "unitIndex": unit["arcadeUnitIndex"],
        "topic": unit["label"],
        "title": "Abrupt flow drop with cavitation",
        "prompt": "Choose the highest-priority first step when flow drops 40% with cavitation.",
        "choices": [
            "Pause the run and inspect the physical intake tube.",
            "Silence the low-flow alarm and continue.",
            "Recalibrate the optical sensor first.",
            "Schedule routine calibration for next week.",
        ],
        "why": "Check the physical intake line before trusting or resetting the optical sensor, then verify output for 60 seconds.",
    }
    arcade_json_path = arcade_root / f"{slug}-arcade-fixture.json"
    arcade_json_path.write_text(json.dumps(arcade_fixture, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    # Standalone playable mastery preview powered by the repo's real assets/diagnostic-engine.js
    engine_rel = "../assets/diagnostic-engine.js"
    css_rel = "../assets/hub.css"
    bank_json = json.dumps(mastery_bank, ensure_ascii=False).replace("<", "\\u003c")
    playable_html = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{meta['title']} · Playable Mastery Pilot</title>
<link rel="stylesheet" href="{css_rel}">
</head><body><main class="wrap" style="padding:24px 0 48px">
<p class="eyebrow">Synthetic Post-Lecture Pilot · Isolated Preview</p>
<h1>{meta['title']} — Mastery Check</h1>
<div id="pilot-app" class="panel"></div>
<script src="{engine_rel}"></script>
<script>
const bank = {bank_json};
const app = document.getElementById('pilot-app');
const order = window.NSHDiagnosticEngine.buildQuestionOrder(bank, 1);
const byId = new Map(bank.items.map(i => [i.id, i]));
const answers = {{}};
function render() {{
  app.innerHTML = order.map((id, idx) => {{
    const it = byId.get(id);
    return '<fieldset style="margin:14px 0;padding:12px;border:1px solid var(--line);border-radius:10px">'
      + '<legend><strong>Q' + (idx + 1) + ':</strong> ' + it.stem + '</legend>'
      + it.choices.map(c => '<label style="display:block;margin:6px 0"><input type="radio" name="' + id + '" value="' + c.id + '"> ' + c.label + '. ' + c.text + '</label>').join('')
      + '</fieldset>';
  }}).join('') + '<button type="button" id="pilot-score" class="nsh-btn-primary">Score mastery check</button><div id="pilot-result" role="status" style="margin-top:16px"></div>';
  document.getElementById('pilot-score').addEventListener('click', () => {{
    for (const id of order) {{
      const sel = app.querySelector('input[name="' + id + '"]:checked');
      if (sel) answers[id] = sel.value;
    }}
    const scored = window.NSHDiagnosticEngine.scoreAttempt(bank, answers);
    document.getElementById('pilot-result').innerHTML =
      '<p><strong>Score:</strong> ' + scored.score + ' / ' + scored.maxScore + ' (' + scored.percent + '%)</p>'
      + '<p><strong>Safety misses:</strong> ' + scored.safetyMisses + '</p>';
  }});
}}
render();
</script></main></body></html>
"""
    playable_html_path = arcade_root / "playable-mastery-preview.html"
    playable_html_path.write_text(playable_html, encoding="utf-8")

    # Emit class-packet.json & pending-drive-uploads.json
    packet_manifest = {
        "schemaVersion": 1,
        "status": "OK",
        "semesterId": config["semesterId"],
        "lectureId": meta["lectureId"],
        "lectureDate": meta["lectureDate"],
        "unitId": unit_id,
        "subheaderId": subheader_id,
        "lessonSlug": slug,
        "placedSources": placed_sources,
        "sourceConflicts": meta.get("sourceConflicts", []),
        "artifacts": {
            "lessonMarkdown": {"path": lesson_md_path.relative_to(out_dir).as_posix(), "sha256": sha256_file(lesson_md_path)},
            "lessonHtml": {"path": lesson_html_path.relative_to(out_dir).as_posix(), "sha256": sha256_file(lesson_html_path), "bytes": html_info["bytes"]},
            "studyGuidePdf": pdf_info,
            "cardsSourceJson": {"path": cards_json_path.relative_to(out_dir).as_posix(), "sha256": sha256_file(cards_json_path), "count": len(source_cards)},
            "hubFlashcardDelta": {"path": hub_cards_path.relative_to(out_dir).as_posix(), "sha256": sha256_file(hub_cards_path)},
            "ankiApkg": {k: v for k, v in apkg_info.items() if k != "apkgPath"} | {"path": Path(apkg_info["apkgPath"]).relative_to(out_dir).as_posix()},
            "masteryBankJson": {"path": mastery_path.relative_to(out_dir).as_posix(), "sha256": sha256_file(mastery_path)},
            "arcadeFixtureJson": {"path": arcade_json_path.relative_to(out_dir).as_posix(), "sha256": sha256_file(arcade_json_path)},
            "playableMasteryHtml": {"path": playable_html_path.relative_to(out_dir).as_posix(), "sha256": sha256_file(playable_html_path)},
        },
    }
    (out_dir / "class-packet.json").write_text(json.dumps(packet_manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    (out_dir / "pending-drive-uploads.json").write_text(json.dumps(pending_drive, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return packet_manifest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", type=Path, default=DEFAULT_CONFIG)
    parser.add_argument("--packet", type=Path, default=DEFAULT_PACKET)
    parser.add_argument("--meta", default="packet-meta.json")
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--skip-pdf", action="store_true")
    parser.add_argument("--verify-repeat", action="store_true")
    args = parser.parse_args()

    result = run_pilot(args.config, args.packet, args.meta, args.out, skip_pdf=args.skip_pdf)
    if args.verify_repeat and result.get("status") == "OK":
        with tempfile.TemporaryDirectory() as tmp2:
            second = run_pilot(args.config, args.packet, args.meta, Path(tmp2), skip_pdf=args.skip_pdf)
            deterministic_keys = ("lessonMarkdown", "lessonHtml", "cardsSourceJson", "hubFlashcardDelta", "ankiApkg", "masteryBankJson", "arcadeFixtureJson")
            diffs = []
            for k in deterministic_keys:
                h1 = result["artifacts"][k]["sha256"]
                h2 = second["artifacts"][k]["sha256"]
                if h1 != h2:
                    diffs.append((k, h1, h2))
            if diffs:
                print(json.dumps({"status": "REPEAT_DRIFT", "diffs": diffs}, indent=2))
                sys.exit(1)
            result["repeatability"] = {"verified": True, "checkedArtifacts": list(deterministic_keys)}

    print(json.dumps(result, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
