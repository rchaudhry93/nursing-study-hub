/* Lesson-to-practice navigation & return-to-lesson scroll restoration (E011-E012).
 * Uses diagnostic practice links and reviewed lesson-to-Arcade links.
 * Opt-in ?demoMappings=1 renders clearly marked dummy nonclinical placeholders for unmapped lessons.
 */
(function () {
  "use strict";
  const LESSON_RETURN_KEY = "nsh-lesson-return-v1";
  const MAX_RETURN_AGE_MS = 2 * 60 * 60 * 1000;
  const SAFE_LESSON_ID = /^[a-z0-9-]+\/[a-z0-9-]+$/;
  let lastRenderedDemoMode = null;

  const UNIT_TO_TOPIC = {
    "ron-bio": "RON/BIO",
    "oxygen-circulation": "Oxygenation and Circulation",
    "neuromuscular-skeletal-sensory": "Neuro, Sensory, Mobility and Skin",
    "protection-and-regulation": "Protection and Regulation",
    "maternal-newborn-reproduction": "Maternity and Newborn",
    "ndee": "Nutrition, Diabetes, Fluids and Elimination",
  };

  function readSession(key) {
    try {
      const raw = sessionStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function writeSession(key, value) {
    try {
      if (value == null) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }

  function lessonIdToConvikaHash(lessonId) {
    return "#learn-" + lessonId.replace("/", "--");
  }

  function convikaIdToLessonId(sectionId) {
    if (!sectionId || !sectionId.startsWith("learn-") || !sectionId.includes("--")) return "";
    const candidate = sectionId.slice("learn-".length).replace("--", "/");
    return SAFE_LESSON_ID.test(candidate) ? candidate : "";
  }

  const LESSON_ROUNDS = {
    "maternal-newborn-reproduction/contraception-and-preconception": ["recall-what-does-aches-flag-for-combined-hormonal-contraceptive-users","recall-how-do-copper-and-hormonal-iuds-commonly-affect-bleeding"],
    "maternal-newborn-reproduction/menstrual-cycle-and-menopause": ["recall-how-is-menopause-typically-identified-clinically"],
    "maternal-newborn-reproduction/pregnancy-signs-and-development": ["match-recognize-the-pregnancy-signs","sort-classify-pregnancy-findings"],
    "maternal-newborn-reproduction/prenatal-teaching-medicines-and-feeding": ["cases-medication-reconciliation-at-ten-weeks"],
    "ndee/diabetes-over-time": ["cases-a-dark-patch-under-the-boot","recall-what-does-a1c-measure"],
    "ndee/glucose-regulation-and-diabetes": ["symptoms-low-versus-high-blood-glucose"],
    "ndee/kidney-stones": ["symptoms-bladder-infection-kidney-infection-and-stones"],
    "ndee/medication-lab-trends": ["cases-morning-heart-medicines","symptoms-cardiovascular-medication-reactions"],
    "ndee/raas": ["recall-how-does-raas-respond-to-reduced-renal-perfusion"],
    "ndee/upper-gi-nausea-and-diarrhea": ["cases-after-repeated-vomiting","detective-recognize-hypovolemia-after-gi-loss"],
    "ndee/urinary-assessment-and-uti": ["cases-flank-pain-with-chills","cases-frequent-small-leaks","symptoms-four-urinary-leakage-patterns"],
    "neuromuscular-skeletal-sensory/eye-care-and-medications": ["cases-a-new-eye-prescription"],
    "neuromuscular-skeletal-sensory/hearing-and-vestibular": ["symptoms-hearing-and-vertigo","hard-detective-localizing-conductive-hearing-loss"],
    "neuromuscular-skeletal-sensory/immobility-contractures-bone": ["symptoms-limb-complications","recall-how-can-immobility-affect-lungs-bowels-and-muscles"],
    "neuromuscular-skeletal-sensory/protecting-vision": ["clusters-separate-four-eye-problems","match-recognize-the-eye-condition","symptoms-other-vision-changes"],
    "oxygen-circulation/anemia-and-oxygen-carrying": ["symptoms-anemia-patterns","sort-sort-the-anemia-cues"],
    "oxygen-circulation/blood-gases": ["cases-the-blood-gas-changed","symptoms-metabolic-and-respiratory-acid-base-patterns"],
    "oxygen-circulation/lung-sounds": ["sort-distinguish-breath-sounds-from-delivery-devices","recall-what-do-crackles-wheezes-and-stridor-suggest"],
    "oxygen-circulation/osa-upper-airway": ["recall-what-pattern-suggests-obstructive-sleep-apnea","recall-how-does-cpap-help-in-obstructive-sleep-apnea"],
    "oxygen-circulation/pressure-and-diuretics": ["cases-first-walk-of-the-morning","symptoms-high-versus-low-blood-pressure"],
    "protection-and-regulation/bleeding-and-anticoagulants": ["cases-a-reassuring-inr"],
    "protection-and-regulation/lab-trends": ["detective-recognize-deterioration-with-infection"],
    "protection-and-regulation/pain-and-reversal": ["cases-quiet-after-pain-relief"],
    "protection-and-regulation/stress-and-adaptation": ["sequence-order-the-stress-stages","recall-how-does-the-hpa-axis-stress-response-differ-from-the-sympathetic-adrenal-medullary-response"],
    "protection-and-regulation/surgery-and-anesthesia": ["cases-changes-during-anesthesia","recall-why-does-the-surgical-team-do-a-time-out"],
    "protection-and-regulation/vaccination-and-immunization": ["recall-how-do-vaccination-and-immunization-differ","recall-what-screening-matters-before-vaccination"],
    "ron-bio/grief-palliative-hospice": ["recall-how-do-palliative-care-and-hospice-differ","match-communication-and-coping"],
    "ron-bio/mental-health-coping-aging": ["detective-spot-possible-delirium","sort-compare-delirium-with-dementia"],
    "ron-bio/nursing-roles-and-settings": ["clusters-roles-in-patient-care"],
  };

  function buildConfirmedIndex() {
    const bank = window.NSHDiagnosticBank || window.NSH_DIAGNOSTIC_BANK;
    const byLesson = new Map();
    if (!bank) return byLesson;
    const catalog = bank.roundCatalog || {};
    const reviewedRows = Object.entries(LESSON_ROUNDS).flatMap(([lessonId, keys]) =>
      keys.map(roundKey => ({ lessonId, roundKey })));
    const rows = [...(bank.items || []), ...(bank.maintenancePractice || []), ...reviewedRows];
    for (const row of rows) {
      if (!row || !SAFE_LESSON_ID.test(row.lessonId || "") || !row.roundKey) continue;
      let list = byLesson.get(row.lessonId);
      if (!list) {
        list = [];
        byLesson.set(row.lessonId, list);
      }
      if (!list.some(item => item.roundKey === row.roundKey)) {
        const meta = catalog[row.roundKey] || {};
        list.push({
          roundKey: row.roundKey,
          title: meta.title || row.roundKey,
          mode: meta.mode || "Arcade",
        });
      }
    }
    for (const list of byLesson.values()) {
      list.sort((a, b) => a.roundKey.localeCompare(b.roundKey));
    }
    return byLesson;
  }

  function isDemoMode() {
    const search = (location.search || "") + "&" + (location.hash.split("?")[1] || "");
    return /(?:^|[?&])demoMappings=1(?:&|$)/.test(search);
  }

  function saveReturnPosition(lessonId, returnHash, explicitScrollY) {
    if (!SAFE_LESSON_ID.test(lessonId)) return;
    const scrollY = typeof explicitScrollY === "number"
      ? Math.max(0, Math.round(explicitScrollY))
      : Math.round(window.scrollY || 0);
    writeSession(LESSON_RETURN_KEY, {
      lessonId,
      returnHash,
      scrollY,
      ts: Date.now(),
    });
  }

  function consumeReturnPosition(lessonId) {
    const saved = readSession(LESSON_RETURN_KEY);
    if (!saved || saved.lessonId !== lessonId) return null;
    writeSession(LESSON_RETURN_KEY, null);
    if (typeof saved.ts === "number" && Date.now() - saved.ts > MAX_RETURN_AGE_MS) {
      return null;
    }
    return saved;
  }

  function renderLibraryPracticeBars() {
    const index = buildConfirmedIndex();
    const demo = isDemoMode();
    lastRenderedDemoMode = demo;
    const pages = document.querySelectorAll("section.library-page");
    for (const page of pages) {
      const lessonId = convikaIdToLessonId(page.id);
      if (!lessonId) continue;
      const reader = page.querySelector(".library-reader");
      if (!reader) continue;
      for (const old of reader.querySelectorAll(".lesson-practice-bar")) old.remove();

      const unit = lessonId.split("/")[0];
      const topic = UNIT_TO_TOPIC[unit] || "";
      const rounds = index.get(lessonId) || [];

      function buildBar(placement) {
        const bar = document.createElement("aside");
        bar.className = "lesson-practice-bar lesson-practice-" + placement;
        bar.setAttribute("aria-label", "Practice for this lesson");

        const head = document.createElement("div");
        head.className = "lesson-practice-head";
        head.textContent = rounds.length
          ? "Confirmed practice for this lesson"
          : "Unit practice for this lesson";
        bar.append(head);

        const actions = document.createElement("div");
        actions.className = "lesson-practice-actions";

        for (const r of rounds) {
          const a = document.createElement("a");
          a.className = "practice-chip confirmed-round";
          a.href = "#arcade?round=" + encodeURIComponent(r.roundKey) + "&returnLesson=" + encodeURIComponent(lessonId);
          a.textContent = "Arcade: " + r.title;
          a.dataset.roundKey = r.roundKey;
          a.addEventListener("click", () => saveReturnPosition(lessonId, lessonIdToConvikaHash(lessonId)));
          actions.append(a);
        }

        if (topic) {
          const fc = document.createElement("a");
          fc.className = "practice-chip unit-flashcards";
          fc.href = "#flashcards?topic=" + encodeURIComponent(topic) + "&returnLesson=" + encodeURIComponent(lessonId);
          fc.textContent = "Unit Flashcards (" + topic + ")";
          fc.addEventListener("click", () => saveReturnPosition(lessonId, lessonIdToConvikaHash(lessonId)));
          actions.append(fc);
        }

        if (!rounds.length && demo) {
          const synth = document.createElement("span");
          synth.className = "practice-chip synthetic-demo";
          synth.setAttribute("data-synthetic-demo", "true");
          synth.textContent = "Prototype · Synthetic Example Round A (Nonclinical Placeholder)";
          actions.append(synth);
        }

        bar.append(actions);
        return bar;
      }

      const nav = reader.querySelector('nav[aria-label="Lesson navigation"]');
      const topBar = buildBar("top");
      if (nav) nav.after(topBar);
      else reader.prepend(topBar);

      const jumpNav = reader.querySelector("nav.jump");
      const bottomBar = buildBar("bottom");
      if (jumpNav) jumpNav.before(bottomBar);
      else reader.append(bottomBar);
    }
  }

  function enhanceLearningCenterIndex() {
    const index = buildConfirmedIndex();
    const lc = document.getElementById("learning-center");
    if (!lc) return;
    const isConvika = Boolean(document.querySelector("section.library-page"));
    for (const link of lc.querySelectorAll("details li > a.resource-link")) {
      const li = link.closest("li");
      if (!li || li.querySelector(".lc-practice-inline")) continue;
      const href = link.getAttribute("href") || "";
      const lessonId = href
        .replace(/^#learn-/, "").replace("--", "/")
        .replace(/^learning-center\//, "").replace(/\.html$/, "");
      if (!SAFE_LESSON_ID.test(lessonId)) continue;
      const rounds = index.get(lessonId) || [];
      if (!rounds.length) continue;

      const wrap = document.createElement("span");
      wrap.className = "lc-practice-inline";
      for (const r of rounds) {
        const a = document.createElement("a");
        a.className = "lc-practice-link";
        a.href = isConvika
          ? ("#arcade?round=" + encodeURIComponent(r.roundKey) + "&returnLesson=" + encodeURIComponent(lessonId))
          : ("assets/arcade.html#round=" + encodeURIComponent(r.roundKey) + "&returnLesson=" + encodeURIComponent(lessonId));
        a.textContent = "Practice: " + r.title;
        a.addEventListener("click", () => saveReturnPosition(lessonId, isConvika ? lessonIdToConvikaHash(lessonId) : "#learning-center", 0));
        wrap.append(a);
      }
      li.append(wrap);
    }
  }

  window.NSHLessonPractice = {
    SAFE_LESSON_ID,
    UNIT_TO_TOPIC,
    lessonIdToConvikaHash,
    convikaIdToLessonId,
    saveReturnPosition,
    consumeReturnPosition,
    renderLibraryPracticeBars,
    enhanceLearningCenterIndex,
  };

  renderLibraryPracticeBars();
  enhanceLearningCenterIndex();
  window.addEventListener("hashchange", () => {
    if (document.querySelector("section.library-page") && isDemoMode() !== lastRenderedDemoMode) {
      renderLibraryPracticeBars();
    }
  });
})();
