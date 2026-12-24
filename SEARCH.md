# Student search · NSH-HOME-SEARCH-01 and NSH-SEARCH-RANKING-01

Local verification on December 23, 2026 against main `7f04498`. Counts describe the supplied checkout and synthetic portable build. They do not attest to live permissions or availability.

## Coverage

The original home and Course documents inputs shared one list. On source there were 417 distinct URLs from the resource and title selectors. Home now searches the following sources. Course documents searches and browses the eligible files only. The Learning Center retains its own lesson filter.

| Content | Original global search | New index and destination | Evidence and limits |
| --- | --- | --- | --- |
| Lessons and references | 69 lessons and the N2 guide, titles and existing terms | All 69 lessons, 5 references and 518 topical H2s from rendered pages. Existing lesson aliases remain. Source opens the reader, portable uses its library route. Both focus the matching heading. | Rebuild check, unique heading checks, Chrome section and SBAR navigation. Heading links survive reordering. Retitling needs permanent heading IDs or redirects. Generic navigation, source lists, self-checks and subordinate questions are excluded. |
| Documents, PDFs and unit study guides | 346 distinct source file links including assignment attachments | 340 eligible source destinations including 94 PDFs. Portable adds the library's mapped course index, then the simulated PDF brings the fixture to 342 including 95 PDFs. Published link titles, filenames, explicit terms and contexts only. | Chrome checks both inputs, Drive destination and PDF request count. Six answer or faculty files excluded. Local downloads need the corresponding resources. Drive still checks access. No document body, transcript, OCR or PDF content is read. |
| Assignment resources and calendar | Some linked files, no detail search | 4 assignment subpages plus 24 events and 1 deadline with existing IDs, course, kind, date and published schedule summary. Only the active schedule with rendered detail pages participates. | Chrome opens a resource and an event, checks demo separation, and tests the unchanged calendar. Lab group preferences narrow the widget, while search covers all public groups. |
| Flashcards | Deck downloads and separate in-practice search | 1,901 public fronts with deck and topic. A deck and displayed-question hash opens that card with the answer covered. | Browser checks a noninitial card, collision freedom on this corpus and an answer canary. Edited fronts or decks need permanent IDs to preserve old bookmarks. Saved-card keys and progress stay separate. |
| Arcade | One launcher | Main and Essential Games, 10 game menus, 535 public round titles with mode, unit and difficulty, 44 guide titles. Mode opens its round menu, stable round keys open play, page numbers open the guide dialog. | Browser compares keys, modes of dosage practice and guide IDs against running Arcade and opens a game, guide and long round. Seven keys exceeded the former portable limit of 120, maximum 183, now bounded at 200. Guide renumbering needs redirects. Distinct Core and Hard rounds retain their own keys. |
| Dosage | Lesson terms and N2 reference | N2 studio, 4 mode titles, descriptions and public topics from 40 items, N2 reference and N1 Clinical Math rounds | Browser opens the dosing mode. N2 selects its own questions. There is no per-question search route. |
| Diagnostic | No direct result | Assessment title and 20 published skill labels lead to the diagnostic entry point | Browser verifies the landing and a hidden-item canary. No item, draft, result, score, flag, response, rationale or account fields enter the index. |
| Other Hub destinations | Indirect through files | 14 Hub page entries including units, Learning Center, study guides, calendar, flashcard and diagnostic entry points | Browser verifies local fragment targets. Feedback, version history and account controls remain separate. |

## Matching and maintenance

Search ranks normalized exact titles first, then direct title and alias matches, then contextual matches. Every scored match must satisfy the existing matcher. In All, each tier starts with Documents, followed by Calendar, Lessons and Guides together, Flashcards, Games & Practice, and other Hub pages. A uniquely direct hit comes before contextual results from any category. An exact game or round beats partial matches, and an exact title shared by multiple destinations follows the same category order.

Within a category or the shared Lessons and Guides priority, relevance orders title phrases, title substrings, all-title terms, and alias phrases. A named filter narrows the pool before matching and uses relevance alone before tie-breakers. Ties use ascending event date when present, shorter title, English title order, and destination URL. With zero hits a single word of at least five characters can suggest one-edit title matches from the current pool. Suggestions use the same category and tie-breaking rules.

