/* N1 Diagnostic Assessment — Interactive Student UI Controller
 * Works in both the local Hub and the inlined Convika hosted edition with zero external dependencies.
 */
(function (root) {
  "use strict";

  const bank = root.NSHDiagnosticBank;
  const engine = root.NSHDiagnosticEngine;
  if (!bank || !engine) return;

  const container = document.getElementById("diagnostic-app");
  if (!container) return;

  const isHosted = Boolean(
    document.getElementById("arcade-document") || document.getElementById("arcade-frame")
  );

  let localStore = null;
  try {
    localStore = window.localStorage;
  } catch (err) {
    localStore = null;
  }
  const storage = engine.createStorageManager(localStore);

  const state = {
    view: "start", // "start" | "question" | "review" | "results"
    draft: null,
    activeAttemptId: null,
    reviewFilter: "all", // "all" | "unanswered" | "flagged" (pre-submit)
    resultsFilter: "all", // "all" | "missed" | "skipped" | "flagged" | "safety"
    expandAllPriorities: false,
    confirmPartialSubmit: false,
    confirmReplaceDraft: false,
    confirmClearData: false,
    routeNotice: "",
    submitting: false,
  };

  const itemsById = new Map(bank.items.map((it) => [it.id, it]));
  const skillsById = new Map(bank.skills.map((sk) => [sk.id, sk]));
  const unitsById = new Map(bank.units.map((u) => [u.id, u]));

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[ch]));
  }

  function renderReviewHistory(contentId, options) {
    if (!contentId) return "";
    if (root.NSHContentReviews && typeof root.NSHContentReviews.renderHtml === "function") {
      return root.NSHContentReviews.renderHtml(contentId, options);
    }
    return `<details class="nsh-review-history" data-review-content-id="${esc(contentId)}"${options?.metadataOnly ? " data-review-metadata-only" : ""}><summary class="nsh-review-history-summary">Review history</summary><div class="nsh-review-history-body"><p class="nsh-review-empty">No editorial reviews recorded yet.</p></div></details>`;
  }

  function formatTimestamp(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    try {
      return d.toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      });
    } catch (err) {
      return d.toISOString();
    }
  }

  function isValidChoiceForQuestion(qid, choiceId) {
    if (typeof choiceId !== "string" || choiceId.length === 0) return false;
    const item = itemsById.get(qid);
    if (!item || !Array.isArray(item.choices)) return false;
    return item.choices.some((c) => c.id === choiceId);
  }

  function getAnsweredCount(draft) {
    if (!draft || !draft.responses) return 0;
    let count = 0;
    for (const qid of draft.questionOrder) {
      if (isValidChoiceForQuestion(qid, draft.responses[qid])) count++;
    }
    return count;
  }

  function startNewDraft() {
    const order = engine.buildQuestionOrder(bank, 0);
    const persistedFlags = storage.getFlaggedIds();
    const draft = {
      schemaVersion: engine.SCHEMA_VERSION,
      attemptId: engine.createAttemptId(),
      assessmentId: bank.assessmentId,
      assessmentVersion: String(bank.assessmentVersion),
      bankVersion: String(bank.bankVersion),
      scoringVersion: String(bank.scoringVersion),
      startedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      currentIndex: 0,
      questionOrder: order,
      responses: {},
      flaggedIds: persistedFlags,
    };
    state.draft = draft;
    state.confirmPartialSubmit = false;
    state.confirmReplaceDraft = false;
    state.confirmClearData = false;
    state.routeNotice = "";
    state.submitting = false;
    storage.saveDraft(draft);
    setView("question", true);
  }

  function resumeDraft() {
    const existing = state.draft || storage.loadDraft(bank);
    if (!existing) {
      startNewDraft();
      return;
    }
    state.draft = existing;
    state.confirmPartialSubmit = false;
    state.confirmReplaceDraft = false;
    state.routeNotice = "";
    state.submitting = false;
    setView("question", true);
  }

  function openResult(attemptId, updateHash) {
    const found = storage.getAttemptById(attemptId);
    if (!found) {
      state.activeAttemptId = null;
      state.routeNotice =
        "That saved diagnostic result could not be found in this browser. Choose a saved attempt below or start a new practice check.";
      state.view = "start";
      render(true);
      return;
    }
    state.activeAttemptId = found.attemptId;
    state.resultsFilter = "all";
    state.expandAllPriorities = false;
    state.routeNotice = "";
    state.view = "results";
    if (updateHash) {
      const targetHash = `#diagnostic-assessment?result=${encodeURIComponent(found.attemptId)}`;
      if (location.hash !== targetHash) {
        try {
          history.replaceState(null, "", targetHash);
        } catch (err) {
          location.hash = targetHash;
        }
      }
    }
    render(true);
  }

  function setView(nextView, moveFocus) {
    state.view = nextView;
    if (nextView !== "results" && location.hash.startsWith("#diagnostic-assessment?")) {
      try {
        history.replaceState(null, "", "#diagnostic-assessment");
      } catch (err) {
        location.hash = "#diagnostic-assessment";
      }
    }
    render(moveFocus);
  }

  function renderStorageBanners() {
    const st = storage.getStatus();
    const alerts = [];
    if (state.routeNotice) {
      alerts.push(
        `<div class="diag-alert diag-alert-info" role="status"><strong>Notice:</strong> ${esc(state.routeNotice)}</div>`
      );
    }
    if (st.degraded && st.lastError) {
      alerts.push(
        `<div class="diag-alert diag-alert-warn" role="alert"><strong>Storage notice:</strong> ${esc(st.lastError)}</div>`
      );
    }
    for (const notice of st.notices) {
      if (notice === st.lastError) continue;
      alerts.push(
        `<div class="diag-alert diag-alert-info" role="status"><strong>Data notice:</strong> ${esc(notice)}</div>`
      );
    }
    return alerts.join("");
  }

  function renderStatusBadge(status, label) {
    const icons = {
      "safety-review": "▲",
      "priority-review": "●",
      review: "◆",
      "more-evidence-needed": "○",
      strength: "✓",
      correct: "✓",
      incorrect: "✕",
      skipped: "–",
    };
    const icon = icons[status] || "•";
    return `<span class="diag-badge diag-badge-${esc(status)}"><span aria-hidden="true">${icon}</span> ${esc(label)}</span>`;
  }

  function renderStartView() {
    const draft = storage.loadDraft(bank);
    state.draft = draft;
    const attempts = storage.loadAttempts();
    const flaggedCount = storage.getFlaggedIds().length;

    let draftCard = "";
    if (draft) {
      const answered = getAnsweredCount(draft);
      const total = draft.questionOrder.length;
      const draftFlags = Array.isArray(draft.flaggedIds) ? draft.flaggedIds.length : 0;
      draftCard = `
        <div class="panel diag-resume-panel">
          <div class="diag-kicker">In-progress attempt</div>
          <h2>Resume your practice check</h2>
          <p>You have answered <strong>${answered} of ${total}</strong> questions${draftFlags ? ` (${draftFlags} flagged)` : ""}. Last saved ${esc(formatTimestamp(draft.updatedAt))}.</p>
          <div class="diag-actions">
            <button type="button" class="diag-btn-primary" data-diag-action="resume">Resume attempt</button>
            <button type="button" data-diag-action="review-draft">Review &amp; submit (${answered}/${total})</button>
            <button type="button" data-diag-action="ask-new-draft">Start a new attempt</button>
          </div>
          ${
            state.confirmReplaceDraft
              ? `<div class="diag-confirm" role="alert">
                  <p><strong>Replace current draft?</strong> Starting a fresh attempt discards your unsubmitted draft. Previously completed results remain saved.</p>
                  <div class="diag-actions">
                    <button type="button" class="diag-btn-danger" data-diag-action="confirm-new-draft">Yes, start fresh</button>
                    <button type="button" data-diag-action="cancel-new-draft">Keep current draft</button>
                  </div>
                </div>`
              : ""
          }
        </div>
      `;
    } else {
      draftCard = `
        <div class="panel diag-start-panel">
          <div class="diag-kicker">Ready to begin</div>
          <h2>40-question untimed N1 practice check</h2>
          <p>This formative check samples <strong>20 skills across all six N1 units</strong> (2 scenarios per skill) to show what to study next. You can pause, resume after a reload, skip questions, and flag items to revisit before submitting.</p>
          <p class="sample">Answers and rationales remain hidden until you submit. Submitting builds a ranked study plan paired with Learning Center lessons and Finals Arcade rounds.</p>
          <div class="diag-actions">
            <button type="button" class="diag-btn-primary" data-diag-action="start-new">Start diagnostic assessment</button>
          </div>
        </div>
      `;
    }

    let historyHtml = "";
    if (attempts.length > 0) {
      const rows = attempts
        .map((att) => {
          const snap = att.snapshot || {};
          const score = snap.score ?? 0;
          const max = snap.maxScore ?? 40;
          const pct = snap.percent ?? Math.round((score / (max || 40)) * 100);
          const safetyTag =
            snap.safetyMisses > 0
              ? ` · <span class="diag-inline-safety">${snap.safetyMisses} safety ${snap.safetyMisses === 1 ? "cue" : "cues"}</span>`
              : "";
          return `
            <li class="diag-history-row">
              <div>
                <strong>${score} / ${max} (${pct}%)</strong>
                <span class="diag-muted"> · ${snap.incorrect ?? 0} incorrect · ${snap.skipped ?? 0} skipped${safetyTag}</span>
                <small>Completed ${esc(formatTimestamp(att.completedAt))} · Bank v${esc(att.bankVersion || "1")}</small>
              </div>
              <a class="diag-btn-link" href="#diagnostic-assessment?result=${encodeURIComponent(att.attemptId)}" data-diag-open-result="${esc(att.attemptId)}">Open results</a>
            </li>
          `;
        })
        .join("");
      historyHtml = `
        <div class="panel">
          <h2>Saved results (${attempts.length})</h2>
          <p class="sample">Reopen any completed report to review your answers and resume your study plan. Starting a new attempt retains earlier results.</p>
          <ul class="rows diag-history-list">${rows}</ul>
        </div>
      `;
    }

    const clearControl =
      draft || attempts.length > 0 || flaggedCount > 0
        ? `
          <div class="panel diag-privacy-panel">
            <h2>Saved data on this browser</h2>
            <p class="sample">Diagnostic drafts, completed scores, and question flags are stored locally in this browser under versioned assessment keys. No names, emails, or patient data are collected, and clearing diagnostic data does not touch your Flashcard or Finals Arcade progress.</p>
            <div class="diag-actions">
              <button type="button" data-diag-action="ask-clear-data">Clear saved diagnostic data</button>
            </div>
            ${
              state.confirmClearData
                ? `<div class="diag-confirm" role="alert">
                    <p><strong>Clear all saved diagnostic data?</strong> This permanently removes your active diagnostic draft, ${attempts.length} saved diagnostic result(s), and ${flaggedCount} diagnostic question flag(s) from this browser. Arcade and Flashcard data will stay intact.</p>
                    <div class="diag-actions">
                      <button type="button" class="diag-btn-danger" data-diag-action="confirm-clear-data">Confirm clear</button>
                      <button type="button" data-diag-action="cancel-clear-data">Cancel</button>
                    </div>
                  </div>`
                : ""
            }
          </div>
        `
        : `
          <div class="panel diag-privacy-panel">
            <h2>About this practice check</h2>
            <p class="sample">Works offline with no sign-in required. Study progress is saved locally in this browser only, independent of Finals Arcade progress.</p>
          </div>
        `;

    return `
      <div class="diag-draft-banner" role="note">
        <span class="diag-badge diag-badge-draft">${esc(bank.statusLabel)}</span>
        <span>40 questions across 6 units · v${esc(bank.bankVersion)}. Use the results to choose what to review. This practice score does not predict your exam grade.</span>
      </div>
      ${renderStorageBanners()}
      ${draftCard}
      ${historyHtml}
      ${clearControl}
    `;
  }

  function renderQuestionView() {
    const draft = state.draft;
    if (!draft) return renderStartView();

    const total = draft.questionOrder.length;
    const index = Math.max(0, Math.min(draft.currentIndex || 0, total - 1));
    draft.currentIndex = index;
    const qid = draft.questionOrder[index];
    const item = itemsById.get(qid);
    if (!item) {
      return `<div class="panel"><p>Unable to load question ${esc(qid)}.</p></div>`;
    }

    const unit = unitsById.get(item.unitId);
    const selectedId = isValidChoiceForQuestion(qid, draft.responses[qid]) ? draft.responses[qid] : "";
    const answered = getAnsweredCount(draft);
    const flaggedSet = new Set(draft.flaggedIds || []);
    const isFlagged = flaggedSet.has(qid);

    const choicesHtml = item.choices
      .map((ch) => {
        const checked = selectedId === ch.id ? "checked" : "";
        const selectedClass = selectedId === ch.id ? " is-selected" : "";
        return `
          <label class="diag-choice${selectedClass}">
            <input type="radio" name="diag-answer" value="${esc(ch.id)}" ${checked}>
            <span class="diag-choice-letter" aria-hidden="true">${esc(ch.label)}</span>
            <span class="diag-choice-text">${esc(ch.text)}</span>
          </label>
        `;
      })
      .join("");

    const nextLabel =
      index === total - 1
        ? "Review & submit →"
        : selectedId
          ? "Next question →"
          : "Skip for now →";

    return `
      <div class="diag-draft-banner" role="note">
        <span class="diag-badge diag-badge-draft">${esc(bank.statusLabel)}</span>
        <span>Answers and rationales stay hidden until you submit.</span>
      </div>
      ${renderStorageBanners()}
      <div class="panel diag-question-shell">
        <div class="diag-progress-head">
          <div>
            <span class="diag-kicker">Question ${index + 1} of ${total}</span>
            <span class="diag-unit-pill">${esc(unit ? unit.label : item.unitId)}</span>
          </div>
          <div class="diag-progress-meta">
            <span>Answered: <strong>${answered}/${total}</strong></span>
            <span>Flagged: <strong>${flaggedSet.size}</strong></span>
          </div>
        </div>
        <progress class="diag-meter" max="${total}" value="${index + 1}" aria-label="Question ${index + 1} of ${total}"></progress>

        <h2 id="diag-q-heading" class="diag-stem" tabindex="-1">${esc(item.stem)}</h2>

        <fieldset class="diag-choices">
          <legend class="sr-only">Select the single best answer for question ${index + 1}</legend>
          ${choicesHtml}
        </fieldset>

        <div class="diag-item-tools">
          <button type="button" data-diag-action="toggle-flag" aria-pressed="${String(isFlagged)}">
            ${isFlagged ? "★ Flagged for review" : "☆ Flag for review"}
          </button>
          <button type="button" data-diag-action="clear-choice" ${selectedId ? "" : "disabled"}>
            Clear selection
          </button>
        </div>

        <nav class="diag-nav-bar" aria-label="Question navigation">
          <button type="button" data-diag-action="prev-question" ${index === 0 ? "disabled" : ""}>← Previous</button>
          <div class="diag-nav-right">
            <button type="button" data-diag-action="open-review">Review &amp; submit</button>
            <button type="button" class="diag-btn-primary" data-diag-action="next-question">${nextLabel}</button>
          </div>
        </nav>

        <div class="diag-foot-note">
          <button type="button" class="diag-link-btn" data-diag-action="exit-to-start">Save &amp; return to overview</button>
        </div>
        ${renderReviewHistory(`diagnostic:${item.id}`, { metadataOnly: true })}
      </div>
    `;
  }

  function renderPreSubmitReviewView() {
    const draft = state.draft;
    if (!draft) return renderStartView();

    const total = draft.questionOrder.length;
    const answered = getAnsweredCount(draft);
    const unanswered = total - answered;
    const flaggedSet = new Set(draft.flaggedIds || []);
    const flaggedCount = flaggedSet.size;

    const filter = state.reviewFilter;
    const filteredList = draft.questionOrder
      .map((qid, idx) => {
        const item = itemsById.get(qid);
        const unit = item ? unitsById.get(item.unitId) : null;
        const isAnswered = isValidChoiceForQuestion(qid, draft.responses[qid]);
        const isFlagged = flaggedSet.has(qid);
        return { qid, idx, unitLabel: unit ? unit.shortLabel : "", isAnswered, isFlagged };
      })
      .filter((entry) => {
        if (filter === "unanswered") return !entry.isAnswered;
        if (filter === "flagged") return entry.isFlagged;
        return true;
      });

    const tilesHtml = filteredList.length
      ? filteredList
          .map((e) => {
            const stateText = e.isAnswered ? "Answered" : "Unanswered";
            const flagText = e.isFlagged ? " · Flagged" : "";
            const cls = e.isAnswered ? "is-answered" : "is-unanswered";
            return `
              <button type="button" class="diag-review-tile ${cls}" data-diag-jump="${e.idx}">
                <strong>Q${e.idx + 1}</strong>
                <small>${esc(e.unitLabel)}</small>
                <span class="diag-tile-state">${stateText}${flagText}</span>
              </button>
            `;
          })
          .join("")
      : `<p class="sample">No questions match this filter.</p>`;

    const blockedNotice =
      answered === 0
        ? `<div class="diag-alert diag-alert-warn" role="alert"><strong>Cannot submit yet:</strong> Answer at least one question before submitting.</div>`
        : "";

    const partialConfirmHtml =
      state.confirmPartialSubmit && unanswered > 0 && answered > 0
        ? `
          <div class="diag-confirm" role="alert">
            <p><strong>Submit with ${unanswered} unanswered ${unanswered === 1 ? "question" : "questions"}?</strong> Unanswered items will be recorded as skipped and reported as gaps in evidence. Skipped items never trigger safety flags.</p>
            <div class="diag-actions">
              <button type="button" class="diag-btn-primary" data-diag-action="confirm-submit" ${state.submitting ? "disabled" : ""}>Confirm &amp; submit partial attempt</button>
              <button type="button" data-diag-action="cancel-submit">Keep reviewing</button>
            </div>
          </div>
        `
        : "";

    return `
      ${renderStorageBanners()}
      <div class="panel">
        <div class="diag-kicker">Pre-submission check</div>
        <h2 id="diag-review-heading" tabindex="-1">Review before submitting</h2>
        <div class="diag-summary-strip">
          <div class="diag-stat-box"><strong>${answered} / ${total}</strong><span>Answered</span></div>
          <div class="diag-stat-box"><strong>${unanswered}</strong><span>Unanswered (skipped)</span></div>
          <div class="diag-stat-box"><strong>${flaggedCount}</strong><span>Flagged</span></div>
        </div>

        <div class="diag-filter-bar" role="group" aria-label="Filter questions before submitting">
          <button type="button" data-diag-review-filter="all" aria-pressed="${String(filter === "all")}">All (${total})</button>
          <button type="button" data-diag-review-filter="unanswered" aria-pressed="${String(filter === "unanswered")}">Unanswered (${unanswered})</button>
          <button type="button" data-diag-review-filter="flagged" aria-pressed="${String(filter === "flagged")}">Flagged (${flaggedCount})</button>
        </div>

        <div class="diag-review-grid">${tilesHtml}</div>

        ${blockedNotice}
        ${partialConfirmHtml}

        <div class="diag-actions diag-submit-bar">
          <button type="button" data-diag-action="back-to-question">← Back to questions</button>
          <button type="button" class="diag-btn-primary" data-diag-action="submit-attempt" ${answered === 0 || state.submitting ? "disabled" : ""}>
            ${unanswered > 0 && answered > 0 ? `Submit partial attempt (${answered}/${total})` : "Submit assessment"}
          </button>
        </div>
      </div>
    `;
  }

  function renderPracticeStep(step) {
    const safetyTag = step.isSafetyRelated
      ? `<span class="diag-badge diag-badge-safety-review">Safety priority</span> `
      : "";
    const lessonFallback = step.lesson.stale
      ? `<small class="diag-fallback-note">${esc(step.lesson.fallbackLabel)}</small>`
      : "";
    const roundFallback = step.round.stale
      ? `<small class="diag-fallback-note">${esc(step.round.fallbackLabel)}</small>`
      : "";
    const roundMeta = step.round.valid
      ? `${step.round.modeLabel} · ${step.round.title}${step.round.difficulty === "hard" ? " (Hard Mode)" : ""}`
      : step.round.title;

    return `
      <li class="diag-step-card">
        <p class="diag-step-reason">${safetyTag}${esc(step.reason)}</p>
        <div class="diag-step-links">
          <a class="diag-target-link" href="${esc(step.lesson.href)}">
            <span class="diag-target-kind">1. Study lesson</span>
            <strong>${esc(step.lesson.title)}</strong>
            ${lessonFallback}
          </a>
          <a class="diag-target-link diag-target-arcade" href="${esc(step.round.href)}">
            <span class="diag-target-kind">2. Practice in Arcade</span>
            <strong>${esc(roundMeta)}</strong>
            ${roundFallback}
          </a>
        </div>
      </li>
    `;
  }

  function renderPriorityCard(skill, index, questionNumberMap) {
    const driversHtml = (skill.missedSubskills || [])
      .map((m) => {
        const qNum = questionNumberMap.get(m.questionId);
        const qPrefix = qNum ? `Q${qNum}` : m.questionId;
        const safetyLabel = m.isSafetyMiss ? " · Safety-critical choice selected" : "";
        return `<li><strong>${esc(qPrefix)}:</strong> ${esc(m.subskillLabel)} — ${esc(m.objective)}${safetyLabel ? `<span class="diag-inline-safety">${esc(safetyLabel)}</span>` : ""}</li>`;
      })
      .join("");

    const stepsHtml = (skill.practiceSteps || []).map(renderPracticeStep).join("");

    return `
      <article class="panel diag-priority-card diag-priority-${esc(skill.status)}">
        <div class="diag-priority-head">
          <div>
            <span class="diag-kicker">Priority ${index + 1} · ${esc(skill.unitLabel)}</span>
            <h3>${esc(skill.label)}</h3>
          </div>
          <div class="diag-priority-status">
            ${renderStatusBadge(skill.status, skill.statusLabel)}
            <small>${skill.correctCount}/${skill.answeredCount} answered · ${skill.scheduledCount} scheduled</small>
          </div>
        </div>
        <div class="diag-drivers">
          <p class="diag-sublabel">What drove this priority:</p>
          <ul>${driversHtml}</ul>
        </div>
        <div class="diag-steps">
          <p class="diag-sublabel">Next study steps (review lesson → play round → explain what to reassess):</p>
          <ul class="diag-step-list">${stepsHtml}</ul>
        </div>
      </article>
    `;
  }

  function renderMoreEvidenceSection(report, leading) {
    if (!report.moreEvidenceNeeded.length) return "";
    const cards = report.moreEvidenceNeeded
      .map((sk) => {
        const missedText = (sk.missedSubskills || [])
          .map((m) => `${m.subskillLabel} (${m.objective})`)
          .join("; ");
        const skippedText = (sk.skippedSubskills || [])
          .map((s) => `${s.subskillLabel} (${s.objective})`)
          .join("; ");
        const combinedSteps = [];
        const seenPairs = new Set();
        for (const st of [...(sk.practiceSteps || []), ...(sk.skippedSteps || [])]) {
          if (seenPairs.has(st.pairKey)) continue;
          seenPairs.add(st.pairKey);
          combinedSteps.push(st);
        }
        const links = combinedSteps
          .map(
            (st) =>
              `<a href="${esc(st.lesson.href)}">${esc(st.lesson.title)}</a> · <a href="${esc(st.round.href)}">Arcade: ${esc(st.round.title)}</a>`
          )
          .join(" &nbsp;|&nbsp; ");
        return `
          <li class="diag-evidence-row">
            <div class="diag-evidence-head">
              <strong>${esc(sk.label)}</strong>
              <span class="diag-muted"> (${esc(sk.unitLabel)}) · ${sk.correctCount}/${sk.answeredCount} answered · ${sk.scheduledCount} scheduled</span>
              ${renderStatusBadge(sk.status, sk.statusLabel)}
            </div>
            ${missedText ? `<p class="sample">Missed topic(s): ${esc(missedText)}</p>` : ""}
            <p class="sample">Skipped topic(s): ${esc(skippedText || "Unanswered items in this skill")}</p>
            ${links ? `<p class="diag-evidence-links">${missedText ? "Review &amp; revisit" : "Optional revisit"}: ${links}</p>` : ""}
          </li>
        `;
      })
      .join("");

    return `
      <section class="panel diag-evidence-panel" aria-labelledby="diag-evidence-title">
        <div class="diag-kicker">${leading ? "Start here · Gaps in evidence" : "Incomplete evidence"}</div>
        <h3 id="diag-evidence-title">More evidence needed (${report.moreEvidenceNeeded.length} ${report.moreEvidenceNeeded.length === 1 ? "skill" : "skills"})</h3>
        <p>${
          leading
            ? report.incorrect > 0
              ? "Review the missed and skipped items below. A full check gives you a ranked study plan."
              : "No incorrect responses were recorded in this check, so your next step is to complete the skipped items or revisit these topics to confirm mastery."
            : "Skipped items represent missing evidence rather than confirmed mistakes. Try these items on another attempt or revisit the paired lessons and Arcade rounds below."
        }</p>
        <ul class="rows">${cards}</ul>
      </section>
    `;
  }

  function renderResultsView() {
    const attempt = storage.getAttemptById(state.activeAttemptId);
    if (!attempt) {
      state.routeNotice =
        "That saved diagnostic result could not be found in this browser. Choose a saved attempt below or start a new practice check.";
      state.view = "start";
      return renderStartView();
    }

    const report = engine.hydrateAttemptForDisplay(attempt, bank, { hosted: isHosted });
    const liveFlagSet = new Set(storage.getFlaggedIds());
    const isFlaggedNow = (qid) => liveFlagSet.has(qid);

    const questionNumberMap = new Map();
    report.reviewItems.forEach((it, idx) => questionNumberMap.set(it.id, idx + 1));

    const flaggedTotal = report.reviewItems.filter((it) => isFlaggedNow(it.id)).length;

    let planHtml = "";
    if (report.maintenancePractice) {
      const maintCards = report.maintenanceSteps
        .map(
          (m) => `
            <li class="diag-step-card">
              <p class="diag-step-reason"><strong>${esc(m.unitLabel)}:</strong> ${esc(m.reason)}</p>
              <div class="diag-step-links">
                <a class="diag-target-link" href="${esc(m.lesson.href)}">
                  <span class="diag-target-kind">Refresher lesson</span>
                  <strong>${esc(m.lesson.title)}</strong>
                </a>
                <a class="diag-target-link diag-target-arcade" href="${esc(m.round.href)}">
                  <span class="diag-target-kind">Maintenance round</span>
                  <strong>${esc(m.round.modeLabel)} · ${esc(m.round.title)}</strong>
                </a>
              </div>
            </li>
          `
        )
        .join("");

      planHtml = `
        <section class="panel diag-all-correct" aria-labelledby="diag-plan-title">
          <div class="diag-kicker">All items correct</div>
          <h3 id="diag-plan-title">40 of 40 correct in this check</h3>
          <p>You answered every sampled skill correctly with no safety misses or skipped items. To keep these clinical patterns sharp before finals, try optional maintenance practice across all six units or play a mixed Arcade review.</p>
          <div class="diag-actions">
            <a class="diag-btn-primary" href="${isHosted ? `#arcade?returnResult=${encodeURIComponent(report.attemptId)}` : `assets/arcade.html#returnResult=${encodeURIComponent(report.attemptId)}`}">Open Finals Arcade mixed review</a>
          </div>
          <ul class="diag-step-list">${maintCards}</ul>
        </section>
      `;
    } else if (report.leadWithMissingEvidence) {
      planHtml = renderMoreEvidenceSection(report, true);
    } else {
      const topCards = report.topPriorities
        .map((sk, idx) => renderPriorityCard(sk, idx, questionNumberMap))
        .join("");
      const remainingCards = report.remainingPriorities
        .map((sk, idx) => renderPriorityCard(sk, idx + report.topPriorities.length, questionNumberMap))
        .join("");
      const expandControl =
        report.remainingPriorities.length > 0
          ? `
            <div class="diag-expand-wrap">
              <button type="button" data-diag-action="toggle-more-priorities" aria-expanded="${String(state.expandAllPriorities)}">
                ${
                  state.expandAllPriorities
                    ? "Hide additional priorities"
                    : `Show ${report.remainingPriorities.length} more ${report.remainingPriorities.length === 1 ? "priority" : "priorities"}`
                }
              </button>
            </div>
            ${state.expandAllPriorities ? `<div class="diag-priority-stack">${remainingCards}</div>` : ""}
          `
          : "";

      planHtml = `
        <section aria-labelledby="diag-plan-title">
          <div class="diag-section-head">
            <h3 id="diag-plan-title">Personalized Study Plan</h3>
            <p class="sample">Ranked by safety cues first, then Priority review (0/2), then Review (1/2). After studying a lesson or finishing an Arcade round, use <strong>Return to diagnostic results</strong> or your browser <strong>Back</strong> button to resume this exact plan.</p>
          </div>
          <div class="diag-priority-stack">${topCards}</div>
          ${expandControl}
        </section>
        ${renderMoreEvidenceSection(report, false)}
      `;
    }

    // All six units breakdown
    const unitsHtml = report.unitSummaries
      .map((u) => {
        const skillRows = u.skills
          .map((sk) => {
            const missedNote =
              sk.missedSubskills && sk.missedSubskills.length > 0
                ? `<small>Missed: ${esc(sk.missedSubskills.map((m) => m.subskillLabel).join("; "))}</small>`
                : "";
            return `
              <li class="diag-unit-skill-row">
                <div>
                  <strong>${esc(sk.label)}</strong>
                  <span class="diag-muted"> · ${sk.correctCount}/${sk.answeredCount} answered (${sk.scheduledCount} scheduled)</span>
                  ${missedNote}
                </div>
                ${renderStatusBadge(sk.status, sk.statusLabel)}
              </li>
            `;
          })
          .join("");

        return `
          <div class="panel diag-unit-card">
            <div class="diag-unit-card-head">
              <h4>${esc(u.label)}</h4>
              <span class="diag-muted">${u.correctCount}/${u.answeredCount} answered · ${u.scheduledCount} scheduled${u.skippedCount ? ` · ${u.skippedCount} skipped` : ""}</span>
            </div>
            <ul class="rows">${skillRows}</ul>
          </div>
        `;
      })
      .join("");

    // Answer review section
    const filter = state.resultsFilter;
    const filteredReview = report.reviewItems.filter((it) => {
      if (filter === "missed") return it.status === "incorrect";
      if (filter === "skipped") return it.status === "skipped";
      if (filter === "flagged") return isFlaggedNow(it.id);
      if (filter === "safety") return Boolean(it.isSafetyMiss);
      return true;
    });

    const reviewCardsHtml = filteredReview.length
      ? filteredReview
          .map((it) => {
            const flagged = isFlaggedNow(it.id);
            const unit = unitsById.get(it.unitId);
            const skill = skillsById.get(it.skillId);
            const statusText =
              it.status === "correct"
                ? "Correct"
                : it.status === "incorrect"
                  ? "Incorrect"
                  : it.status === "skipped"
                    ? "Skipped"
                    : "Recorded";

            if (!it.available) {
              return `
                <article class="panel diag-item-review-card">
                  <div class="diag-review-item-head">
                    <div>
                      <span class="diag-kicker">Q${it.index + 1} · ${esc(unit ? unit.label : it.unitId)}</span>
                      <h4>${esc(it.subskillLabel || it.id)}</h4>
                    </div>
                    <div class="diag-review-badges">
                      ${renderStatusBadge(it.status, statusText)}
                      ${it.isSafetyMiss ? renderStatusBadge("safety-review", "Safety cue") : ""}
                    </div>
                  </div>
                  <p class="sample">${esc(it.unavailableMessage)}</p>
                </article>
              `;
            }

            const choiceListHtml = it.choices
              .map((ch) => {
                const isSelected = it.selectedChoiceId === ch.id;
                const isCorrect = it.correctChoiceId === ch.id;
                const isSafetyChoice =
                  Array.isArray(it.safetyCriticalChoiceIds) &&
                  it.safetyCriticalChoiceIds.includes(ch.id);

                const tags = [];
                if (isSelected) tags.push('<span class="diag-choice-tag diag-tag-selected">Your answer</span>');
                if (isCorrect) tags.push('<span class="diag-choice-tag diag-tag-correct">Correct answer</span>');
                if (isSafetyChoice && isSelected) {
                  tags.push('<span class="diag-choice-tag diag-tag-safety">Safety-critical cue</span>');
                } else if (isSafetyChoice) {
                  tags.push('<span class="diag-choice-tag diag-tag-safety-muted">Priority safety review</span>');
                }

                const rowClass = isCorrect
                  ? " is-correct-choice"
                  : isSelected
                    ? " is-wrong-choice"
                    : "";

                return `
                  <li class="diag-review-choice${rowClass}">
                    <div class="diag-review-choice-top">
                      <strong>${esc(ch.label)}.</strong> ${esc(ch.text)}
                      ${tags.length ? `<span class="diag-choice-tags">${tags.join(" ")}</span>` : ""}
                    </div>
                    <p class="diag-rationale">${esc(it.rationales[ch.id] || "")}</p>
                  </li>
                `;
              })
              .join("");

            return `
              <article class="panel diag-item-review-card">
                <div class="diag-review-item-head">
                  <div>
                    <span class="diag-kicker">Q${it.index + 1} · ${esc(unit ? unit.label : it.unitId)} · ${esc(skill ? skill.label : it.skillId)}</span>
                    <h4>${esc(it.subskillLabel)}</h4>
                  </div>
                  <div class="diag-review-badges">
                    ${renderStatusBadge(it.status, statusText)}
                    ${it.isSafetyMiss ? renderStatusBadge("safety-review", "Safety cue") : ""}
                    <button type="button" class="diag-flag-mini" data-diag-review-flag="${esc(it.id)}" aria-pressed="${String(flagged)}">
                      ${flagged ? "★ Flagged" : "☆ Flag"}
                    </button>
                  </div>
                </div>
                <p class="diag-review-stem">${esc(it.stem)}</p>
                ${
                  it.isSafetyMiss && it.safetyRationale
                    ? `<div class="diag-alert diag-alert-safety" role="note"><strong>Why this is flagged for safety review:</strong> ${esc(it.safetyRationale)}</div>`
                    : ""
                }
                <ul class="diag-review-choices">${choiceListHtml}</ul>
                <div class="diag-review-source">
                  <span><strong>Source:</strong> ${esc(it.lessonTarget.title)} — Section: <em>${esc(it.sourceSectionHeading)}</em></span>
                  <div class="diag-review-source-links">
                    <a href="${esc(it.lessonTarget.href)}">Open lesson</a> ·
                    <a href="${esc(it.roundTarget.href)}">Launch Arcade: ${esc(it.roundTarget.title)}</a>
                  </div>
                </div>
                ${renderReviewHistory(`diagnostic:${it.id}`)}
              </article>
            `;
          })
          .join("")
      : `<div class="panel"><p class="sample">No items match the selected filter.</p></div>`;

    const versionWarning = report.versionChanged
      ? `<div class="diag-alert diag-alert-info" role="note"><strong>Archived version:</strong> This attempt was scored under bank v${esc(report.bankVersion)} (current bank is v${esc(bank.bankVersion)}). Original scores and skill labels are preserved without rescoring.</div>`
      : "";

    return `
      <div class="diag-draft-banner" role="note">
        <span class="diag-badge diag-badge-draft">${esc(report.statusLabel)}</span>
        <span>Completed ${esc(formatTimestamp(report.completedAt))} · Bank v${esc(report.bankVersion)} · Attempt ID ${esc(report.attemptId.slice(0, 8))}</span>
      </div>
      ${renderStorageBanners()}
      ${versionWarning}

      <div class="panel diag-results-hero">
        <h2 id="diag-results-heading" tabindex="-1">Results &amp; Study Plan</h2>
        <div class="diag-summary-strip">
          <div class="diag-stat-box diag-stat-primary"><strong>${report.score} / ${report.maxScore}</strong><span>Points (${report.percent}%)</span></div>
          <div class="diag-stat-box"><strong>${report.correct}</strong><span>Correct</span></div>
          <div class="diag-stat-box"><strong>${report.incorrect}</strong><span>Incorrect</span></div>
          <div class="diag-stat-box"><strong>${report.skipped}</strong><span>Skipped</span></div>
          <div class="diag-stat-box"><strong>${flaggedTotal}</strong><span>Flagged</span></div>
          ${report.safetyMisses > 0 ? `<div class="diag-stat-box diag-stat-safety"><strong>${report.safetyMisses}</strong><span>Safety cues</span></div>` : ""}
        </div>
        <div class="diag-actions">
          <button type="button" class="diag-btn-primary" data-diag-action="start-another">Start another attempt</button>
          <button type="button" data-diag-action="view-history">Saved attempts &amp; overview</button>
        </div>
        <p class="sample">Retaking uses this same 40-question practice bank and keeps earlier saved results intact. Remembering a question can improve a later score—focus on explaining why each bedside cue changes the decision.</p>
      </div>

      ${planHtml}

      <section class="diag-units-section" aria-labelledby="diag-units-title">
        <h3 id="diag-units-title">All six N1 units</h3>
        <div class="diag-units-grid">${unitsHtml}</div>
      </section>

      <section class="diag-answer-review" aria-labelledby="diag-answer-review-title">
        <h3 id="diag-answer-review-title">Answer review (${report.reviewItems.length} items)</h3>
        <div class="diag-filter-bar" role="group" aria-label="Filter reviewed answers">
          <button type="button" data-diag-results-filter="all" aria-pressed="${String(filter === "all")}">All (${report.reviewItems.length})</button>
          <button type="button" data-diag-results-filter="missed" aria-pressed="${String(filter === "missed")}">Missed (${report.incorrect})</button>
          <button type="button" data-diag-results-filter="skipped" aria-pressed="${String(filter === "skipped")}">Skipped (${report.skipped})</button>
          <button type="button" data-diag-results-filter="flagged" aria-pressed="${String(filter === "flagged")}">Flagged (${flaggedTotal})</button>
          ${
            report.safetyMisses > 0
              ? `<button type="button" data-diag-results-filter="safety" aria-pressed="${String(filter === "safety")}">Safety misses (${report.safetyMisses})</button>`
              : ""
          }
        </div>
        <div class="diag-review-stack">${reviewCardsHtml}</div>
      </section>
    `;
  }

  function render(moveFocus) {
    let html = "";
    if (state.view === "question") html = renderQuestionView();
    else if (state.view === "review") html = renderPreSubmitReviewView();
    else if (state.view === "results") html = renderResultsView();
    else html = renderStartView();

    container.innerHTML = html;

    if (moveFocus) {
      const focusTarget =
        container.querySelector("#diag-q-heading") ||
        container.querySelector("#diag-review-heading") ||
        container.querySelector("#diag-results-heading") ||
        document.getElementById("diagnostic-assessment-title");
      if (focusTarget) {
        focusTarget.focus({ preventScroll: true });
      }
      window.scrollTo(0, 0);
    }
  }

  function performSubmit() {
    if (state.submitting || !state.draft) return;
    const answered = getAnsweredCount(state.draft);
    if (answered === 0) {
      render(false);
      return;
    }
    state.submitting = true;
    const built = engine.createCompletedAttempt(bank, state.draft, { hosted: isHosted });
    if (!built.ok) {
      state.submitting = false;
      state.routeNotice = built.error || "Unable to submit assessment.";
      render(false);
      return;
    }
    const saved = storage.saveCompletedAttempt(built.attempt, { clearDraftOnSuccess: true });
    state.draft = null;
    state.confirmPartialSubmit = false;
    state.submitting = false;
    state.lastSubmittedAt = Date.now();
    openResult(saved.attempt.attemptId, true);
  }

  container.addEventListener("change", (event) => {
    const radio = event.target.closest('input[type="radio"][name="diag-answer"]');
    if (!radio || !state.draft) return;
    const qid = state.draft.questionOrder[state.draft.currentIndex];
    state.draft.responses[qid] = radio.value;
    storage.saveDraft(state.draft);
    // Update visual selected class & Clear/Next buttons without disrupting keyboard focus on the radio
    container.querySelectorAll(".diag-choice").forEach((lbl) => {
      const input = lbl.querySelector("input");
      lbl.classList.toggle("is-selected", Boolean(input && input.checked));
    });
    const clearBtn = container.querySelector('[data-diag-action="clear-choice"]');
    if (clearBtn) clearBtn.disabled = false;
    const nextBtn = container.querySelector('[data-diag-action="next-question"]');
    if (nextBtn && state.draft.currentIndex < state.draft.questionOrder.length - 1) {
      nextBtn.textContent = "Next question →";
    }
    const answeredEl = container.querySelector(".diag-progress-meta strong");
    if (answeredEl) {
      answeredEl.textContent = `${getAnsweredCount(state.draft)}/${state.draft.questionOrder.length}`;
    }
  });

  container.addEventListener("click", (event) => {
    const openResLink = event.target.closest("[data-diag-open-result]");
    if (openResLink) {
      event.preventDefault();
      openResult(openResLink.dataset.diagOpenResult, true);
      return;
    }

    const jumpBtn = event.target.closest("[data-diag-jump]");
    if (jumpBtn && state.draft) {
      state.draft.currentIndex = Number(jumpBtn.dataset.diagJump) || 0;
      storage.saveDraft(state.draft);
      setView("question", true);
      return;
    }

    const revFilter = event.target.closest("[data-diag-review-filter]");
    if (revFilter) {
      state.reviewFilter = revFilter.dataset.diagReviewFilter;
      render(false);
      container.querySelector(`[data-diag-review-filter="${state.reviewFilter}"]`)?.focus({ preventScroll: true });
      return;
    }

    const resFilter = event.target.closest("[data-diag-results-filter]");
    if (resFilter) {
      state.resultsFilter = resFilter.dataset.diagResultsFilter;
      render(false);
      container.querySelector(`[data-diag-results-filter="${state.resultsFilter}"]`)?.focus({ preventScroll: true });
      return;
    }

    const resFlagBtn = event.target.closest("[data-diag-review-flag]");
    if (resFlagBtn) {
      const qid = resFlagBtn.dataset.diagReviewFlag;
      const next = resFlagBtn.getAttribute("aria-pressed") !== "true";
      storage.setFlag(qid, next);
      render(false);
      const refocus = container.querySelector(`[data-diag-review-flag="${qid}"]`);
      if (refocus) refocus.focus({ preventScroll: true });
      return;
    }

    const btn = event.target.closest("[data-diag-action]");
    if (!btn || btn.disabled) return;
    const action = btn.dataset.diagAction;

    switch (action) {
      case "start-new":
        startNewDraft();
        break;
      case "start-another":
        if (state.lastSubmittedAt && Date.now() - state.lastSubmittedAt < 350) break;
        if (storage.loadDraft(bank)) {
          state.confirmReplaceDraft = true;
          setView("start", true);
        } else {
          startNewDraft();
        }
        break;
      case "resume":
        resumeDraft();
        break;
      case "review-draft":
        state.draft = state.draft || storage.loadDraft(bank);
        state.reviewFilter = "all";
        state.confirmPartialSubmit = false;
        setView("review", true);
        break;
      case "ask-new-draft":
        state.confirmReplaceDraft = true;
        render(false);
        container.querySelector('[data-diag-action="cancel-new-draft"]')?.focus({ preventScroll: true });
        break;
      case "cancel-new-draft":
        state.confirmReplaceDraft = false;
        render(false);
        container.querySelector('[data-diag-action="ask-new-draft"]')?.focus({ preventScroll: true });
        break;
      case "confirm-new-draft":
        startNewDraft();
        break;
      case "ask-clear-data":
        state.confirmClearData = true;
        render(false);
        container.querySelector('[data-diag-action="cancel-clear-data"]')?.focus({ preventScroll: true });
        break;
      case "cancel-clear-data":
        state.confirmClearData = false;
        render(false);
        container.querySelector('[data-diag-action="ask-clear-data"]')?.focus({ preventScroll: true });
        break;
      case "confirm-clear-data":
        storage.clearAllDiagnosticData();
        state.draft = null;
        state.activeAttemptId = null;
        state.confirmClearData = false;
        state.routeNotice = "Saved diagnostic data on this browser has been cleared.";
        setView("start", true);
        break;
      case "prev-question":
        if (state.draft && state.draft.currentIndex > 0) {
          state.draft.currentIndex--;
          storage.saveDraft(state.draft);
          render(true);
        }
        break;
      case "next-question":
        if (state.draft) {
          if (state.draft.currentIndex < state.draft.questionOrder.length - 1) {
            state.draft.currentIndex++;
            storage.saveDraft(state.draft);
            render(true);
          } else {
            state.reviewFilter = "all";
            state.confirmPartialSubmit = false;
            setView("review", true);
          }
        }
        break;
      case "open-review":
        state.reviewFilter = "all";
        state.confirmPartialSubmit = false;
        setView("review", true);
        break;
      case "back-to-question":
        setView("question", true);
        break;
      case "exit-to-start":
        if (state.draft) storage.saveDraft(state.draft);
        setView("start", true);
        break;
      case "toggle-flag":
        if (state.draft) {
          const qid = state.draft.questionOrder[state.draft.currentIndex];
          const set = new Set(state.draft.flaggedIds || []);
          const next = !set.has(qid);
          if (next) set.add(qid);
          else set.delete(qid);
          state.draft.flaggedIds = Array.from(set);
          storage.setFlag(qid, next);
          storage.saveDraft(state.draft);
          render(false);
          const flagBtn = container.querySelector('[data-diag-action="toggle-flag"]');
          if (flagBtn) flagBtn.focus({ preventScroll: true });
        }
        break;
      case "clear-choice":
        if (state.draft) {
          const qid = state.draft.questionOrder[state.draft.currentIndex];
          delete state.draft.responses[qid];
          storage.saveDraft(state.draft);
          render(false);
          const firstRadio = container.querySelector('input[type="radio"][name="diag-answer"]');
          if (firstRadio) firstRadio.focus({ preventScroll: true });
        }
        break;
      case "submit-attempt":
        if (state.draft) {
          const answered = getAnsweredCount(state.draft);
          if (answered === 0) {
            state.routeNotice = "Answer at least one question before submitting your practice check.";
            render(false);
            container.querySelector('[data-diag-action="back-to-question"]')?.focus({ preventScroll: true });
            return;
          }
          if (answered < state.draft.questionOrder.length) {
            state.confirmPartialSubmit = true;
            render(false);
            container.querySelector('[data-diag-action="confirm-submit"]')?.focus({ preventScroll: true });
            return;
          }
          performSubmit();
        }
        break;
      case "confirm-submit":
        btn.disabled = true;
        performSubmit();
        break;
      case "cancel-submit":
        state.confirmPartialSubmit = false;
        render(false);
        container.querySelector('[data-diag-action="submit-attempt"]')?.focus({ preventScroll: true });
        break;
      case "toggle-more-priorities":
        state.expandAllPriorities = !state.expandAllPriorities;
        render(false);
        container.querySelector('[data-diag-action="toggle-more-priorities"]')?.focus({ preventScroll: true });
        break;
      case "view-history":
        if (state.lastSubmittedAt && Date.now() - state.lastSubmittedAt < 350) break;
        state.routeNotice = "";
        setView("start", true);
        break;
      default:
        break;
    }
  });

  function handleRoute(rawHash) {
    const hash = typeof rawHash === "string" ? rawHash : location.hash;
    const [base, queryPart] = hash.split("?");
    if (base !== "#diagnostic-assessment") return;

    const params = new URLSearchParams(queryPart || "");
    const resultId = engine.sanitizeToken(params.get("result") || "");
    if (params.has("result")) {
      if (!resultId) {
        state.activeAttemptId = null;
        state.routeNotice =
          "The linked diagnostic result ID was invalid. Choose a saved attempt below or start a new practice check.";
        state.view = "start";
        render(false);
        return;
      }
      openResult(resultId, false);
      return;
    }

    // Default entry to #diagnostic-assessment
    if (state.view === "results") {
      state.view = "start";
    }
    state.routeNotice = "";
    render(false);
  }

  root.NSHDiagnosticUI = {
    handleRoute,
    getStorageStatus: () => storage.getStatus(),
    getBank: () => bank,
    buildAccountPayload: (attemptId, opts) => {
      const att = storage.getAttemptById(attemptId);
      return att ? engine.buildAccountAttemptPayload(att, opts) : null;
    },
  };

  window.addEventListener("hashchange", () => handleRoute(location.hash));
  handleRoute(location.hash);
})(typeof globalThis !== "undefined" ? globalThis : this);
