/* N1 Diagnostic Assessment — Pure Scoring, Study Plan, Persistence & Sync-Contract Engine
 * Dependency-free UMD module for browser (local + Convika inline) and Node.js testing.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.NSHDiagnosticEngine = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const SCHEMA_VERSION = 1;
  const STORAGE_KEYS = Object.freeze({
    draft: "nsh-diagnostic-v1:draft",
    attempts: "nsh-diagnostic-v1:attempts",
    flags: "nsh-diagnostic-v1:flags",
  });

  const STATUS_META = Object.freeze({
    "safety-review": { label: "Safety review", rank: 0, isPriority: true },
    "priority-review": { label: "Priority review", rank: 1, isPriority: true },
    review: { label: "Review", rank: 2, isPriority: true },
    "more-evidence-needed": { label: "More evidence needed", rank: 3, isPriority: false },
    strength: { label: "Strength in this check", rank: 4, isPriority: false },
  });

  const SAFE_ID_PATTERN = /^[A-Za-z0-9_-]{1,80}$/;

  function sanitizeToken(value) {
    if (typeof value !== "string") return "";
    return SAFE_ID_PATTERN.test(value) ? value : "";
  }

  function createAttemptId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    const bytes = new Uint8Array(16);
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < 16; i++) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  function seededRandom(seed) {
    let a = (Number(seed) || 1) >>> 0;
    return function next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * Build a reproducible mixed-topic presentation order across all 6 units.
   * Interleaves slot 0 of every skill across units in the first half, then slot 1 in the second half,
   * so items from the same skill are never adjacent and all 6 units appear early.
   */
  function buildQuestionOrder(bank, seed) {
    const unitOrder = bank.units.map((u) => u.id);
    const skillsByUnit = new Map(unitOrder.map((uid) => [uid, []]));
    for (const skill of bank.skills) {
      if (!skillsByUnit.has(skill.unitId)) skillsByUnit.set(skill.unitId, []);
      skillsByUnit.get(skill.unitId).push(skill);
    }

    const firstPass = [];
    const secondPass = [];
    const maxSkillsPerUnit = Math.max(...Array.from(skillsByUnit.values(), (arr) => arr.length), 0);

    for (let row = 0; row < maxSkillsPerUnit; row++) {
      for (const uid of unitOrder) {
        const list = skillsByUnit.get(uid) || [];
        const skill = list[row];
        if (!skill) continue;
        if (skill.slotIds[0]) firstPass.push(skill.slotIds[0]);
      }
    }
    // Reverse unit traversal on second pass for balanced spacing across units and skills
    const reversedUnits = [...unitOrder].reverse();
    for (let row = 0; row < maxSkillsPerUnit; row++) {
      for (const uid of reversedUnits) {
        const list = skillsByUnit.get(uid) || [];
        const skill = list[row];
        if (!skill) continue;
        if (skill.slotIds[1]) secondPass.push(skill.slotIds[1]);
      }
    }

    if (seed && Number(seed) > 0) {
      const rand = seededRandom(seed);
      const shuffleBlock = (arr) => {
        const copy = [...arr];
        for (let i = copy.length - 1; i > 0; i--) {
          const j = Math.floor(rand() * (i + 1));
          [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
      };
      return [...shuffleBlock(firstPass), ...shuffleBlock(secondPass)];
    }

    return [...firstPass, ...secondPass];
  }

  function resolveLessonTarget(bank, lessonId, unitId, options) {
    const opts = options || {};
    const isHosted = Boolean(opts.hosted);
    const returnResultId = sanitizeToken(opts.returnResultId || "");
    const lesson = bank && bank.lessonCatalog ? bank.lessonCatalog[lessonId] : null;
    const unit = (bank && bank.units ? bank.units.find((u) => u.id === unitId) : null) || null;

    if (lesson) {
      const localHref = returnResultId
        ? `${lesson.localHref}?returnResult=${encodeURIComponent(returnResultId)}`
        : lesson.localHref;
      const hostedHref = returnResultId
        ? `${lesson.hostedHref}?returnResult=${encodeURIComponent(returnResultId)}`
        : lesson.hostedHref;
      return {
        valid: true,
        stale: false,
        id: lesson.id,
        title: lesson.title,
        unitId: lesson.unitId,
        localHref,
        hostedHref,
        href: isHosted ? hostedHref : localHref,
        fallbackLabel: "",
      };
    }

    const fallbackAnchor = unit ? unit.hostedHref : "#learning-center";
    const unitLabel = unit ? `${unit.label} lessons` : "Learning Center";
    return {
      valid: false,
      stale: true,
      id: lessonId || "",
      title: `Browse ${unitLabel}`,
      unitId: unitId || "",
      localHref: fallbackAnchor,
      hostedHref: fallbackAnchor,
      href: fallbackAnchor,
      fallbackLabel: `Mapped lesson unavailable — opens ${unitLabel}`,
    };
  }

  function resolveRoundTarget(bank, roundKey, unitId, options) {
    const opts = options || {};
    const isHosted = Boolean(opts.hosted);
    const returnResultId = sanitizeToken(opts.returnResultId || "");
    const round = bank && bank.roundCatalog ? bank.roundCatalog[roundKey] : null;

    if (round) {
      const localParams = returnResultId
        ? `round=${encodeURIComponent(round.key)}&returnResult=${encodeURIComponent(returnResultId)}`
        : `round=${encodeURIComponent(round.key)}`;
      const hostedParams = returnResultId
        ? `round=${encodeURIComponent(round.key)}&returnResult=${encodeURIComponent(returnResultId)}`
        : `round=${encodeURIComponent(round.key)}`;
      const localHref = `assets/arcade.html#${localParams}`;
      const hostedHref = `#arcade?${hostedParams}`;
      return {
        valid: true,
        stale: false,
        key: round.key,
        title: round.title,
        mode: round.mode,
        modeLabel: round.modeLabel,
        difficulty: round.difficulty,
        unitIndex: round.unitIndex,
        localHref,
        hostedHref,
        href: isHosted ? hostedHref : localHref,
        fallbackLabel: "",
      };
    }

    const localFallback = returnResultId
      ? `assets/arcade.html#returnResult=${encodeURIComponent(returnResultId)}`
      : "assets/arcade.html";
    const hostedFallback = returnResultId
      ? `#arcade?returnResult=${encodeURIComponent(returnResultId)}`
      : "#arcade";
    return {
      valid: false,
      stale: true,
      key: roundKey || "",
      title: "Browse N1 Finals Arcade",
      mode: "",
      modeLabel: "Arcade",
      difficulty: "core",
      unitIndex: -1,
      localHref: localFallback,
      hostedHref: hostedFallback,
      href: isHosted ? hostedFallback : localFallback,
      fallbackLabel: "Mapped Arcade round unavailable — opens Arcade browse",
    };
  }

  function buildPracticeStepsForSkill(bank, missedItems, unitId, targetOptions) {
    const sortedMissed = [...missedItems].sort((a, b) => {
      if (a.isSafetyMiss !== b.isSafetyMiss) return a.isSafetyMiss ? -1 : 1;
      return a.slotIndex - b.slotIndex;
    });

    const dedup = new Map();
    const steps = [];

    for (const entry of sortedMissed) {
      const pairKey = `${entry.lessonId}::${entry.roundKey}`;
      if (dedup.has(pairKey)) {
        const existing = dedup.get(pairKey);
        existing.questionIds.push(entry.questionId);
        existing.subskills.push(entry.subskillLabel);
        existing.objectives.push(entry.objective);
        if (entry.isSafetyMiss) existing.isSafetyRelated = true;
        continue;
      }
      const lessonTarget = resolveLessonTarget(bank, entry.lessonId, unitId, targetOptions);
      const roundTarget = resolveRoundTarget(bank, entry.roundKey, unitId, targetOptions);
      const step = {
        pairKey,
        lessonId: entry.lessonId,
        roundKey: entry.roundKey,
        lesson: lessonTarget,
        round: roundTarget,
        isSafetyRelated: Boolean(entry.isSafetyMiss),
        questionIds: [entry.questionId],
        subskills: [entry.subskillLabel],
        objectives: [entry.objective],
        reason: entry.studyCuePrompt || `Review ${lessonTarget.title} to identify which cue changes the decision, play ${roundTarget.title}, then explain what to reassess.`,
      };
      dedup.set(pairKey, step);
      steps.push(step);
    }

    return steps;
  }

  /**
   * Score an attempt against the supplied item bank according to ASSESSMENT-SPEC.md.
   */
  function scoreAttempt(bank, responses, options) {
    const opts = options || {};
    const responseMap = responses && typeof responses === "object" ? responses : {};
    const targetOptions = {
      hosted: Boolean(opts.hosted),
      returnResultId: opts.returnResultId || "",
    };

    const itemsById = new Map(bank.items.map((item) => [item.id, item]));
    const unitsById = new Map(bank.units.map((u) => [u.id, u]));

    let correctCount = 0;
    let incorrectCount = 0;
    let skippedCount = 0;
    let safetyMissCount = 0;
    const itemResults = {};

    for (const item of bank.items) {
      const rawSelected = responseMap[item.id];
      const validChoiceIds = new Set(item.choices.map((c) => c.id));
      const selectedChoiceId =
        typeof rawSelected === "string" && validChoiceIds.has(rawSelected) ? rawSelected : null;

      let status = "skipped";
      let isSafetyMiss = false;

      if (selectedChoiceId === null) {
        skippedCount++;
      } else if (selectedChoiceId === item.correctChoiceId) {
        status = "correct";
        correctCount++;
      } else {
        status = "incorrect";
        incorrectCount++;
        if (Array.isArray(item.safetyCriticalChoiceIds) && item.safetyCriticalChoiceIds.includes(selectedChoiceId)) {
          isSafetyMiss = true;
          safetyMissCount++;
        }
      }

      const selectedChoice = selectedChoiceId
        ? item.choices.find((c) => c.id === selectedChoiceId) || null
        : null;
      const correctChoice = item.choices.find((c) => c.id === item.correctChoiceId) || null;

      itemResults[item.id] = {
        questionId: item.id,
        skillId: item.skillId,
        unitId: item.unitId,
        subskillLabel: item.subskillLabel,
        objective: item.objective,
        selectedChoiceId,
        selectedLabel: selectedChoice ? selectedChoice.label : null,
        correctChoiceId: item.correctChoiceId,
        correctLabel: correctChoice ? correctChoice.label : null,
        status,
        isSafetyMiss,
        safetyRationale: isSafetyMiss ? item.safetyRationale : "",
        sourceLessonPath: item.sourceLessonPath,
        sourceSectionHeading: item.sourceSectionHeading,
        lessonId: item.lessonId,
        roundKey: item.roundKey,
        studyCuePrompt: item.studyCuePrompt,
      };
    }

    const maxScore = bank.items.length;
    const answeredCount = correctCount + incorrectCount;
    const submissionBlocked = answeredCount === 0;
    const partialSubmissionConfirmation = answeredCount > 0 && skippedCount > 0;

    const skillSummaries = bank.skills.map((skill, blueprintIndex) => {
      const scheduledCount = skill.slotIds.length;
      let skCorrect = 0;
      let skIncorrect = 0;
      let skSkipped = 0;
      let skSafetyMisses = 0;
      const missedItems = [];
      const skippedItems = [];

      skill.slotIds.forEach((slotId, slotIndex) => {
        const res = itemResults[slotId];
        if (!res) return;
        if (res.status === "correct") {
          skCorrect++;
        } else if (res.status === "incorrect") {
          skIncorrect++;
          if (res.isSafetyMiss) skSafetyMisses++;
          missedItems.push({ ...res, slotIndex });
        } else {
          skSkipped++;
          skippedItems.push({ ...res, slotIndex });
        }
      });

      const skAnswered = skCorrect + skIncorrect;
      let status;
      if (skSafetyMisses > 0) {
        status = "safety-review";
      } else if (skAnswered < scheduledCount) {
        status = "more-evidence-needed";
      } else if (skCorrect === 0) {
        status = "priority-review";
      } else if (skCorrect === 1) {
        status = "review";
      } else {
        status = "strength";
      }

      const statusInfo = STATUS_META[status];
      const unit = unitsById.get(skill.unitId);
      const practiceSteps = buildPracticeStepsForSkill(bank, missedItems, skill.unitId, targetOptions);
      const skippedSteps = buildPracticeStepsForSkill(bank, skippedItems, skill.unitId, targetOptions);

      return {
        skillId: skill.id,
        label: skill.label,
        unitId: skill.unitId,
        unitLabel: unit ? unit.label : skill.unitId,
        blueprintIndex: typeof skill.blueprintIndex === "number" ? skill.blueprintIndex : blueprintIndex,
        slotIds: [...skill.slotIds],
        scheduledCount,
        answeredCount: skAnswered,
        correctCount: skCorrect,
        incorrectCount: skIncorrect,
        skippedCount: skSkipped,
        safetyMissCount: skSafetyMisses,
        status,
        statusLabel: statusInfo.label,
        statusRank: statusInfo.rank,
        missedSubskills: missedItems
          .sort((a, b) => (a.isSafetyMiss !== b.isSafetyMiss ? (a.isSafetyMiss ? -1 : 1) : a.slotIndex - b.slotIndex))
          .map((m) => ({
            questionId: m.questionId,
            subskillLabel: m.subskillLabel,
            objective: m.objective,
            isSafetyMiss: m.isSafetyMiss,
          })),
        skippedSubskills: skippedItems.map((s) => ({
          questionId: s.questionId,
          subskillLabel: s.subskillLabel,
          objective: s.objective,
        })),
        practiceSteps,
        skippedSteps,
      };
    });

    const prioritySkills = skillSummaries
      .filter((s) => STATUS_META[s.status].isPriority)
      .sort((a, b) => {
        if (a.statusRank !== b.statusRank) return a.statusRank - b.statusRank;
        if (a.safetyMissCount !== b.safetyMissCount) return b.safetyMissCount - a.safetyMissCount;
        if (a.incorrectCount !== b.incorrectCount) return b.incorrectCount - a.incorrectCount;
        return a.blueprintIndex - b.blueprintIndex;
      });

    const moreEvidenceNeeded = skillSummaries.filter((s) => s.status === "more-evidence-needed");
    const strengths = skillSummaries.filter((s) => s.status === "strength");

    const maintenancePractice = !submissionBlocked && correctCount === maxScore && incorrectCount === 0 && skippedCount === 0;
    const leadWithMissingEvidence = !submissionBlocked && prioritySkills.length === 0 && moreEvidenceNeeded.length > 0;

    const maintenanceSteps = (bank.maintenancePractice || []).map((entry) => ({
      unitId: entry.unitId,
      unitLabel: (unitsById.get(entry.unitId) || {}).label || entry.unitId,
      reason: entry.reason,
      lesson: resolveLessonTarget(bank, entry.lessonId, entry.unitId, targetOptions),
      round: resolveRoundTarget(bank, entry.roundKey, entry.unitId, targetOptions),
    }));

    const unitSummaries = bank.units.map((unit) => {
      const unitSkills = skillSummaries.filter((s) => s.unitId === unit.id);
      const uScheduled = unitSkills.reduce((acc, s) => acc + s.scheduledCount, 0);
      const uAnswered = unitSkills.reduce((acc, s) => acc + s.answeredCount, 0);
      const uCorrect = unitSkills.reduce((acc, s) => acc + s.correctCount, 0);
      const uIncorrect = unitSkills.reduce((acc, s) => acc + s.incorrectCount, 0);
      const uSkipped = unitSkills.reduce((acc, s) => acc + s.skippedCount, 0);
      const uSafety = unitSkills.reduce((acc, s) => acc + s.safetyMissCount, 0);
      return {
        unitId: unit.id,
        label: unit.label,
        shortLabel: unit.shortLabel || unit.label,
        localHref: unit.localHref,
        hostedHref: unit.hostedHref,
        scheduledCount: uScheduled,
        answeredCount: uAnswered,
        correctCount: uCorrect,
        incorrectCount: uIncorrect,
        skippedCount: uSkipped,
        safetyMissCount: uSafety,
        skills: unitSkills,
      };
    });

    const firstPriority = prioritySkills[0] || null;
    const firstStep = firstPriority && firstPriority.practiceSteps[0] ? firstPriority.practiceSteps[0] : null;

    return {
      assessmentId: bank.assessmentId,
      assessmentVersion: String(bank.assessmentVersion),
      bankVersion: String(bank.bankVersion),
      scoringVersion: String(bank.scoringVersion),
      statusLabel: bank.statusLabel,
      score: correctCount,
      maxScore,
      percent: maxScore > 0 ? Math.round((correctCount / maxScore) * 100) : 0,
      answered: answeredCount,
      correct: correctCount,
      incorrect: incorrectCount,
      skipped: skippedCount,
      safetyMisses: safetyMissCount,
      canSubmit: !submissionBlocked,
      submissionBlocked,
      partialSubmissionConfirmation,
      maintenancePractice,
      leadWithMissingEvidence,
      firstLessonId: firstStep ? firstStep.lessonId : null,
      firstRoundKey: firstStep ? firstStep.roundKey : null,
      prioritySkills,
      topPriorities: prioritySkills.slice(0, 3),
      remainingPriorities: prioritySkills.slice(3),
      moreEvidenceNeeded,
      strengths,
      maintenanceSteps,
      skillSummaries,
      unitSummaries,
      itemResults,
    };
  }

  /**
   * Build an immutable completed attempt record containing a scored snapshot so older attempts
   * never rescore against future key/bank changes.
   */
  function createCompletedAttempt(bank, draft, options) {
    const opts = options || {};
    const attemptId = sanitizeToken(draft.attemptId) || createAttemptId();
    const completedAt = opts.completedAt || new Date().toISOString();
    const questionOrder = Array.isArray(draft.questionOrder) && draft.questionOrder.length === bank.items.length
      ? [...draft.questionOrder]
      : buildQuestionOrder(bank, 0);

    const scored = scoreAttempt(bank, draft.responses || {}, {
      hosted: Boolean(opts.hosted),
      returnResultId: attemptId,
    });

    if (scored.submissionBlocked) {
      return { ok: false, error: "Answer at least one question before submitting.", scored };
    }

    const flaggedIds = Array.isArray(draft.flaggedIds)
      ? Array.from(new Set(draft.flaggedIds.filter((id) => typeof id === "string")))
      : [];

    // Store compact immutable item snapshots so review survives future bank edits
    const itemReviewSnapshots = {};
    for (const item of bank.items) {
      const res = scored.itemResults[item.id];
      itemReviewSnapshots[item.id] = {
        id: item.id,
        bankVersion: item.bankVersion,
        skillId: item.skillId,
        unitId: item.unitId,
        subskillLabel: item.subskillLabel,
        objective: item.objective,
        stem: item.stem,
        choices: item.choices.map((c) => ({ id: c.id, label: c.label, text: c.text })),
        correctChoiceId: item.correctChoiceId,
        safetyCriticalChoiceIds: [...item.safetyCriticalChoiceIds],
        safetyRationale: item.safetyRationale,
        rationales: { ...item.rationales },
        sourceLessonPath: item.sourceLessonPath,
        sourceSectionHeading: item.sourceSectionHeading,
        lessonId: item.lessonId,
        roundKey: item.roundKey,
        selectedChoiceId: res.selectedChoiceId,
        status: res.status,
        isSafetyMiss: res.isSafetyMiss,
      };
    }

    const record = {
      schemaVersion: SCHEMA_VERSION,
      attemptId,
      assessmentId: bank.assessmentId,
      assessmentVersion: String(bank.assessmentVersion),
      bankVersion: String(bank.bankVersion),
      scoringVersion: String(bank.scoringVersion),
      statusLabel: bank.statusLabel,
      startedAt: draft.startedAt || completedAt,
      completedAt,
      questionOrder,
      responses: { ...(draft.responses || {}) },
      flaggedIds,
      snapshot: {
        score: scored.score,
        maxScore: scored.maxScore,
        percent: scored.percent,
        answered: scored.answered,
        correct: scored.correct,
        incorrect: scored.incorrect,
        skipped: scored.skipped,
        safetyMisses: scored.safetyMisses,
        maintenancePractice: scored.maintenancePractice,
        leadWithMissingEvidence: scored.leadWithMissingEvidence,
        firstLessonId: scored.firstLessonId,
        firstRoundKey: scored.firstRoundKey,
        prioritySkills: scored.prioritySkills,
        topPriorities: scored.topPriorities,
        remainingPriorities: scored.remainingPriorities,
        moreEvidenceNeeded: scored.moreEvidenceNeeded,
        strengths: scored.strengths,
        unitSummaries: scored.unitSummaries,
        skillSummaries: scored.skillSummaries,
        itemResults: scored.itemResults,
        itemReviewSnapshots,
      },
    };

    return { ok: true, attempt: record, scored };
  }

  /**
   * Prepare a completed attempt for rendering in the current Hub edition (local or hosted).
   * Preserves stored scores/labels from the attempt's own version (never rescores against a changed key!)
   * while re-resolving lesson and Arcade links against the live catalog so removed content falls back cleanly.
   */
  function hydrateAttemptForDisplay(attempt, currentBank, options) {
    const opts = options || {};
    const targetOptions = {
      hosted: Boolean(opts.hosted),
      returnResultId: attempt.attemptId || "",
    };

    const snap = attempt.snapshot || {};
    const rehydrateSteps = (steps, unitId) =>
      (steps || []).map((step) => ({
        ...step,
        lesson: resolveLessonTarget(currentBank, step.lessonId, unitId, targetOptions),
        round: resolveRoundTarget(currentBank, step.roundKey, unitId, targetOptions),
      }));

    const rehydrateSkill = (sk) => ({
      ...sk,
      practiceSteps: rehydrateSteps(sk.practiceSteps, sk.unitId),
      skippedSteps: rehydrateSteps(sk.skippedSteps, sk.unitId),
    });

    const prioritySkills = (snap.prioritySkills || []).map(rehydrateSkill);
    const moreEvidenceNeeded = (snap.moreEvidenceNeeded || []).map(rehydrateSkill);
    const strengths = (snap.strengths || []).map(rehydrateSkill);
    const skillSummaries = (snap.skillSummaries || []).map(rehydrateSkill);
    const unitSummaries = (snap.unitSummaries || []).map((u) => ({
      ...u,
      skills: (u.skills || []).map(rehydrateSkill),
    }));

    const maintenanceSteps = (currentBank.maintenancePractice || []).map((entry) => {
      const unit = currentBank.units.find((u) => u.id === entry.unitId);
      return {
        unitId: entry.unitId,
        unitLabel: unit ? unit.label : entry.unitId,
        reason: entry.reason,
        lesson: resolveLessonTarget(currentBank, entry.lessonId, entry.unitId, targetOptions),
        round: resolveRoundTarget(currentBank, entry.roundKey, entry.unitId, targetOptions),
      };
    });

    const currentItemsById = new Map(currentBank.items.map((it) => [it.id, it]));
    const versionMatchesCurrent =
      String(attempt.assessmentVersion || "") === String(currentBank.assessmentVersion) &&
      String(attempt.bankVersion || "") === String(currentBank.bankVersion);

    const hasEmbeddedReview =
      snap.itemReviewSnapshots && Object.keys(snap.itemReviewSnapshots).length > 0;

    const order =
      Array.isArray(attempt.questionOrder) && attempt.questionOrder.length > 0
        ? attempt.questionOrder
        : Object.keys(snap.itemResults || {});

    const reviewItems = [];
    let unavailableReviewCount = 0;

    for (let idx = 0; idx < order.length; idx++) {
      const qid = order[idx];
      const storedReviewRaw = hasEmbeddedReview ? snap.itemReviewSnapshots[qid] : null;
      const storedReview =
        storedReviewRaw &&
        typeof storedReviewRaw === "object" &&
        Array.isArray(storedReviewRaw.choices) &&
        storedReviewRaw.rationales &&
        typeof storedReviewRaw.rationales === "object"
          ? storedReviewRaw
          : null;
      const storedResult = (snap.itemResults && snap.itemResults[qid]) || null;

      if (storedReview) {
        reviewItems.push({
          index: idx,
          available: true,
          ...storedReview,
          lessonTarget: resolveLessonTarget(currentBank, storedReview.lessonId, storedReview.unitId, targetOptions),
          roundTarget: resolveRoundTarget(currentBank, storedReview.roundKey, storedReview.unitId, targetOptions),
        });
      } else if (versionMatchesCurrent && currentItemsById.has(qid) && storedResult) {
        const cur = currentItemsById.get(qid);
        reviewItems.push({
          index: idx,
          available: true,
          ...cur,
          selectedChoiceId: storedResult.selectedChoiceId,
          status: storedResult.status,
          isSafetyMiss: storedResult.isSafetyMiss,
          lessonTarget: resolveLessonTarget(currentBank, cur.lessonId, cur.unitId, targetOptions),
          roundTarget: resolveRoundTarget(currentBank, cur.roundKey, cur.unitId, targetOptions),
        });
      } else {
        unavailableReviewCount++;
        reviewItems.push({
          index: idx,
          available: false,
          id: qid,
          skillId: storedResult ? storedResult.skillId : "",
          unitId: storedResult ? storedResult.unitId : "",
          subskillLabel: storedResult ? storedResult.subskillLabel : qid,
          status: storedResult ? storedResult.status : "unknown",
          isSafetyMiss: Boolean(storedResult && storedResult.isSafetyMiss),
          unavailableMessage: `Question text and rationales from bank version ${attempt.bankVersion || "previous"} are no longer available for item-by-item review. Your saved score and study summary remain preserved.`,
        });
      }
    }

    return {
      attemptId: attempt.attemptId,
      assessmentId: attempt.assessmentId,
      assessmentVersion: attempt.assessmentVersion,
      bankVersion: attempt.bankVersion,
      scoringVersion: attempt.scoringVersion,
      statusLabel: attempt.statusLabel || currentBank.statusLabel,
      startedAt: attempt.startedAt,
      completedAt: attempt.completedAt,
      flaggedIds: Array.isArray(attempt.flaggedIds) ? [...attempt.flaggedIds] : [],
      score: snap.score || 0,
      maxScore: snap.maxScore || order.length || 40,
      percent: snap.percent || 0,
      answered: snap.answered || 0,
      correct: snap.correct || 0,
      incorrect: snap.incorrect || 0,
      skipped: snap.skipped || 0,
      safetyMisses: snap.safetyMisses || 0,
      maintenancePractice: Boolean(snap.maintenancePractice),
      leadWithMissingEvidence: Boolean(snap.leadWithMissingEvidence),
      prioritySkills,
      topPriorities: prioritySkills.slice(0, 3),
      remainingPriorities: prioritySkills.slice(3),
      moreEvidenceNeeded,
      strengths,
      skillSummaries,
      unitSummaries,
      maintenanceSteps,
      reviewItems,
      unavailableReviewCount,
      versionChanged: !versionMatchesCurrent,
    };
  }

  /**
   * Build the versioned account-storage payload matching CHANDLER-SYNC-INTERFACE.md.
   * Excludes question bank text, full answer text, source content, and PII.
   */
  function buildAccountAttemptPayload(completedAttempt, options) {
    const opts = options || {};
    const includeSelectedChoices = Boolean(opts.includeSelectedChoices);
    const snap = completedAttempt.snapshot || {};

    const skillStatuses = {};
    for (const sk of snap.skillSummaries || []) {
      skillStatuses[sk.skillId] = {
        status: sk.status,
        correct: sk.correctCount,
        answered: sk.answeredCount,
        scheduled: sk.scheduledCount,
        safety_misses: sk.safetyMissCount,
      };
    }

    const topTargets = (snap.topPriorities || []).slice(0, 3).map((sk) => {
      const firstStep = sk.practiceSteps && sk.practiceSteps[0];
      return {
        skill_id: sk.skillId,
        status: sk.status,
        lesson_id: firstStep ? firstStep.lessonId : null,
        round_key: firstStep ? firstStep.roundKey : null,
      };
    });

    const metadata = {
      metadata_version: 1,
      bank_version: String(completedAttempt.bankVersion || "1.0.0-draft"),
      scoring_version: String(completedAttempt.scoringVersion || "1"),
      counts: {
        correct: snap.correct || 0,
        incorrect: snap.incorrect || 0,
        skipped: snap.skipped || 0,
        safety_misses: snap.safetyMisses || 0,
      },
      priority_skill_ids: (snap.prioritySkills || []).map((s) => s.skillId),
      more_evidence_skill_ids: (snap.moreEvidenceNeeded || []).map((s) => s.skillId),
      skill_statuses: skillStatuses,
      top_targets: topTargets,
    };

    if (includeSelectedChoices && completedAttempt.responses) {
      metadata.selected_choice_ids = { ...completedAttempt.responses };
    }

    return {
      attempt_id: completedAttempt.attemptId,
      assessment_id: completedAttempt.assessmentId,
      assessment_version: String(completedAttempt.assessmentVersion),
      score: snap.score || 0,
      max_score: snap.maxScore || 40,
      completed_at: completedAttempt.completedAt,
      metadata,
    };
  }

  function buildAccountFlagPayload(assessmentId, questionId, flagged, flagVersion, mutationId) {
    return {
      assessmentId,
      questionId,
      flagged: Boolean(flagged),
      flagVersion: Number(flagVersion) || 1,
      mutationId: sanitizeToken(mutationId) || createAttemptId(),
    };
  }

  /**
   * Resilient versioned localStorage manager with graceful in-memory fallback.
   */
  function createStorageManager(storageBackend) {
    const memory = new Map();
    const sessionOverrides = new Set();
    const status = {
      available: true,
      degraded: false,
      lastError: "",
      notices: [],
    };

    function addNotice(message) {
      if (message && !status.notices.includes(message)) {
        status.notices.push(message);
      }
    }

    function markDegraded(message) {
      status.available = false;
      status.degraded = true;
      status.lastError = message;
      addNotice(message);
    }

    function safeGet(key) {
      if (sessionOverrides.has(key)) return memory.get(key) ?? null;
      if (storageBackend) {
        try {
          const val = storageBackend.getItem(key);
          if (val !== null && val !== undefined) return val;
        } catch (err) {
          markDegraded("Browser storage is unavailable or blocked. Progress stays active for this open session only.");
        }
      }
      return memory.has(key) ? memory.get(key) : null;
    }

    function safeSet(key, serialized) {
      memory.set(key, serialized);
      if (!storageBackend) {
        markDegraded("Browser storage is unavailable. Progress stays active for this open session only.");
        return { persisted: false, error: status.lastError };
      }
      try {
        storageBackend.setItem(key, serialized);
        sessionOverrides.delete(key);
        return { persisted: true, error: "" };
      } catch (err) {
        sessionOverrides.add(key);
        const isQuota = err && (err.name === "QuotaExceededError" || err.code === 22 || err.code === 1014);
        const msg = isQuota
          ? "Browser storage is full. Your progress remains active for this session, but could not be saved permanently."
          : "Browser storage is blocked or unavailable. Your progress remains active for this session only.";
        markDegraded(msg);
        return { persisted: false, error: msg };
      }
    }

    function safeRemove(key) {
      memory.delete(key);
      if (storageBackend) {
        try {
          storageBackend.removeItem(key);
          sessionOverrides.delete(key);
        } catch (err) {
          sessionOverrides.add(key);
          markDegraded("Could not remove saved data from browser storage.");
        }
      }
    }

    function parseVersioned(raw, label) {
      if (!raw) return { ok: true, value: null };
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") {
          addNotice(`Ignored damaged ${label} data in browser storage.`);
          return { ok: false, value: null };
        }
        if (parsed.schemaVersion !== SCHEMA_VERSION) {
          addNotice(`Ignored ${label} saved under an unrecognized format (version ${String(parsed.schemaVersion)}).`);
          return { ok: false, value: null };
        }
        return { ok: true, value: parsed };
      } catch (err) {
        addNotice(`Ignored damaged ${label} data in browser storage.`);
        return { ok: false, value: null };
      }
    }

    function loadDraft(bank) {
      const raw = safeGet(STORAGE_KEYS.draft);
      const parsed = parseVersioned(raw, "diagnostic draft");
      if (!parsed.ok || !parsed.value) return null;
      const d = parsed.value;
      if (
        typeof d.attemptId !== "string" ||
        !d.attemptId ||
        !Array.isArray(d.questionOrder) ||
        d.questionOrder.length === 0 ||
        typeof d.responses !== "object" ||
        d.responses === null ||
        Array.isArray(d.responses)
      ) {
        addNotice("Ignored an incomplete diagnostic draft. Saved completed results are unaffected.");
        return null;
      }
      if (bank && d.assessmentId && d.assessmentId !== bank.assessmentId) {
        return null;
      }
      let sanitizedResponses = d.responses;
      let sanitizedFlags = Array.isArray(d.flaggedIds)
        ? d.flaggedIds.filter((id) => typeof id === "string")
        : [];
      if (bank && Array.isArray(bank.items)) {
        const itemsById = new Map(bank.items.map((it) => [it.id, it]));
        if (!d.questionOrder.every((id) => typeof id === "string" && itemsById.has(id))) {
          addNotice("Ignored an outdated or incomplete diagnostic draft. Saved completed results are unaffected.");
          return null;
        }
        const cleanResp = {};
        let droppedInvalidChoices = 0;
        for (const [qid, choiceId] of Object.entries(d.responses)) {
          const item = itemsById.get(qid);
          if (!item || typeof choiceId !== "string") continue;
          if (item.choices.some((c) => c.id === choiceId)) {
            cleanResp[qid] = choiceId;
          } else if (choiceId.length > 0) {
            droppedInvalidChoices++;
          }
        }
        if (droppedInvalidChoices > 0) {
          addNotice("Ignored unrecognized answer selections in your saved diagnostic draft.");
        }
        sanitizedResponses = cleanResp;
        sanitizedFlags = Array.from(new Set(sanitizedFlags.filter((id) => itemsById.has(id))));
      }
      return {
        schemaVersion: SCHEMA_VERSION,
        attemptId: d.attemptId,
        assessmentId: d.assessmentId || (bank ? bank.assessmentId : "n1-diagnostic"),
        assessmentVersion: String(d.assessmentVersion || (bank ? bank.assessmentVersion : "1")),
        bankVersion: String(d.bankVersion || (bank ? bank.bankVersion : "1.0.0-draft")),
        scoringVersion: String(d.scoringVersion || (bank ? bank.scoringVersion : "1")),
        startedAt: d.startedAt || new Date().toISOString(),
        updatedAt: d.updatedAt || new Date().toISOString(),
        currentIndex: Number.isInteger(d.currentIndex) && d.currentIndex >= 0 ? d.currentIndex : 0,
        questionOrder: d.questionOrder,
        responses: sanitizedResponses,
        flaggedIds: sanitizedFlags,
      };
    }

    function saveDraft(draft) {
      const payload = {
        ...draft,
        schemaVersion: SCHEMA_VERSION,
        updatedAt: new Date().toISOString(),
      };
      return safeSet(STORAGE_KEYS.draft, JSON.stringify(payload));
    }

    function clearDraft() {
      safeRemove(STORAGE_KEYS.draft);
    }

    function loadAttempts() {
      const raw = safeGet(STORAGE_KEYS.attempts);
      const parsed = parseVersioned(raw, "saved diagnostic attempts");
      if (!parsed.ok || !parsed.value) return [];
      const list = Array.isArray(parsed.value.attempts) ? parsed.value.attempts : [];
      return list.filter(
        (a) =>
          a &&
          typeof a === "object" &&
          typeof a.attemptId === "string" &&
          a.attemptId.length > 0 &&
          a.snapshot &&
          typeof a.snapshot === "object"
      );
    }

    /**
     * Save completed attempt BEFORE clearing draft.
     * Idempotent by attemptId so repeated clicks or retries never create duplicate entries.
     */
    function saveCompletedAttempt(attemptRecord, options) {
      const opts = options || {};
      const existing = loadAttempts();
      const already = existing.find((a) => a.attemptId === attemptRecord.attemptId);
      if (already) {
        if (opts.clearDraftOnSuccess !== false && loadDraft()?.attemptId === attemptRecord.attemptId && !sessionOverrides.has(STORAGE_KEYS.attempts)) {
          clearDraft();
        }
        return { ok: true, duplicate: true, persisted: status.available, attempt: already };
      }

      const updated = [attemptRecord, ...existing];
      const envelope = {
        schemaVersion: SCHEMA_VERSION,
        updatedAt: new Date().toISOString(),
        attempts: updated,
      };
      const writeResult = safeSet(STORAGE_KEYS.attempts, JSON.stringify(envelope));

      if (writeResult.persisted) {
        if (opts.clearDraftOnSuccess !== false && loadDraft()?.attemptId === attemptRecord.attemptId && !sessionOverrides.has(STORAGE_KEYS.attempts)) {
          clearDraft();
        }
      } else if (opts.clearDraftOnSuccess !== false) {
        // Storage unavailable/full: clear in-memory draft only so current session shows results cleanly
        // without destroying any previously stored draft on disk if storage later recovers.
        if (loadDraft()?.attemptId === attemptRecord.attemptId) {
          sessionOverrides.add(STORAGE_KEYS.draft);
          memory.delete(STORAGE_KEYS.draft);
        }
      }

      return {
        ok: true,
        duplicate: false,
        persisted: writeResult.persisted,
        error: writeResult.error,
        attempt: attemptRecord,
      };
    }

    function getAttemptById(attemptId) {
      if (!attemptId) return null;
      return loadAttempts().find((a) => a.attemptId === attemptId) || null;
    }

    function loadFlags() {
      const raw = safeGet(STORAGE_KEYS.flags);
      const parsed = parseVersioned(raw, "diagnostic question flags");
      if (
        !parsed.ok ||
        !parsed.value ||
        typeof parsed.value.flags !== "object" ||
        parsed.value.flags === null ||
        Array.isArray(parsed.value.flags)
      ) {
        return {};
      }
      return { ...parsed.value.flags };
    }

    function setFlag(questionId, flagged) {
      const flags = loadFlags();
      const prev = flags[questionId];
      const nextVersion = prev && Number.isInteger(prev.flagVersion) ? prev.flagVersion + 1 : 1;
      flags[questionId] = {
        flagged: Boolean(flagged),
        flagVersion: nextVersion,
        updatedAt: new Date().toISOString(),
      };
      const writeResult = safeSet(
        STORAGE_KEYS.flags,
        JSON.stringify({ schemaVersion: SCHEMA_VERSION, flags })
      );
      return {
        questionId,
        ...flags[questionId],
        persisted: writeResult.persisted,
      };
    }

    function isFlagged(questionId) {
      const flags = loadFlags();
      return Boolean(flags[questionId] && flags[questionId].flagged);
    }

    function getFlaggedIds() {
      const flags = loadFlags();
      return Object.keys(flags).filter((qid) => flags[qid] && flags[qid].flagged);
    }

    function clearAllDiagnosticData() {
      safeRemove(STORAGE_KEYS.draft);
      safeRemove(STORAGE_KEYS.attempts);
      safeRemove(STORAGE_KEYS.flags);
      status.notices = [];
    }

    function getStatus() {
      return {
        available: status.available,
        degraded: status.degraded,
        lastError: status.lastError,
        notices: [...status.notices],
      };
    }

    return {
      STORAGE_KEYS,
      SCHEMA_VERSION,
      loadDraft,
      saveDraft,
      clearDraft,
      loadAttempts,
      saveCompletedAttempt,
      getAttemptById,
      loadFlags,
      setFlag,
      isFlagged,
      getFlaggedIds,
      clearAllDiagnosticData,
      getStatus,
    };
  }

  return {
    SCHEMA_VERSION,
    STORAGE_KEYS,
    STATUS_META,
    sanitizeToken,
    createAttemptId,
    buildQuestionOrder,
    resolveLessonTarget,
    resolveRoundTarget,
    scoreAttempt,
    createCompletedAttempt,
    hydrateAttemptForDisplay,
    buildAccountAttemptPayload,
    buildAccountFlagPayload,
    createStorageManager,
  };
});