Home offers All, Documents, Calendar, Lessons, Guides, Flashcards, and Games & Practice. Documents includes eligible files, assignment-resource pages and the Course documents landing page. Calendar includes events, deadlines and the calendar landing page. The Spring 2027 calendar PDF is a document. Lessons includes sections and Learning Center references. Guides includes the study-guide landing page, the N2 dosage reference, Arcade guide pages, and eligible files identified by their study-guide section, path, title or filename. Guide files appear in Documents and Guides, and the N2 dosage reference appears in Lessons and Guides. Each destination has one result in All and uses its highest-ranked category. Flashcards includes card fronts and the deck landing page. Games & Practice includes Arcade menus and rounds, dosage practice, and the diagnostic entry point. Other Hub pages are available in All. The separate Course documents search and browse list include files only.

Filters wrap on narrow screens and remain visible with an empty query. Tab reaches the filter buttons and Space or Enter selects one. Arrow keys from the input move through matches, Home and End jump within visible results, Enter opens, and Escape clears the query and returns to All. Back restores the query, selected filter and result limit, with focus returning to the input. A standalone reader can evict the dashboard, so its history entry temporarily holds those values.

Keep public metadata in the existing links, calendar, deck and diagnostic skill catalog. Never add restricted-only links to public markup. Omit unavailable Drive rows through the release map. Mark a published link or container with `data-search-exclude` to keep it out of search. This is a display control. Authorization stays with the hosting service. The label screen for faculty and answer documents is supplementary and cannot classify unseen files.

The portable builder regenerates the public catalog directly. The source edition includes `assets/search-catalog.js` for offline use. The lesson rebuild also regenerates it. After changing Arcade run `python3 convika/search_catalog.py` and commit the refreshed file. The generator reads named data literals without running Arcade or copying records wholesale. Update it if those declaration formats change.

Chandler [#9](https://github.com/rchaudhry93/nursing-study-hub/issues/9), reference `054c200` on `a1f4283` and the C009 notes informed heading extraction, lesson/source parity, type labels, scoped filters, keyboard navigation, history preservation and top-level lesson selectors. The implementation uses rendered headings, native focused links and existing history entries. No draft commits, practice mappings, synonym packet, new query URL scheme or unrelated changes were imported.

## Joey's release check

Preserve the approved v14.1 Course documents anchor under `#course-documents` when assembling the hosted artifact, before scripts initialize. Its existing relative URL and visible metadata suffice. For a colocated file the markup is

```html
<a href="tentative-spring-2027-n2-calendar.pdf">Tentative Spring 2027 N2 Calendar (PDF)</a>
```

Retain the deployed path and access controls. For a mapped or query-bearing URL add the same title as `data-file-title` on that anchor. Do not add a second link, modify the calendar schedule, bundle the binary, or commit a real link map. Verify both inputs find the document first for “Spring 2027” and that only opening it requests the authorized URL. Recheck the 4,000,000-byte ceiling with release mappings and metadata. Integration and publication require Joey's review.

## Reproduce locally

Use a disposable clean checkout with Chrome, Playwright, Node and Python 3.9+. The fixture helper creates synthetic resource stubs, a course index stub and a fake Drive map. Keep these and the generated portable file outside commits and release inputs. The PDF is a blank page generated in memory by Chrome and served only through Playwright interception.

```sh
export NODE_PATH="$HOME/.local/playwright/node_modules"
export SEARCH_EVIDENCE="../search-evidence"
python3 scripts/search-fixtures.py
python3 convika/build.py --links convika/drive-links.json --output 'convika/Nursing Study Hub.html'
node --test tests/*.test.cjs
node scripts/rebuild-learning-center.mjs --check
node scripts/check-study-feedback.cjs
node scripts/check-diagnostic.cjs
python3 scripts/check-diagnostic.py
node scripts/test-study-sync.cjs
node scripts/check-signed-arcade.cjs 'convika/Nursing Study Hub.html'
node scripts/check-hub-search.cjs
node scripts/check-hub-reliability.cjs
node scripts/check-calendar.cjs
```

Chrome 159 on the local host measured 60 input events per edition including synchronous layout at 375 px. Source median was 1.3 ms and p95 was 2.3 ms. Portable median was 1.5 ms and p95 was 2.1 ms. These measurements exclude startup, paint and network latency. The portable fixture grew from 3,786,494 to 3,896,732 bytes, leaving 103,268 bytes. The source catalog adds 99,025 bytes and the search script 14,114 bytes. Production size and physical phone performance remain unverified.

The local handoff retains both the combined log and the full calendar rerun. One combined run failed the January focus-visible assertion immediately after closing version history. The unchanged calendar check passed on a complete rerun over HTTP and file URLs for source and portable. Treat the intermittent focus timing as an outstanding review item.
