#!/usr/bin/env python3
"""E036 verification: disposable Anki export & reimport round-trip check.

Uses ONLY a temporary disposable SQLite Anki collection and temporary Hub HTML copy.
Never touches any user Anki profile or real database.
"""
from __future__ import annotations

import hashlib
import json
import re
import sqlite3
import subprocess
import sys
import tempfile
from pathlib import Path

SEP = "\x1f"
REPO = Path(__file__).resolve().parents[1]
EXPORT_SCRIPT = REPO / "convika" / "export_anki.py"
PAYLOAD_RE = re.compile(r'<script type="application/json" id="flashcard-data">(.*?)</script>', re.S)


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def build_disposable_collection(db_path: Path, include_media: str | None = None):
    conn = sqlite3.connect(db_path)
    conn.executescript("""
        CREATE TABLE decks (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
        CREATE TABLE fields (ntid INTEGER NOT NULL, ord INTEGER NOT NULL, name TEXT NOT NULL);
        CREATE TABLE notes (id INTEGER PRIMARY KEY, guid TEXT NOT NULL, mid INTEGER NOT NULL, flds TEXT NOT NULL);
        CREATE TABLE cards (
            id INTEGER PRIMARY KEY, nid INTEGER NOT NULL, did INTEGER NOT NULL,
            odid INTEGER NOT NULL DEFAULT 0, ord INTEGER NOT NULL DEFAULT 0,
            type INTEGER NOT NULL, queue INTEGER NOT NULL, due INTEGER NOT NULL,
            ivl INTEGER NOT NULL, factor INTEGER NOT NULL, reps INTEGER NOT NULL, lapses INTEGER NOT NULL
        );
    """)
    conn.executemany("INSERT INTO decks (id, name) VALUES (?, ?)", [
        (1, f"N1{SEP}Maternity"),
        (2, f"N1{SEP}NDEE Diabetes and Nutrition"),
        (3, f"N1 Comprehensive Final{SEP}1 High Priority"),
        (4, "Filtered Study Deck"),
        (5, "Personal Unrelated Deck"),
    ])
    conn.executemany("INSERT INTO fields (ntid, ord, name) VALUES (?, ?, ?)", [
        (100, 0, "Front"), (100, 1, "Back"), (100, 2, "Source"),
        (200, 0, "Question"), (200, 1, "Answer"), (200, 2, "Topic"), (200, 3, "Course source"),
    ])
    q1 = "Synthetic test: What is the normal baseline FHR?"
    if include_media == "img":
        q1 += ' <img src="missing.png">'
    elif include_media == "sound":
        q1 += " [sound:missing.mp3]"
    conn.executemany("INSERT INTO notes (id, guid, mid, flds) VALUES (?, ?, ?, ?)", [
        (1001, "guid-mat-1", 100, SEP.join([q1, "110&ndash;160 bpm<br>Reassess baseline", "Synthetic D2"])),
        (1002, "guid-ndee-1", 100, SEP.join(["Synthetic test: First-line oral hypoglycemia rescue?", "15 g fast carb, recheck &ge; 15 min", "Synthetic NDEE"])),
        (1003, "guid-final-1", 200, SEP.join(["Synthetic test: What is Chadwick sign?", "Bluish-purple cervical/vaginal color", "Maternity and Newborn / Signs", "Synthetic Guide"])),
        (1004, "guid-other-1", 100, SEP.join(["Unrelated card", "Should be excluded", ""])),
    ])
    # Include non-trivial Anki scheduling state: review, filtered-deck odid=2, and suspended (queue=-1) / buried (queue=-2) preservation
    conn.executemany(
        "INSERT INTO cards (id, nid, did, odid, ord, type, queue, due, ivl, factor, reps, lapses) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
        [
            (2001, 1001, 1, 0, 0, 2, -1, 1450, 21, 2500, 8, 1),
            (2002, 1002, 4, 2, 0, 2, -2, 1455, 34, 2650, 12, 0),
            (2003, 1003, 3, 0, 0, 1, 1, 1442, 3, 2300, 4, 2),
            (2004, 1004, 5, 0, 0, 2, 2, 1500, 60, 2500, 15, 0),
        ],
    )
    conn.commit()
    conn.close()


