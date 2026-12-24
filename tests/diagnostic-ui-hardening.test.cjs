"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");

function bootDiagnosticUi({ nowFn = () => Date.now(), initialStore = {} } = {}) {
  const bankCode = fs.readFileSync(path.join(ROOT, "assets/diagnostic-bank.js"), "utf8");
  const engineCode = fs.readFileSync(path.join(ROOT, "assets/diagnostic-engine.js"), "utf8");
  const uiCode = fs.readFileSync(path.join(ROOT, "assets/diagnostic-ui.js"), "utf8");

  const store = new Map(Object.entries(initialStore));
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(String(k), String(v)),
    removeItem: (k) => store.delete(k),
  };

  let lastFocusedSelector = "";
  const containerListeners = new Map();
  const container = {
    innerHTML: "",
    addEventListener(type, fn) {
      if (!containerListeners.has(type)) containerListeners.set(type, []);
      containerListeners.get(type).push(fn);
    },
    querySelector(sel) {
      if (sel === ".diag-progress-meta strong") return { textContent: "" };
      const attrMatch = sel.match(/^\[([a-z0-9-]+)="([^"]+)"\]$/i);
      if (attrMatch && this.innerHTML.includes(`${attrMatch[1]}="${attrMatch[2]}"`)) {
        return {
          disabled: false,
          focus() {
            lastFocusedSelector = sel;
          },
        };
      }
      if (sel.startsWith("#") && this.innerHTML.includes(`id="${sel.slice(1)}"`)) {
        return {
          focus() {
            lastFocusedSelector = sel;
          },
        };
      }
      if (sel === 'input[type="radio"][name="diag-answer"]' && this.innerHTML.includes('name="diag-answer"')) {
        return {
          focus() {
            lastFocusedSelector = sel;
          },
        };
      }
      return null;
    },
    querySelectorAll() {
      return [];
    },
  };

  const sandbox = {
    location: { hash: "#diagnostic-assessment", protocol: "http:" },
    history: {
      replaceState(_s, _t, url) {
        sandbox.location.hash = "#" + (String(url).split("#")[1] || "");
      },
    },
    localStorage,
    Date: Object.assign(function (...a) {
      return new Date(...a);
    }, { now: nowFn }),
    URLSearchParams,
    scrollTo() {},
    addEventListener() {},
    document: {
      getElementById(id) {
        if (id === "diagnostic-app") return container;
        if (id === "diagnostic-assessment-title") {
          return {
            focus() {
              lastFocusedSelector = "#" + id;
            },
          };
        }
        return null;
      },
    },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  vm.runInNewContext(bankCode, sandbox);
  vm.runInNewContext(engineCode, sandbox);
  vm.runInNewContext(uiCode, sandbox);

  function clickAction(action) {
    const target = {
      disabled: false,
      dataset: { diagAction: action },
      getAttribute: () => "false",
      closest(sel) {
        if (sel === "[data-diag-action]") return this;
        return null;
      },
    };
    for (const fn of containerListeners.get("click") || []) {
      fn({ target, preventDefault() {} });
    }
    return target;
  }

  function clickFilter(kind, value) {
    const attr = kind === "review" ? "data-diag-review-filter" : "data-diag-results-filter";
    const key = kind === "review" ? "diagReviewFilter" : "diagResultsFilter";
    const target = {
      disabled: false,
      dataset: { [key]: value },
      closest(sel) {
        if (sel === `[${attr}]`) return this;
        return null;
      },
    };
    for (const fn of containerListeners.get("click") || []) {
      fn({ target, preventDefault() {} });
    }
  }

  function selectFirstValidChoice() {
    const match = container.innerHTML.match(/name="diag-answer"\s+value="([^"]+)"/);
    assert.ok(match, "Expected rendered question radio choice");
    const choiceId = match[1];
    const target = {
      value: choiceId,
      closest(sel) {
        if (sel === 'input[type="radio"][name="diag-answer"]') return this;
        return null;
      },
    };
    for (const fn of containerListeners.get("change") || []) {
      fn({ target });
    }
    return choiceId;
  }

  return {
    container,
    store,
    bank: sandbox.NSHDiagnosticBank,
    engine: sandbox.NSHDiagnosticEngine,
    clickAction,
    clickFilter,
    selectFirstValidChoice,
    getLastFocused: () => lastFocusedSelector,
  };
}

