# Post-Lecture Workflow Pilot (`NSH-VACATION-01` · Workstream 5)

Self-contained pilot reconciling Chandler's skills proposal (`NSH-SKILLS-01`) and Ross's architecture review (`NSH-SKILLS-REVIEW-01`) on **one synthetic lecture packet with dummy non-clinical text** (`Widget Flow Calibration and Sensor Checks`).

All generated artifacts write strictly to a caller-supplied `--out` directory (outside `N1 Learning Library/`, `learning-center/`, `assets/`, and `Nursing_Study_Hub_Layout_Revised.html`) so student-facing files stay untouched.

## Quick Run

```sh
# 1. Ambiguous packet stop-gate (emits NEEDS_CLARIFICATION, writes 0 files)
python3 tools/post-lecture-pilot/run_pilot.py --meta ambiguous-meta.json --out /tmp/nsh-pilot-ambig

# 2. Full end-to-end pilot + deterministic repeatability verification
python3 tools/post-lecture-pilot/run_pilot.py --out /tmp/nsh-pilot-out --verify-repeat

# 3. Automated regression suite
node --test tests/post-lecture-pilot.test.cjs
```

## Reused Existing Schemas & Builders

- **Learning Center compiler & lint rules**: `build_lesson_html.mjs` imports the repo's vendored `scripts/vendor/marked-17.0.5.mjs` and enforces the same `# Title`, `**Search terms:**`, `Worked example`, `## Self-check`, `### Show the reasoning`, zero-raw-HTML, and local-link validation rules as `scripts/rebuild-learning-center.mjs`.
- **Anki field contract**: `run_pilot.py` derives both the `.apkg` archive (standard Anki2 `collection.anki2` + `media`) and Hub flashcard JSON from one reviewed card source (`cards.json`, immutable `sourceId` + deterministic `ankiGuid`), and validates every exported field with `convika/export_anki.py`'s `plain()` parser.
- **Mastery assessment engine**: `run_pilot.py` emits a 4-item bank matching `assets/diagnostic-bank.js`'s exact schema (`1A/1B/1C/1D`, rationales, safety-critical flag, lesson/round catalogs) and wires `playable-mastery-preview.html` directly to `assets/diagnostic-engine.js`.
- **PDF renderer**: Uses local headless Chrome (`--print-to-pdf`, configurable via `CHROME_BIN`) matching Ross's recommendation for a single CSS-aligned print path.

## Degree of Automation & Next Missing Step

- **Automated in this pilot**:
  - Path confinement & SHA-256 input hashing
  - Taxonomy routing validation + headless `NEEDS_CLARIFICATION` stop gate
  - Deterministic file staging + `class-packet.json` + `pending-drive-uploads.json`
  - Lesson Markdown -> linted HTML (vendored Marked) + Chrome headless PDF
  - Reviewed cards JSON -> deterministic `.apkg` + Hub-escaped JSON + SQLite/`export_anki.py` validation
  - Diagnostic-schema mastery bank + Arcade fixture + playable HTML scored by `NSHDiagnosticEngine`
  - Repeatability check (`--verify-repeat`) confirming identical SHA-256 hashes across runs
- **Intentionally NOT automated yet (next missing step)**:
  - Promoting staged outputs into production Hub HTML/manifests (`Nursing_Study_Hub_Layout_Revised.html`, `convika/drive-links.json`, `assets/arcade.html`, `N1 Learning Library/`), multi-bank namespaced storage in `assets/diagnostic-engine.js`, and real Anki Desktop/Mobile client import verification.

## Architectural Decisions Requiring Joey / Clark Review (Stop Point)

1. **Canonical repo taxonomy (`course-config.json`)**: Approve adopting one repo-root taxonomy config and incrementally migrating `rebuild-learning-center.mjs`, `convika/export_anki.py`, `convika/build.py`, and `assets/arcade.html` from hardcoded N1 unit lists.
2. **Convika `< 4 MB` budget**: Current synthetic Convika build is ~`3.78 MB` (leaving ~`215 KB` headroom). Decide active-semester offline scope vs. online-only archive before adding per-lesson mastery banks or new semester units.
3. **Multi-bank storage namespacing**: Approve namespacing `assets/diagnostic-engine.js` storage keys by `assessmentId` (preserving legacy `nsh-diagnostic-v1:*` keys for N1) and local-only initial rollout before Supabase sync expansion.
4. **Data-driven resource & study-guide manifests**: Decide whether to move duplicated resource/study-guide rows in `Nursing_Study_Hub_Layout_Revised.html` to a generated manifest (Ross recommendation #4) vs. bounded marker insertion.
5. **Flashcard source of truth & `.apkg` packaging**: Confirm whether reviewed repo `cards.json` becomes authoritative for new skill-authored decks (with legacy N1 decks reconciled from Anki) and whether pure-stdlib Anki2 `.apkg` passes import on Clark's target Anki Desktop/iOS versions.
6. **PDF toolchain & Drive publishing boundary**: Confirm Chrome headless `--print-to-pdf` as the single PDF renderer and keep Drive upload / `drive-links.json` updates behind the Primary Developer release gate (`pending-drive-uploads.json`).