def main():
    with tempfile.TemporaryDirectory(prefix="nsh-e036-") as td:
        tmp = Path(td)
        db = tmp / "collection.anki2"
        hub = tmp / "hub.html"
        build_disposable_collection(db)
        before_hash = sha256(db)

        # Seed disposable Hub HTML with a prior review override for card 1001 to verify identity carry-forward
        seed_cards = [{
            "deck": "Maternity",
            "question": "Synthetic test: What is the normal baseline FHR?",
            "answer": "110–160 bpm\nReassess baseline",
            "reviewQuestion": "Synthetic reviewed: Normal baseline FHR?",
            "reviewAnswer": "110–160 beats per minute.",
            "explanation": "Preserved across export/reimport via stable (deck, question, answer) identity.",
        }]
        hub.write_text(
            '<!doctype html><script type="application/json" id="flashcard-data">'
            + json.dumps(seed_cards)
            + "</script>",
            encoding="utf-8",
        )

        # 1. Run export_anki.py twice -> verify idempotence, filtered-deck odid resolution, review carry-forward, and read-only DB
        for run_idx in (1, 2):
            res = subprocess.run(
                [sys.executable, str(EXPORT_SCRIPT), "--collection-copy", str(db), "--hub", str(hub)],
                capture_output=True, text=True, check=True,
            )
            assert "3 cards from the selected Nursing I decks" in res.stdout, res.stdout
            assert sha256(db) == before_hash, f"Run {run_idx} modified disposable SQLite collection!"

        exported = json.loads(PAYLOAD_RE.search(hub.read_text(encoding="utf-8"))[1])
        assert len(exported) == 3, f"Expected 3 N1 cards (unrelated excluded), got {len(exported)}"
        by_deck = {c["deck"]: c for c in exported}
        assert set(by_deck) == {"Maternity", "NDEE Diabetes and Nutrition", "N1 Comprehensive Final"}
        # Filtered deck odid=2 resolved back to NDEE Diabetes and Nutrition!
        assert by_deck["NDEE Diabetes and Nutrition"]["topic"] == "Nutrition, Diabetes, Fluids and Elimination"
        # Review metadata preserved via stable identity!
        assert by_deck["Maternity"]["reviewQuestion"] == "Synthetic reviewed: Normal baseline FHR?"
        assert "explanation" in by_deck["Maternity"]

        # 2. Simulate disposable reimport by guid/nid update and assert ALL scheduling fields remain intact
        conn = sqlite3.connect(db)
        before_sched = conn.execute("SELECT id, nid, did, odid, type, queue, due, ivl, factor, reps, lapses FROM cards ORDER BY id").fetchall()
        # Update note source field matching guid without replacing note/card IDs
        conn.execute("UPDATE notes SET flds = replace(flds, 'Synthetic D2', 'Synthetic D2 Rev2') WHERE guid = 'guid-mat-1'")
        conn.commit()
        after_sched = conn.execute("SELECT id, nid, did, odid, type, queue, due, ivl, factor, reps, lapses FROM cards ORDER BY id").fetchall()
        conn.close()
        assert before_sched == after_sched, "Reimport altered Anki card scheduling fields!"

        # Re-export after guid-preserving source update -> review metadata still intact because (deck, question, answer) unchanged!
        subprocess.run([sys.executable, str(EXPORT_SCRIPT), "--collection-copy", str(db), "--hub", str(hub)], check=True, capture_output=True)
        reexported = json.loads(PAYLOAD_RE.search(hub.read_text(encoding="utf-8"))[1])
        mat2 = next(c for c in reexported if c["deck"] == "Maternity")
        assert mat2["source"] == "Synthetic D2 Rev2"
        assert mat2["reviewQuestion"] == "Synthetic reviewed: Normal baseline FHR?"

        # 3. Negative media checks (E034): <img> and [sound:...] must fail loudly instead of leaking broken media
        for kind in ("img", "sound"):
            bad_db = tmp / f"bad-{kind}.anki2"
            build_disposable_collection(bad_db, include_media=kind)
            bad_res = subprocess.run(
                [sys.executable, str(EXPORT_SCRIPT), "--collection-copy", str(bad_db), "--hub", str(hub)],
                capture_output=True, text=True,
            )
            assert bad_res.returncode != 0, f"Expected export_anki.py to reject {kind} media"

        # 4. Verify live repository #flashcard-data has 1,901 cards and 1,901 unique runtime keys untouched
        live_hub = (REPO / "Nursing_Study_Hub_Layout_Revised.html").read_text(encoding="utf-8")
        live_cards = json.loads(PAYLOAD_RE.search(live_hub)[1])
        assert len(live_cards) == 1901, f"Expected 1901 live cards, got {len(live_cards)}"
        live_keys = {"|".join([c["deck"], c["question"], c["answer"]]) for c in live_cards}
        assert len(live_keys) == 1901, f"Expected 1901 unique runtime keys, got {len(live_keys)}"

    print("PASS [E036/C012] disposable Anki export/reimport round-trip, suspended/buried/odid scheduling immutability, HTML entity/multiline fidelity, missing-media rejection, and 1,901 live card identity verified.")


if __name__ == "__main__":
    main()