test("diagnostic-ui.js restores focus across confirmation/filter/priority toggles, blocks <350ms post-submit click-through, and handles 0-answered submit safely", () => {
  let clock = 1_766_500_000_000;
  const ui = bootDiagnosticUi({ nowFn: () => clock });

  // Start attempt -> Review with 0 answers -> submit-attempt surfaces explicit notice & focuses back-to-question
  ui.clickAction("start-new");
  ui.clickAction("open-review");
  ui.clickFilter("review", "unanswered");
  assert.equal(ui.getLastFocused(), '[data-diag-review-filter="unanswered"]');
  ui.clickAction("submit-attempt");
  assert.match(ui.container.innerHTML, /Answer at least one question before submitting/);
  assert.equal(ui.getLastFocused(), '[data-diag-action="back-to-question"]');

  // Answer 1 question with valid choice ID -> Review -> partial submit confirmation focuses confirm-submit; cancel focuses submit-attempt
  ui.clickAction("back-to-question");
  ui.selectFirstValidChoice();
  ui.clickAction("open-review");
  ui.clickAction("submit-attempt");
  assert.equal(ui.getLastFocused(), '[data-diag-action="confirm-submit"]');
  ui.clickAction("cancel-submit");
  assert.equal(ui.getLastFocused(), '[data-diag-action="submit-attempt"]');

  // Confirm submit -> immediately fire <350ms click-through on view-history and start-another (at +120ms) -> stays on Results & Study Plan
  ui.clickAction("submit-attempt");
  ui.clickAction("confirm-submit");
  assert.match(ui.container.innerHTML, /Results &amp; Study Plan/);
  clock += 120;
  ui.clickAction("view-history");
  ui.clickAction("start-another");
  assert.match(ui.container.innerHTML, /Results &amp; Study Plan/, "Rapid <350ms double-tap must NOT dismiss Results screen");

  // Results filter pill keeps focus on active filter button
  ui.clickFilter("results", "skipped");
  assert.equal(ui.getLastFocused(), '[data-diag-results-filter="skipped"]');

  // After >= 350ms, clicking view-history intentionally navigates to overview
  clock += 300;
  ui.clickAction("view-history");
  assert.doesNotMatch(ui.container.innerHTML, /Results &amp; Study Plan/);

  // Clear-data confirmation & cancel focus restoration
  ui.clickAction("ask-clear-data");
  assert.equal(ui.getLastFocused(), '[data-diag-action="cancel-clear-data"]');
  ui.clickAction("cancel-clear-data");
  assert.equal(ui.getLastFocused(), '[data-diag-action="ask-clear-data"]');
});

test("diagnostic saved-state safety: sanitizes stale/corrupt draft choice IDs, array-corrupted flags, and damaged snapshot review items without crashing or modifying bank items", () => {
  const probe = bootDiagnosticUi();
  const order = probe.engine.buildQuestionOrder(probe.bank, 0);
  const firstQ = order[0];

  const badDraft = {
    schemaVersion: 1,
    attemptId: "draft-corrupt-choice-01",
    assessmentId: probe.bank.assessmentId,
    assessmentVersion: "1",
    bankVersion: probe.bank.bankVersion,
    scoringVersion: "1",
    questionOrder: order,
    responses: {
      [firstQ]: "STALE-NONEXISTENT-CHOICE-ID",
      "unknown-question-id": "bogus",
    },
    flaggedIds: [firstQ, "unknown-question-id", 42],
  };

  // Build one valid completed attempt, then corrupt one itemReviewSnapshot's choices/rationales in storage
  const validChoice = probe.bank.items.find((it) => it.id === firstQ).choices[0].id;
  const built = probe.engine.createCompletedAttempt(probe.bank, {
    ...badDraft,
    attemptId: "att-corrupt-snap-01",
    responses: { [firstQ]: validChoice },
  });
  assert.equal(built.ok, true);
  built.attempt.snapshot.itemReviewSnapshots[firstQ].choices = null;
  built.attempt.snapshot.itemReviewSnapshots[firstQ].rationales = null;

  const ui = bootDiagnosticUi({
    initialStore: {
      "nsh-diagnostic-v1:draft": JSON.stringify(badDraft),
      "nsh-diagnostic-v1:flags": JSON.stringify({ schemaVersion: 1, flags: ["unexpected", "array"] }),
      "nsh-diagnostic-v1:attempts": JSON.stringify({ schemaVersion: 1, attempts: [built.attempt] }),
    },
  });

  // Stale choice ID is dropped rather than falsely reported as 1 of 40 answered
  assert.match(ui.container.innerHTML, /answered <strong>0 of 40<\/strong> questions/);
  assert.match(ui.container.innerHTML, /Ignored unrecognized answer selections/);

  // Opening the attempt with a damaged embedded itemReviewSnapshot gracefully falls back without throwing TypeError
  ui.store.set("nsh-diagnostic-v1:attempts", JSON.stringify({ schemaVersion: 1, attempts: [built.attempt] }));
  const hydrated = ui.engine.hydrateAttemptForDisplay(built.attempt, ui.bank, { hosted: false });
  assert.equal(hydrated.reviewItems.length, 40);
  assert.ok(Array.isArray(hydrated.reviewItems[0].choices));
});
