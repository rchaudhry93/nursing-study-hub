# Nursing Study Hub

An offline N1 nursing dashboard for six lecture units. Open `index.html` in a browser. No build or sign-in is required.

## Study

- Press `/` to search the dashboard for lessons, files, assignments, events, flashcards and practice. Use the arrow keys and Enter to open a result. Course documents searches files only. See [search coverage and release checks](SEARCH.md).
- Browse 69 lessons with 15 diagrams, or open a unit and choose **Practice this unit**.
- Review 1,901 flashcards or launch the bundled N1 Arcade. Browser progress is local to the browser and location.
- Use the light or dark theme. Assignment dates are examples from the Fall 2026 prototype.

## Local course documents

The original course downloads, transcripts, decks and guides stay outside version control. To open their links, copy the existing Nursing Study Hub `resources/` folder beside `index.html`, keeping all names and subfolders intact. Without that folder, those results still appear in search but the files will not open.

## Project files

- `Nursing_Study_Hub_Layout_Revised.html` contains the dashboard, routes, search and flashcards.
- `assets/` contains shared styles, theme controls and the standalone Arcade. The repository uses this copy for both local and hosted previews.
- `learning-center/` contains rendered lessons and indexes.
- `N1 Learning Library/` contains Markdown sources and diagrams. Keep rendered lessons in sync when editing sources.

## Verification

On December 8, 2026 the full local workspace passed a check of 1,380 link and asset references across 52 HTML pages. Browser checks covered desktop and phone layouts, RAAS search, unit practice, answer reveal, assignment navigation, themes and Arcade launch. These checks cover navigation and rendering, not clinical accuracy.

## December 9, 2026 — Interface checkpoint

The local site update adds Lessons and Files search filters, lesson resume and section shortcuts, flashcard search and saved review, and an Essential Games view for existing rounds. Assignment resources now direct students to D2L for current dates. Desktop and phone checks covered the updated workflows. The interface update is available in the local workspace.

## December 10, 2026 — Learning and feedback update

The six units include a medication reference, patient charts and linked symptom practice. Rapid Recall shows the reasoning when you reveal the answer. Practice rounds explain incorrect choices and let you try again.

Run `node scripts/check-study-feedback.cjs` to check the 535 Arcade rounds and compare the 242 core recall answers against the final review deck. Automated checks cover behavior and consistency. Clinical review is still important.

With the local course resources restored, run `node scripts/rebuild-learning-center.mjs` after editing lessons, then `node scripts/rebuild-learning-center.mjs --check`. The public copy excludes student rosters, the client tracker, the course archive, private link mappings and local backups.

## Course review and diagnostic practice · December 13, 2026

Start with the [topic map](N1%20Learning%20Library/topic-map.md) to work through six cases across units. Each lesson includes a worked example and self-checks. The [source audit](N1%20Learning%20Library/objective-and-source-audit.md) explains differences between lecture tables and examples.

The Hub has 1,901 distinct flashcard prompts. The original import fields preserve saved study progress. Review fields supply the edited text. The 40-question diagnostic (bank 1.2.0) links each result to a lesson and practice round. Each answer option has a rationale. Scores guide study and cannot predict an exam grade. These materials have no faculty endorsement.

Run `node scripts/check-study-feedback.cjs`, `python3 scripts/check-diagnostic.py` and `node scripts/check-answer-length.cjs` from the repository root. The public repository excludes local course files, the Drive mapping and the generated Convika edition. Building the hosted edition and running browser tests for it require the local workspace.

## Production release history

For each production publication, add the next version and a short user-facing note at the top of the Version history dialog in `Nursing_Study_Hub_Layout_Revised.html`. Preserve older entries and update the browser history assertion in `scripts/check-calendar.cjs`. Source-only pushes can happen between releases without changing history.

Save the current production HTML as the rollback baseline. Build the exact production upload and run the gate below before uploading to the existing Cloudflare Pages project. The gate requires a newer version, the approved note, and all previous entries in order.

```sh
python3 convika/check_release.py "$candidate_html" "$previous_production_html" \
  --version "$release_version" --note "$release_note"
```

After Cloudflare reports success, run the same command with `--published https://nursing-study-hub-4xx.pages.dev/` to verify the canonical response matches the checked candidate. Keep the previous production HTML for this comparison. Record the verified deployment and rollback reference in the Session Log.

### Course files on Google Drive

Store student-facing course documents, PDFs, and downloadable guides under the linked Nursing Study Hub Drive folder. Before adding a link to a production package, confirm the file inherits **Anyone with the link · Viewer** and opens in a signed-out browser. Keep any materials designated for restricted access outside that public folder and the public search catalog. Keep the original file type when uploading.

Include `convika/_redirects` at the root of every Cloudflare Pages upload so old links to the Spring 2027 calendar PDF still open its Drive copy.
