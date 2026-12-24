/*
 * Nursing Study Hub · Student Accounts, Arcade Sync, Assessment Storage & Iframe Bridge
 *
 * UMD module: works directly via <script> in browsers, inlined by convika/build.py,
 * and via require() in dependency-free Node.js test harnesses.
 *
 * Security invariants:
 * - Browser code only receives Supabase project URL and publishable key.
 * - Never includes service_role keys, database secrets, or admin calls.
 * - Custom iframe messages never carry session tokens, passwords, or keys.
 * - Queued changes and local caches are scoped by authenticated user UUID.
 * - Session generation checks drop late async responses after sign-out or user switch.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.NSHStudySync = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const FRAME_PROTOCOL_VERSION = 1;
  const GUEST_PROGRESS_KEY = "n1-finals-arcade-v2-progress";
  const LEGACY_PREFIX = "n1-finals-arcade-v1-";
  const CACHE_KEY_PREFIX = "nsh-sync-v1-cache:";
  const QUEUE_KEY_PREFIX = "nsh-sync-v1-queue:";
  const IMPORT_CHOICE_PREFIX = "nsh-sync-v1-import-choice:";

  const AUTH_STATUSES = new Set([
    "unavailable",
    "signed-out",
    "loading",
    "signed-in",
    "recovery",
    "invite-confirm",
    "invite-password"
  ]);
  const SYNC_STATUSES = new Set([
    "idle",
    "syncing",
    "synced",
    "pending",
    "error"
  ]);
  const ARCADE_MUTATION_KINDS = new Set([
    "mark_missed",
    "clear_with_mistakes",
    "clear_clean",
    "set_flag"
  ]);
  const IFRAME_COMMANDS = new Set([
    "refresh",
    "retry",
    "import-local",
    "dismiss-import",
    "open-account"
  ]);
  const FORBIDDEN_FRAME_KEYS = new Set([
    "access_token",
    "refresh_token",
    "provider_token",
    "token",
    "token_hash",
    "tokenhash",
    "invite_token",
    "invitetoken",
    "invite_token_hash",
    "invitetokenhash",
    "otp",
    "otp_token",
    "otptoken",
    "recovery_token",
    "recoverytoken",
    "code",
    "secret",
    "jwt",
    "session",
    "password",
    "new_password",
    "newpassword",
    "confirm_password",
    "confirmpassword",
    "apikey",
    "api_key",
    "service_role",
    "publishablekey",
    "authorization"
  ]);

  const INVITE_SENSITIVE_URL_KEYS = [
    "invite_token_hash",
    "token_hash",
    "invite_token",
    "token",
    "type",
    "error",
    "error_code",
    "error_description"
  ];

  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  function isUuid(value) {
    return typeof value === "string" && UUID_RE.test(value.trim());
  }

  function createUuid() {
    const g = typeof globalThis !== "undefined" ? globalThis : {};
    if (g.crypto && typeof g.crypto.randomUUID === "function") {
      return g.crypto.randomUUID();
    }
    if (g.crypto && typeof g.crypto.getRandomValues === "function") {
      const bytes = new Uint8Array(16);
      g.crypto.getRandomValues(bytes);
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"));
      return (
        hex.slice(0, 4).join("") +
        "-" +
        hex.slice(4, 6).join("") +
        "-" +
        hex.slice(6, 8).join("") +
        "-" +
        hex.slice(8, 10).join("") +
        "-" +
        hex.slice(10, 16).join("")
      );
    }
    // Fallback for minimal VM environments without Web Crypto.
    let template = "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx";
    return template.replace(/[xy]/g, function (ch) {
      const r = Math.floor(Math.random() * 16);
      const v = ch === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function emptyArcadeSnapshot() {
    return {
      missed: [],
      practiced: [],
      mastered: [],
      "flagged-rounds": []
    };
  }

  function isConfiguredSupabaseConfig(config) {
    if (!config || typeof config !== "object") return false;
    const url = typeof config.url === "string" ? config.url.trim() : "";
    const key = typeof config.publishableKey === "string" ? config.publishableKey.trim() : "";
    if (!url || !key) return false;
    if (url.includes("YOUR_PROJECT_REF") || key.includes("YOUR_SUPABASE_PUBLISHABLE_KEY")) {
      return false;
    }
    return /^https?:\/\/[^/\s]+/i.test(url);
  }

  function isHostedHttpsUrl(rawUrl) {
    if (typeof rawUrl !== "string") return false;
    const trimmed = rawUrl.trim();
    if (!trimmed) return false;
    if (/YOUR_|STAGING_HOST|EXAMPLE_PROJECT/i.test(trimmed)) return false;
    let parsed;
    try {
      parsed = new URL(trimmed);
    } catch {
      return false;
    }
    if (parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;
    const host = (parsed.hostname || "").toLowerCase();
    if (
      !host ||
      host === "localhost" ||
      host.endsWith(".localhost") ||
      host === "127.0.0.1" ||
      host.startsWith("127.") ||
      host === "::1" ||
      host === "[::1]" ||
      host === "0.0.0.0"
    ) {
      return false;
    }
    const combined = (parsed.search || "") + "&" + (parsed.hash || "");
    if (/(?:invite_token_hash|token_hash|access_token|refresh_token)=/i.test(combined)) {
      return false;
    }
    return true;
  }

  function sanitizeSecretFromMessage(message, secrets) {
    let text = typeof message === "string" ? message : "";
    if (!text || !Array.isArray(secrets)) return text;
    for (const secret of secrets) {
      if (typeof secret === "string" && secret.trim().length >= 4) {
        const clean = secret.trim();
        if (text.includes(clean)) {
          text = text.split(clean).join("[redacted]");
        }
      }
    }
    return text;
  }

  function isExpiredOrConsumedInviteError(err) {
    if (!err || typeof err !== "object") return false;
    const code = String(err.code || err.status || "").toLowerCase();
    const message = String(err.message || "").toLowerCase();
    if (
      code === "otp_expired" ||
      code === "token_expired" ||
      code === "invalid_grant" ||
      code === "401" ||
      code === "403"
    ) {
      return true;
    }
    return /expired|already\s+(been\s+)?(used|consumed|redeemed|confirmed)|invalid\s+(or\s+expired\s+)?(token|otp|link|invite)|otp_expired/i.test(
      message
    );
  }

  function extractInviteParamsFromContainer(rawStr) {
    if (typeof rawStr !== "string" || !rawStr) {
      return { matched: false, tokenHash: "", isInviteType: false, errorCode: "", errorDesc: "", cleaned: rawStr || "" };
    }
    const prefix = rawStr[0] === "?" || rawStr[0] === "#" ? rawStr[0] : "";
    const body = prefix ? rawStr.slice(1) : rawStr;
    if (!body || !body.includes("=")) {
      return { matched: false, tokenHash: "", isInviteType: false, errorCode: "", errorDesc: "", cleaned: rawStr };
    }
    const params = new URLSearchParams(body);
    const type = (params.get("type") || "").trim().toLowerCase();
    const inviteTokenHash = (params.get("invite_token_hash") || "").trim();
    const genericTokenHash = (params.get("token_hash") || "").trim();
    const errorCode = (params.get("error_code") || params.get("error") || "").trim();
    const errorDesc = (params.get("error_description") || "").trim();

    // Never touch password recovery or non-invite auth callback URLs.
    if (type && type !== "invite" && !inviteTokenHash) {
      return { matched: false, tokenHash: "", isInviteType: false, errorCode: "", errorDesc: "", cleaned: rawStr };
    }

    const isInviteType = type === "invite";
    const tokenHash = inviteTokenHash || (isInviteType ? genericTokenHash : "");
    const matched = Boolean(inviteTokenHash || isInviteType);
    if (!matched) {
      return { matched: false, tokenHash: "", isInviteType: false, errorCode: "", errorDesc: "", cleaned: rawStr };
    }

    for (const key of INVITE_SENSITIVE_URL_KEYS) {
      params.delete(key);
    }
    const remaining = params.toString();
    return {
      matched: true,
      tokenHash,
      isInviteType,
      errorCode,
      errorDesc,
      cleaned: remaining ? prefix + remaining : ""
    };
  }

  function parseAndScrubInviteUrl(loc, hist) {
    if (!loc || typeof loc !== "object") {
      return { kind: "none", scrubbed: false };
    }
    try {
      const searchStr = typeof loc.search === "string" ? loc.search : "";
      const hashStr = typeof loc.hash === "string" ? loc.hash : "";
      const pathname = typeof loc.pathname === "string" ? loc.pathname : "/";

      const hashInfo = extractInviteParamsFromContainer(hashStr);
      const searchInfo = extractInviteParamsFromContainer(searchStr);

      if (!hashInfo.matched && !searchInfo.matched) {
        return { kind: "none", scrubbed: false };
      }

      const nextSearch = searchInfo.matched ? searchInfo.cleaned : searchStr;
      const nextHash = hashInfo.matched ? hashInfo.cleaned : hashStr;
      const cleanUrl = pathname + nextSearch + nextHash;

      let scrubbed = false;
      if (hist && typeof hist.replaceState === "function") {
        hist.replaceState(null, "", cleanUrl);
        scrubbed = true;
      }

      const tokenHash = hashInfo.tokenHash || searchInfo.tokenHash;
      const errorCode = hashInfo.errorCode || searchInfo.errorCode;
      const errorDesc = hashInfo.errorDesc || searchInfo.errorDesc;

      if (errorCode) {
        const expired = isExpiredOrConsumedInviteError({ code: errorCode, message: errorDesc });
        return {
          kind: "error",
          code: expired ? "OTP_EXPIRED" : "INVALID_INVITE_LINK",
          expired,
          message: expired
            ? "This invite link has expired or was already used. Ask your instructor for a new invite, or enter a 6-digit invite code."
            : "This invite link could not be used. Ask your instructor for a new invite, or enter a 6-digit invite code.",
          scrubbed,
          cleanUrl
        };
      }

      if (!tokenHash) {
        return {
          kind: "error",
          code: "INVALID_INVITE_LINK",
          expired: false,
          message: "This invite link is incomplete or invalid. Enter your 6-digit invite code or ask for a new invite.",
          scrubbed,
          cleanUrl
        };
      }

      return {
        kind: "invite",
        tokenHash,
        scrubbed,
        cleanUrl
      };
    } catch {
      return { kind: "none", scrubbed: false };
    }
  }

  function normalizeArcadeRow(raw) {
    if (!raw || typeof raw !== "object") return null;
    const roundKey = typeof raw.round_key === "string" ? raw.round_key.trim() : "";
    if (!roundKey || roundKey.length > 160) return null;
    const studyVersion = Number(raw.study_version);
    const flagVersion = Number(raw.flag_version);
    return {
      round_key: roundKey,
      missed: Boolean(raw.missed),
      practiced: Boolean(raw.practiced),
      mastered: Boolean(raw.mastered),
      flagged: Boolean(raw.flagged),
      study_version: Number.isFinite(studyVersion) && studyVersion >= 0 ? Math.trunc(studyVersion) : 0,
      flag_version: Number.isFinite(flagVersion) && flagVersion >= 0 ? Math.trunc(flagVersion) : 0,
      updated_at: typeof raw.updated_at === "string" ? raw.updated_at : null
    };
  }

  function rowsToArcadeSnapshot(rows, isValidRoundKey) {
    const snapshot = emptyArcadeSnapshot();
    const list = rows instanceof Map ? Array.from(rows.values()) : Array.isArray(rows) ? rows : [];
    const sorted = list
      .map(normalizeArcadeRow)
      .filter((row) => row && (!isValidRoundKey || isValidRoundKey(row.round_key)))
      .sort((a, b) => a.round_key.localeCompare(b.round_key));
    for (const row of sorted) {
      if (row.missed) snapshot.missed.push(row.round_key);
      if (row.practiced) snapshot.practiced.push(row.round_key);
      if (row.mastered) snapshot.mastered.push(row.round_key);
      if (row.flagged) snapshot["flagged-rounds"].push(row.round_key);
    }
    return snapshot;
  }

  function snapshotToImportRows(snapshot, isValidRoundKey) {
    if (!snapshot || typeof snapshot !== "object") return [];
    const byRound = new Map();
    const ensure = (key) => {
      if (typeof key !== "string") return null;
      const trimmed = key.trim();
      if (!trimmed || trimmed.length > 160) return null;
      if (isValidRoundKey && !isValidRoundKey(trimmed)) return null;
      if (!byRound.has(trimmed)) {
        byRound.set(trimmed, {
          round_key: trimmed,
          missed: false,
          practiced: false,
          mastered: false,
          flagged: false
        });
      }
      return byRound.get(trimmed);
    };
    const fields = [
      ["missed", "missed"],
      ["practiced", "practiced"],
      ["mastered", "mastered"],
      ["flagged-rounds", "flagged"]
    ];
    for (const [snapshotField, rowField] of fields) {
      const items = Array.isArray(snapshot[snapshotField]) ? snapshot[snapshotField] : [];
      for (const key of items) {
        const row = ensure(key);
        if (row) row[rowField] = true;
      }
    }
    return Array.from(byRound.values()).sort((a, b) => a.round_key.localeCompare(b.round_key));
  }

  function safeStorageGet(storage, key) {
    if (!storage || typeof storage.getItem !== "function") return null;
    try {
      return storage.getItem(key);
    } catch {
      return null;
    }
  }

  function safeStorageSet(storage, key, value) {
    if (!storage || typeof storage.setItem !== "function") return false;
    try {
      storage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }

  function safeStorageRemove(storage, key) {
    if (!storage || typeof storage.removeItem !== "function") return false;
    try {
      storage.removeItem(key);
      return true;
    } catch {
      return false;
    }
  }

  function parseJson(raw, fallback) {
    if (typeof raw !== "string") return fallback;
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function readGuestArcadeSnapshot(storage, isValidRoundKey) {
    const rawV2 = safeStorageGet(storage, GUEST_PROGRESS_KEY);
    if (rawV2 !== null) {
      const parsed = parseJson(rawV2, null);
      const rows = snapshotToImportRows(parsed, isValidRoundKey);
      return {
        snapshot: rowsToArcadeSnapshot(rows, isValidRoundKey),
        count: rows.length,
        hasUnmigratedLegacy: false
      };
    }
    // Check if legacy v1 keys exist without a v2 snapshot yet.
    let hasLegacy = false;
    for (const name of ["missed", "practiced", "mastered", "flagged-rounds"]) {
      const val = parseJson(safeStorageGet(storage, LEGACY_PREFIX + name), null);
      if (Array.isArray(val) && val.length > 0) {
        hasLegacy = true;
        break;
      }
    }
    return {
      snapshot: emptyArcadeSnapshot(),
      count: 0,
      hasUnmigratedLegacy: hasLegacy
    };
  }

  function applyMutationLocally(existingRow, mutation) {
    const base = existingRow
      ? { ...existingRow }
      : {
          round_key: mutation.roundKey,
          missed: false,
          practiced: false,
          mastered: false,
          flagged: false,
          study_version: 0,
          flag_version: 0,
          updated_at: null
        };
    if (mutation.kind === "set_flag") {
      if (mutation.clientVersion > base.flag_version) {
        base.flagged = Boolean(mutation.flagged);
        base.flag_version = mutation.clientVersion;
      }
      return base;
    }
    if (mutation.clientVersion > base.study_version) {
      if (mutation.kind === "mark_missed") {
        base.missed = true;
      } else if (mutation.kind === "clear_with_mistakes") {
        base.missed = true;
        base.practiced = true;
        base.mastered = false;
      } else if (mutation.kind === "clear_clean") {
        base.missed = false;
        base.practiced = true;
        base.mastered = true;
      }
      base.study_version = mutation.clientVersion;
    }
    return base;
  }

  function validateArcadeMutation(mutation) {
    if (!mutation || typeof mutation !== "object") {
      return { ok: false, error: "Mutation must be an object." };
    }
    if (!ARCADE_MUTATION_KINDS.has(mutation.kind)) {
      return { ok: false, error: "Unsupported Arcade mutation kind." };
    }
    const roundKey = typeof mutation.roundKey === "string" ? mutation.roundKey.trim() : "";
    if (!roundKey || roundKey.length > 160) {
      return { ok: false, error: "Invalid Arcade roundKey." };
    }
    if (mutation.kind === "set_flag" && typeof mutation.flagged !== "boolean") {
      return { ok: false, error: "set_flag requires boolean flagged." };
    }
    return {
      ok: true,
      value: {
        kind: mutation.kind,
        roundKey,
        flagged: mutation.kind === "set_flag" ? mutation.flagged : null
      }
    };
  }

  function validateAssessmentAttempt(input) {
    if (!input || typeof input !== "object") {
      return { ok: false, error: "Assessment attempt must be an object." };
    }
    const attemptId = input.attempt_id ? String(input.attempt_id).trim() : createUuid();
    if (!isUuid(attemptId)) {
      return { ok: false, error: "attempt_id must be a valid UUID." };
    }
    const assessmentId = typeof input.assessment_id === "string" ? input.assessment_id.trim() : "";
    if (!assessmentId || assessmentId.length > 160) {
      return { ok: false, error: "assessment_id is required." };
    }
    const assessmentVersion =
      input.assessment_version !== undefined && input.assessment_version !== null
        ? String(input.assessment_version).trim()
        : "";
    if (!assessmentVersion || assessmentVersion.length > 64) {
      return { ok: false, error: "assessment_version is required." };
    }
    const score = Number(input.score);
    const maxScore = Number(input.max_score);
    if (!Number.isFinite(score) || score < 0) {
      return { ok: false, error: "score must be a non-negative number." };
    }
    if (!Number.isFinite(maxScore) || maxScore <= 0) {
      return { ok: false, error: "max_score must be a positive number." };
    }
    if (score > maxScore) {
      return { ok: false, error: "score cannot exceed max_score." };
    }
    const completedDate = input.completed_at ? new Date(input.completed_at) : new Date();
    if (Number.isNaN(completedDate.getTime())) {
      return { ok: false, error: "completed_at must be a valid ISO timestamp." };
    }
    const metadata =
      input.metadata && typeof input.metadata === "object" && !Array.isArray(input.metadata)
        ? input.metadata
        : {};
    const flaggedQuestionIds = Array.isArray(input.flagged_question_ids)
      ? Array.from(
          new Set(
            input.flagged_question_ids
              .filter((q) => typeof q === "string" && q.trim().length > 0 && q.trim().length <= 160)
              .map((q) => q.trim())
          )
        )
      : [];
    return {
      ok: true,
      value: {
        attempt_id: attemptId,
        assessment_id: assessmentId,
        assessment_version: assessmentVersion,
        score,
        max_score: maxScore,
        completed_at: completedDate.toISOString(),
        metadata,
        flagged_question_ids: flaggedQuestionIds
      }
    };
  }

  function normalizeAssessmentAttemptRow(raw) {
    if (!raw || typeof raw !== "object") return null;
    return {
      attempt_id: String(raw.attempt_id),
      assessment_id: String(raw.assessment_id),
      assessment_version: String(raw.assessment_version),
      score: Number(raw.score),
      max_score: Number(raw.max_score),
      completed_at: new Date(raw.completed_at).toISOString(),
      metadata: raw.metadata && typeof raw.metadata === "object" ? raw.metadata : {},
      created_at: raw.created_at ? new Date(raw.created_at).toISOString() : null
    };
  }

  function normalizeAssessmentFlagRow(raw) {
    if (!raw || typeof raw !== "object") return null;
    const flagVersion = Number(raw.flag_version);
    return {
      assessment_id: String(raw.assessment_id),
      question_id: String(raw.question_id),
      flagged: Boolean(raw.flagged),
      flag_version: Number.isFinite(flagVersion) && flagVersion >= 0 ? Math.trunc(flagVersion) : 0,
      updated_at: raw.updated_at ? new Date(raw.updated_at).toISOString() : null
    };
  }

  // ============================================================================
  // Frame message validation & Parent / Iframe Bridge (zero credentials in transit)
  // ============================================================================

  function hasForbiddenFrameKey(value, depth) {
    if (depth > 6 || !value || typeof value !== "object") return false;
    if (Array.isArray(value)) {
      for (let i = 0; i < value.length; i++) {
        if (hasForbiddenFrameKey(value[i], depth + 1)) return true;
      }
      return false;
    }
    for (const key of Object.keys(value)) {
      if (FORBIDDEN_FRAME_KEYS.has(key.toLowerCase())) return true;
      if (hasForbiddenFrameKey(value[key], depth + 1)) return true;
    }
    return false;
  }

  function isValidSnapshotShape(snapshot) {
    if (snapshot === null) return true;
    if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) return false;
    for (const field of ["missed", "practiced", "mastered", "flagged-rounds"]) {
      if (!Array.isArray(snapshot[field])) return false;
      for (const item of snapshot[field]) {
        if (typeof item !== "string" || item.length === 0 || item.length > 160) return false;
      }
    }
    return true;
  }

  function validateFrameMessage(data, direction) {
    if (!data || typeof data !== "object" || Array.isArray(data)) return false;
    if (data.protocolVersion !== FRAME_PROTOCOL_VERSION) return false;
    if (hasForbiddenFrameKey(data, 0)) return false;

    if (direction === "parent-to-iframe") {
      if (data.type !== "n1-study-state") return false;
      if (!Number.isSafeInteger(data.generation) || data.generation < 0) return false;
      if (!AUTH_STATUSES.has(data.authStatus)) return false;
      if (!SYNC_STATUSES.has(data.syncStatus)) return false;
      if (typeof data.userLabel !== "string" || data.userLabel.length > 160) return false;
      if (typeof data.syncMessage !== "string" || data.syncMessage.length > 240) return false;
      if (!Number.isSafeInteger(data.pendingCount) || data.pendingCount < 0) return false;
      if (typeof data.hasLocalImportCandidate !== "boolean") return false;
      if (!Number.isSafeInteger(data.localImportCount) || data.localImportCount < 0) return false;
      if (typeof data.resetScreen !== "boolean") return false;
      if (!isValidSnapshotShape(data.progress)) return false;
      return true;
    }

    if (direction === "iframe-to-parent") {
      if (data.type === "n1-arcade-ready") {
        if (data.guestSnapshot !== undefined && !isValidSnapshotShape(data.guestSnapshot)) {
          return false;
        }
        return true;
      }
      if (data.type === "n1-arcade-mutation") {
        if (!Number.isSafeInteger(data.generation) || data.generation < 0) return false;
        const checked = validateArcadeMutation(data.mutation);
        return checked.ok;
      }
      if (data.type === "n1-arcade-command") {
        if (!IFRAME_COMMANDS.has(data.command)) return false;
        if (data.command !== "open-account" && (!Number.isSafeInteger(data.generation) || data.generation < 0)) return false;
        if (data.guestSnapshot !== undefined && !isValidSnapshotShape(data.guestSnapshot)) {
          return false;
        }
        return true;
      }
    }
    return false;
  }

  function sanitizeStateForIframe(state, resetScreen) {
    const isSignedIn = state.authStatus === "signed-in";
    return {
      type: "n1-study-state",
      protocolVersion: FRAME_PROTOCOL_VERSION,
      generation: state.generation,
      authStatus: state.authStatus,
      userLabel: isSignedIn && state.user && typeof state.user.email === "string" ? state.user.email.slice(0, 160) : "",
      syncStatus: state.syncStatus,
      syncMessage: typeof state.syncMessage === "string" ? state.syncMessage.slice(0, 240) : "",
      pendingCount: isSignedIn ? state.pendingCount || 0 : 0,
      hasLocalImportCandidate: isSignedIn ? Boolean(state.hasLocalImportCandidate) : false,
      localImportCount: isSignedIn ? state.localImportCount || 0 : 0,
      resetScreen: Boolean(resetScreen),
      progress: isSignedIn ? state.arcadeSnapshot || emptyArcadeSnapshot() : null
    };
  }

  function createParentArcadeBridge(options) {
    const win = options.win;
    const frame = options.frame;
    const controller = options.controller;
    const onOpenAccount = typeof options.onOpenAccount === "function" ? options.onOpenAccount : () => {};
    let lastGenerationSent = -1;

    function targetOrigin() {
      return !win.origin || win.origin === "null" ? "*" : win.origin;
    }

    function expectedEventOrigin() {
      return !win.origin || win.origin === "null" ? "null" : win.origin;
    }

    function postState(state, forceReset) {
      const target = frame && frame.contentWindow;
      if (!target || typeof target.postMessage !== "function") return;
      const resetScreen = Boolean(forceReset || (lastGenerationSent !== -1 && state.generation !== lastGenerationSent));
      lastGenerationSent = state.generation;
      const payload = sanitizeStateForIframe(state, resetScreen);
      if (!validateFrameMessage(payload, "parent-to-iframe")) return;
      target.postMessage(payload, targetOrigin());
    }

    function handleMessage(event) {
      if (!frame || event.source !== frame.contentWindow) return;
      if (event.origin !== expectedEventOrigin()) return;
      if (!validateFrameMessage(event.data, "iframe-to-parent")) return;

      const msg = event.data;
      if (msg.type === "n1-arcade-ready") {
        if (msg.guestSnapshot) {
          controller.setExternalGuestSnapshot(msg.guestSnapshot);
        }
        postState(controller.getState(), false);
        return;
      }

      if (msg.type === "n1-arcade-mutation") {
        const current = controller.getState();
        if (msg.generation !== current.generation || current.authStatus !== "signed-in") {
          // Drop late mutation from a previous account or signed-out state,
          // and resync the iframe to authoritative parent state.
          postState(current, true);
          return;
        }
        controller.recordArcadeMutation(msg.mutation);
        return;
      }

      if (msg.type === "n1-arcade-command") {
        const state = controller.getState();
        if (msg.command !== "open-account" && (msg.generation !== state.generation || state.authStatus !== "signed-in")) {
          postState(state, false);
          return;
        }
        if (msg.command === "refresh") {
          controller.refresh();
        } else if (msg.command === "retry") {
          controller.retryPending();
        } else if (msg.command === "import-local") {
          controller.importGuestProgress();
        } else if (msg.command === "dismiss-import") {
          controller.dismissGuestImport();
        } else if (msg.command === "open-account") {
          onOpenAccount();
        }
      }
    }

    function handleFrameLoad() {
      postState(controller.getState(), false);
    }

    win.addEventListener("message", handleMessage);
    if (frame && typeof frame.addEventListener === "function") {
      frame.addEventListener("load", handleFrameLoad);
    }
    const unsubscribe = controller.subscribe((state, meta) => {
      const reset = meta && (meta.reason === "sign-out" || meta.reason === "account-switch" || meta.reason === "sign-in");
      postState(state, reset);
    });

    return {
      syncNow() {
        postState(controller.getState(), false);
      },
      destroy() {
        unsubscribe();
        if (typeof win.removeEventListener === "function") {
          win.removeEventListener("message", handleMessage);
        }
        if (frame && typeof frame.removeEventListener === "function") {
          frame.removeEventListener("load", handleFrameLoad);
        }
      }
    };
  }

  function createIframeArcadeBridge(options) {
    const win = options.win;
    const parentWin = options.parentWin || win.parent;
    const onState = typeof options.onState === "function" ? options.onState : () => {};
    let lastGeneration = -1;

    function targetOrigin() {
      return !win.origin || win.origin === "null" ? "*" : win.origin;
    }

    function expectedEventOrigin() {
      return !win.origin || win.origin === "null" ? "null" : win.origin;
    }

    function handleMessage(event) {
      if (event.source !== parentWin) return;
      if (event.origin !== expectedEventOrigin()) return;
      if (!validateFrameMessage(event.data, "parent-to-iframe")) return;
      if (event.data.generation < lastGeneration) return;
      lastGeneration = event.data.generation;
      onState(event.data);
    }

    win.addEventListener("message", handleMessage);

    return {
      sendReady(guestSnapshot) {
        const msg = {
          type: "n1-arcade-ready",
          protocolVersion: FRAME_PROTOCOL_VERSION,
          guestSnapshot: guestSnapshot || null
        };
        if (parentWin && typeof parentWin.postMessage === "function") {
          parentWin.postMessage(msg, targetOrigin());
        }
      },
      sendMutation(generation, mutation) {
        const checked = validateArcadeMutation(mutation);
        if (!checked.ok) return false;
        const msg = {
          type: "n1-arcade-mutation",
          protocolVersion: FRAME_PROTOCOL_VERSION,
          generation,
          mutation: checked.value
        };
        if (parentWin && typeof parentWin.postMessage === "function") {
          parentWin.postMessage(msg, targetOrigin());
          return true;
        }
        return false;
      },
      sendCommand(command, guestSnapshot) {
        if (!IFRAME_COMMANDS.has(command)) return false;
        const msg = {
          type: "n1-arcade-command",
          protocolVersion: FRAME_PROTOCOL_VERSION,
          generation: lastGeneration,
          command,
          ...(guestSnapshot !== undefined ? { guestSnapshot } : {})
        };
        if (parentWin && typeof parentWin.postMessage === "function") {
          parentWin.postMessage(msg, targetOrigin());
          return true;
        }
        return false;
      },
      destroy() {
        if (typeof win.removeEventListener === "function") {
          win.removeEventListener("message", handleMessage);
        }
      }
    };
  }

  // ============================================================================
  // Supabase Browser Adapter (implements the StudyAdapter interface)
  // ============================================================================

  function loadScriptOnce(doc, url, integrity) {
    return new Promise((resolve) => {
      if (!doc || !doc.createElement || !doc.head) {
        resolve(false);
        return;
      }
      const existing = doc.querySelector('script[data-nsh-supabase-sdk="true"]');
      if (existing) {
        if (existing.dataset.loaded === "true") {
          resolve(true);
          return;
        }
        existing.addEventListener("load", () => resolve(true), { once: true });
        existing.addEventListener("error", () => resolve(false), { once: true });
        return;
      }
      const script = doc.createElement("script");
      script.src = url;
      script.async = true;
      script.referrerPolicy = "no-referrer";
      script.dataset.nshSupabaseSdk = "true";
      if (integrity) {
        script.integrity = integrity;
        script.crossOrigin = "anonymous";
      }
      script.addEventListener("load", () => {
        script.dataset.loaded = "true";
        resolve(true);
      }, { once: true });
      script.addEventListener("error", () => resolve(false), { once: true });
      doc.head.appendChild(script);
    });
  }

  function formatAdapterError(err, fallback) {
    if (!err) return { code: "UNKNOWN_ERROR", message: fallback || "Unexpected error." };
    const message = typeof err.message === "string" && err.message ? err.message : fallback || "Request failed.";
    const code = err.code || (err.status ? String(err.status) : "REQUEST_ERROR");
    return { code, message };
  }

  function createSupabaseStudyAdapter(options) {
    const opts = options || {};
    const config = opts.config || null;
    let client = opts.supabaseClient || null;
    let setup = null;
    // Only the exact grant committed by this setup may be retried or cancelled.
    let pendingGrant = null;
    const matchesGrant = session => pendingGrant && session?.user?.id === pendingGrant.uid &&
      (session.access_token || session) === pendingGrant.identity;
    let recoveryUser = null;
    let recoveryBaseline;
    // Coordinate our own writers across tabs without entering the SDK's lock
    // from inside an auth notification.
    function authWrite(fn) {
      const locks = globalObj.navigator?.locks;
      return locks ? locks.request("nsh-study-auth", fn) : fn();
    }
    let createSetup;
    const changed = () => ({ ok: false, code: "STALE_SESSION", message: "Session changed. Sign in again or use Forgot password." });

    // Session storage is shared and mutable. Authorize the captured subject
    // against the request JWT before exposing any account cache.
    async function stillSignedIn(uid) {
      const current = await client.auth.getSession();
      return !current.error && current.data.session?.user?.id === uid;
    }

    async function activeSession(observe, requireGrant = false) {
      try {
        const { data, error } = await client.auth.getSession();
        if (error) return { ok: false, ...formatAdapterError(error, "Could not restore session.") };
        const user = extractUser(data.session);
        observe?.(user);
        if (requireGrant && !matchesGrant(data.session)) return changed();
        if (!user) return { ok: true, user: null };
        const gate = await client.rpc("nsh_password_ready", { p_expected_user_id: user.id });
        const latest = await client.auth.getSession();
        if (latest.error || latest.data.session?.user?.id !== user.id ||
            latest.data.session.access_token !== data.session.access_token ||
            (requireGrant && !matchesGrant(latest.data.session))) return changed();
        if (gate.error || gate.data !== true) {
          return { ok: false, code: "ACCOUNT_UNVERIFIED", message: "Could not verify account activation. Reconnect or use Forgot password to finish setup." };
        }
        return { ok: true, user };
      } catch (err) {
        return { ok: false, ...formatAdapterError(err, "Could not verify session.") };
      }
    }

    const globalObj = opts.globalObj || (typeof globalThis !== "undefined" ? globalThis : {});
    const doc = opts.document || (typeof document !== "undefined" ? document : null);

    async function init() {
      if (client) {
        return { ok: true, available: true };
      }
      if (!isConfiguredSupabaseConfig(config)) {
        return {
          ok: false,
          available: false,
          code: "NOT_CONFIGURED",
          message: "Cloud sync is not configured for this preview. Guest mode is active."
        };
      }
      let sdk = globalObj.supabase;
      if (!sdk || typeof sdk.createClient !== "function") {
        if (config.sdkUrl && doc) {
          await loadScriptOnce(doc, config.sdkUrl, config.sdkIntegrity || "");
          sdk = globalObj.supabase;
        }
      }
      if (!sdk || typeof sdk.createClient !== "function") {
        return {
          ok: false,
          available: false,
          code: "SDK_UNAVAILABLE",
          message: "Supabase client library is unavailable offline. Guest mode is active."
        };
      }
      try {
        client = sdk.createClient(config.url.trim(), config.publishableKey.trim(), {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: false
          }
        });
        createSetup = (detectSessionInUrl) => sdk.createClient(config.url.trim(), config.publishableKey.trim(), {
          auth: { storageKey: "nsh-setup-" + createUuid(), persistSession: false, autoRefreshToken: false, detectSessionInUrl }
        });
        const hash = new URLSearchParams((globalObj.location?.hash || "").slice(1));
        if (hash.get("type") === "recovery" && hash.has("access_token")) {
          const baseline = await client.auth.getSession();
          if (baseline.error) throw baseline.error;
          recoveryBaseline = baseline.data.session?.user?.id;
          setup = createSetup(true);
          const recovered = await setup.auth.getSession();
          recoveryUser = extractUser(recovered.data?.session);
          if (!recoveryUser) setup = null;
        }
        return { ok: true, available: true };
      } catch (err) {
        return {
          ok: false,
          available: false,
          ...formatAdapterError(err, "Could not initialize Supabase client.")
        };
      }
    }

    function requireClient() {
      if (!client) {
        return {
          ok: false,
          code: "UNAVAILABLE",
          message: "Supabase client is not initialized."
        };
      }
      return null;
    }

    function extractUser(session) {
      const u = session && session.user;
      if (!u || !u.id) return null;
      return { id: String(u.id), email: String(u.email || "") };
    }

    return {
      kind: "supabase",
      activationPending: uid => Boolean(uid && pendingGrant?.uid === uid),
      isAvailable() {
        return Boolean(client);
      },
      init,

      async getSession(observe) {
        return requireClient() || activeSession(observe);
      },

      onAuthStateChange(handler) {
        let revision = 0;
        // SDK callbacks may run inside the auth lock. Re-read shared storage
        // after release instead of trusting a delayed BroadcastChannel payload.
        const reconcile = event => {
          if (event === "INITIAL_SESSION") return;
          const ticket = ++revision;
          setTimeout(async () => {
            if (ticket !== revision) return;
            const current = await activeSession(observed => {
              if (ticket === revision && observed) handler("SESSION_CHANGING", observed);
            });
            if (ticket !== revision) return;
            if (recoveryUser && current.user?.id === recoveryBaseline && event !== "SIGNED_OUT") return;
            if (current.user) handler("SIGNED_IN", current.user);
            else handler(current.ok ? "SIGNED_OUT" : "SESSION_UNVERIFIED", null);
          }, 0);
        };
        const { data } = client.auth.onAuthStateChange(reconcile);
        // Older browsers may lack BroadcastChannel. The storage event is a
        // hint only. Never use its payload as proof of identity.
        const storageChanged = event => {
          if (!event.key || event.key === client.storageKey) reconcile(event.newValue ? "SIGNED_IN" : "SIGNED_OUT");
        };
        globalObj.addEventListener?.("storage", storageChanged);
        if (recoveryUser) handler("PASSWORD_RECOVERY", recoveryUser);
        return () => {
          revision++;
          globalObj.removeEventListener?.("storage", storageChanged);
          data.subscription.unsubscribe();
          pendingGrant = setup = recoveryUser = null;
        };
      },

      async signInWithPassword({ email, password }) {
        const missing = requireClient();
        if (missing) return missing;
        try {
          const { data, error } = await authWrite(() => client.auth.signInWithPassword({
            email: String(email || "").trim(),
            password: String(password || "")
          }));
          if (error) return { ok: false, ...formatAdapterError(error, "Sign-in failed.") };
          const current = await activeSession();
          if (!current.ok) return current;
          return current.user && current.user.id === data.session?.user?.id ? current : changed();
        } catch (err) {
          return { ok: false, ...formatAdapterError(err, "Network error during sign-in.") };
        }
      },

      async signOut(expectedUid) {
        const missing = requireClient();
        if (missing) return { ok: true };
        try {
          return await authWrite(async () => {
            const local = await client.auth.getSession();
            if (local.error) return changed();
            if (local.data.session && expectedUid !== undefined) {
              if (expectedUid === null && !matchesGrant(local.data.session)) {
                // Cancel must leave an independently established session alone.
                if (!pendingGrant) return changed();
                pendingGrant = null;
                return { ...changed(), grantReplaced: true };
              }
              if (expectedUid !== null && local.data.session.user.id !== expectedUid) return changed();
            }
            const target = expectedUid === null && setup ? setup : client;
            const { error } = await target.auth.signOut({ scope: "local" });
            if (error) return { ok: false, ...formatAdapterError(error, "Sign-out failed.") };
            const check = await target.auth.getSession();
            if (check.error || check.data.session) return changed();
            pendingGrant = setup = recoveryUser = null;
            return { ok: true };
          });
        } catch (err) {
          return { ok: false, ...formatAdapterError(err, "Network error during sign-out.") };
        }
      },

      async resetPasswordForEmail(email, optsReset) {
        const missing = requireClient();
        if (missing) return missing;
        const redirectTo =
          (optsReset && optsReset.redirectTo) ||
          (config && config.passwordResetRedirectUrl) ||
          undefined;
        try {
          const { error } = await client.auth.resetPasswordForEmail(
            String(email || "").trim(),
            redirectTo ? { redirectTo } : undefined
          );
          if (error) return { ok: false, ...formatAdapterError(error, "Could not send password reset email.") };
          return { ok: true };
        } catch (err) {
          return { ok: false, ...formatAdapterError(err, "Network error requesting password reset.") };
        }
      },

      async submitInviteRequest(payload) {
        const missing = requireClient();
        if (missing) return missing;
        const p = payload && typeof payload === "object" ? payload : {};
        try {
          const { data, error } = await client.rpc("submit_invite_request", {
            p_full_name: String(p.fullName || "").trim(),
            p_email: String(p.email || "").trim().toLowerCase(),
            p_note: String(p.note || "").trim(),
            p_website: String(p.website || "").trim()
          });
          if (error) return { ok: false, ...formatAdapterError(error, "Could not submit invite request.") };
          return { ok: true, deduplicated: Boolean(data && data.deduplicated) };
        } catch (err) {
          return { ok: false, ...formatAdapterError(err, "Network error submitting invite request.") };
        }
      },

      async updatePassword(newPassword, uid, stillCurrent) {
        const missing = requireClient();
        if (missing) return missing;
        const pw = String(newPassword || "");
        try {
          if (pendingGrant && pendingGrant.uid === uid && stillCurrent()) {
            const retry = await activeSession(null, true);
            if (retry.ok && stillCurrent()) pendingGrant = null;
            return retry;
          }
          const isolated = setup;
          if (!isolated || !uid) return changed();
          const verified = await isolated.auth.getSession();
          const baseline = recoveryUser ? recoveryBaseline : undefined;
          const before = await client.auth.getSession();
          if (verified.error || verified.data.session?.user?.id !== uid || before.error ||
              before.data.session?.user?.id !== baseline || !stillCurrent() || isolated !== setup) return changed();
          const { data, error } = await isolated.auth.updateUser({
            password: pw
          });
          if (error) {
            const formatted = formatAdapterError(error, "Could not update password.");
            return {
              ok: false,
              ...formatted,
              message: sanitizeSecretFromMessage(formatted.message, [pw])
            };
          }
          if (data.user?.id !== uid) return { ...changed(), code: "SESSION_USER_MISMATCH" };
          if (!stillCurrent() || isolated !== setup) return changed();
          // A successful update does not change the OTP token's AMR. Only
          // promote a fresh password grant for the same verified subject.
          const grant = await isolated.auth.signInWithPassword({ email: data.user.email, password: pw });
          const session = grant.data?.session;
          if (grant.error || session?.user?.id !== uid) return changed();
          return await authWrite(async () => {
            const shared = await client.auth.getSession();
            if (shared.error || shared.data.session?.user?.id !== baseline ||
                !stillCurrent() || isolated !== setup) return changed();
            const promoted = await client.auth.setSession({
              access_token: session.access_token, refresh_token: session.refresh_token
            });
            if (promoted.error || promoted.data.session?.user?.id !== uid) return changed();
            setup = recoveryUser = null;
            pendingGrant = { uid, identity: promoted.data.session.access_token || promoted.data.session };
            const current = await activeSession(null, true);
            if (current.ok) pendingGrant = null;
            return current;
          });
        } catch (err) {
          const formatted = formatAdapterError(err, "Network error updating password.");
          return {
            ok: false,
            ...formatted,
            networkError: true,
            message: sanitizeSecretFromMessage(formatted.message, [pw])
          };
        }
      },

      async verifyInviteToken(optsVerify) {
        const missing = requireClient();
        if (missing) return missing;
        const tokenHash = String((optsVerify && optsVerify.tokenHash) || "").trim();
        const token = String((optsVerify && optsVerify.token) || "").trim();
        const email = String((optsVerify && optsVerify.email) || "").trim();
        if (!tokenHash && !(email && token)) {
          return {
            ok: false,
            code: "INVALID_INVITE_INPUT",
            message: "Enter your email and 6-digit invite code, or open a valid invite link."
          };
        }
        if (!createSetup) {
          return {
            ok: false,
            code: "UNSUPPORTED",
            message: "Invite verification is not supported by this auth client."
          };
        }
        const payload = tokenHash
          ? { token_hash: tokenHash, type: "invite" }
          : { email, token, type: "invite" };
        try {
          const existing = await client.auth.getSession();
          if (existing.error || existing.data.session || recoveryUser) return changed();
          const isolated = createSetup(false);
          pendingGrant = null;
          setup = isolated;
          const { data, error } = await isolated.auth.verifyOtp(payload);
          if (isolated !== setup) return changed();
          if (error) {
            const formatted = formatAdapterError(error, "Invite link or code is invalid or expired.");
            const expired = isExpiredOrConsumedInviteError(error);
            return {
              ok: false,
              ...formatted,
              expired,
              message: sanitizeSecretFromMessage(
                expired
                  ? "This invite link or code has expired or was already used. Ask your instructor for a new invite."
                  : formatted.message,
                [tokenHash, token]
              )
            };
          }
          const verifiedUser = extractUser(data?.session);
          if (!verifiedUser) return changed();
          return { ok: true, user: verifiedUser };
        } catch (err) {
          const formatted = formatAdapterError(err, "Network error verifying invite.");
          return {
            ok: false,
            ...formatted,
            networkError: true,
            message: sanitizeSecretFromMessage(formatted.message, [tokenHash, token])
          };
        }
      },

      async fetchArcadeProgress(uid) {
        if (!uid) return changed();
        const missing = requireClient();
        if (missing) return missing;
        try {
          const { data, error } = await client
            .from("arcade_round_progress")
            .select("round_key,missed,practiced,mastered,flagged,study_version,flag_version,updated_at")
            .eq("user_id", uid);
          if (error) return { ok: false, ...formatAdapterError(error, "Could not load Arcade progress.") };
          if (!await stillSignedIn(uid)) return changed();
          const rows = Array.isArray(data) ? data.map(normalizeArcadeRow).filter(Boolean) : [];
          return { ok: true, rows };
        } catch (err) {
          return { ok: false, ...formatAdapterError(err, "Network error loading Arcade progress.") };
        }
      },

      async applyArcadeMutation(mutation, uid) {
        if (!uid) return changed();
        const missing = requireClient();
        if (missing) return missing;
        try {
          const { data, error } = await client.rpc("apply_arcade_round_mutation", {
            p_expected_user_id: uid,
            p_round_key: mutation.roundKey,
            p_kind: mutation.kind,
            p_client_version: mutation.clientVersion,
            p_mutation_id: mutation.mutationId,
            p_flagged: mutation.kind === "set_flag" ? Boolean(mutation.flagged) : null
          });
          if (error) return { ok: false, ...formatAdapterError(error, "Could not save Arcade update.") };
          const record = Array.isArray(data) ? data[0] : data;
          const row = normalizeArcadeRow(record);
          return {
            ok: true,
            row,
            applied: Boolean(record && record.applied),
            deduplicated: Boolean(record && record.deduplicated),
            stale: Boolean(record && record.stale)
          };
        } catch (err) {
          return { ok: false, ...formatAdapterError(err, "Network error saving Arcade update.") };
        }
      },

      async importArcadeProgress(rows, uid) {
        if (!uid) return changed();
        const missing = requireClient();
        if (missing) return missing;
        try {
          const { data, error } = await client.rpc("import_arcade_progress", {
            p_expected_user_id: uid,
            p_rows: rows
          });
          if (error) return { ok: false, ...formatAdapterError(error, "Could not import local progress.") };
          const record = Array.isArray(data) ? data[0] : data;
          if (!record || record.imported_study_count == null || record.imported_flag_count == null) {
            return { ok: false, code: "MISSING_ACK" };
          }
          return {
            ok: true,
            importedStudyCount: Number(record && record.imported_study_count) || 0,
            importedFlagCount: Number(record && record.imported_flag_count) || 0
          };
        } catch (err) {
          return { ok: false, ...formatAdapterError(err, "Network error importing local progress.") };
        }
      },

      async saveAssessmentAttempt(attempt, uid) {
        if (!uid) return changed();
        const missing = requireClient();
        if (missing) return missing;
        try {
          const { data, error } = await client.rpc("save_assessment_attempt", {
            p_expected_user_id: uid,
            p_attempt_id: attempt.attempt_id,
            p_assessment_id: attempt.assessment_id,
            p_assessment_version: attempt.assessment_version,
            p_score: attempt.score,
            p_max_score: attempt.max_score,
            p_completed_at: attempt.completed_at,
            p_metadata: attempt.metadata || {}
          });
          if (error) return { ok: false, ...formatAdapterError(error, "Could not save assessment attempt.") };
          const record = Array.isArray(data) ? data[0] : data;
          if (record?.attempt_id?.toLowerCase() !== attempt.attempt_id.toLowerCase()) {
            return { ok: false, code: "MISSING_ACK" };
          }
          return {
            ok: true,
            attempt: normalizeAssessmentAttemptRow(record),
            deduplicated: Boolean(record && record.deduplicated)
          };
        } catch (err) {
          return { ok: false, ...formatAdapterError(err, "Network error saving assessment attempt.") };
        }
      },

      async listAssessmentAttempts(filter, uid) {
        if (!uid) return changed();
        const missing = requireClient();
        if (missing) return missing;
        try {
          let query = client
            .from("assessment_attempts")
            .select("attempt_id,assessment_id,assessment_version,score,max_score,completed_at,metadata,created_at")
            .eq("user_id", uid)
            .order("completed_at", { ascending: false })
            .order("attempt_id", { ascending: true });
          if (filter && filter.assessmentId) {
            query = query.eq("assessment_id", String(filter.assessmentId));
          }
          const { data, error } = await query;
          if (error) return { ok: false, ...formatAdapterError(error, "Could not load assessment history.") };
          if (!await stillSignedIn(uid)) return changed();
          const attempts = Array.isArray(data) ? data.map(normalizeAssessmentAttemptRow).filter(Boolean) : [];
          return { ok: true, attempts };
        } catch (err) {
          return { ok: false, ...formatAdapterError(err, "Network error loading assessment history.") };
        }
      },

      async getAssessmentAttempt(attemptId, uid) {
        if (!uid) return changed();
        const missing = requireClient();
        if (missing) return missing;
        try {
          const { data, error } = await client
            .from("assessment_attempts")
            .select("attempt_id,assessment_id,assessment_version,score,max_score,completed_at,metadata,created_at")
            .eq("user_id", uid)
            .eq("attempt_id", String(attemptId))
            .maybeSingle();
          if (error) return { ok: false, ...formatAdapterError(error, "Could not load assessment attempt.") };
          if (!await stillSignedIn(uid)) return changed();
          return { ok: true, attempt: data ? normalizeAssessmentAttemptRow(data) : null };
        } catch (err) {
          return { ok: false, ...formatAdapterError(err, "Network error loading assessment attempt.") };
        }
      },

      async setAssessmentQuestionFlag(input, uid) {
        if (!uid) return changed();
        const missing = requireClient();
        if (missing) return missing;
        try {
          const { data, error } = await client.rpc("set_assessment_question_flag", {
            p_expected_user_id: uid,
            p_assessment_id: input.assessmentId,
            p_question_id: input.questionId,
            p_flagged: Boolean(input.flagged),
            p_flag_version: input.flagVersion,
            p_mutation_id: input.mutationId
          });
          if (error) return { ok: false, ...formatAdapterError(error, "Could not update question flag.") };
          const record = Array.isArray(data) ? data[0] : data;
          if (record?.assessment_id !== input.assessmentId || record.question_id !== input.questionId) {
            return { ok: false, code: "MISSING_ACK" };
          }
          return {
            ok: true,
            flag: normalizeAssessmentFlagRow(record),
            applied: Boolean(record && record.applied),
            deduplicated: Boolean(record && record.deduplicated),
            stale: Boolean(record && record.stale)
          };
        } catch (err) {
          return { ok: false, ...formatAdapterError(err, "Network error updating question flag.") };
        }
      },

      async listAssessmentQuestionFlags(filter, uid) {
        if (!uid) return changed();
        const missing = requireClient();
        if (missing) return missing;
        try {
          let query = client
            .from("assessment_question_flags")
            .select("assessment_id,question_id,flagged,flag_version,updated_at")
            .eq("user_id", uid);
          if (filter && filter.assessmentId) {
            query = query.eq("assessment_id", String(filter.assessmentId));
          }
          if (!filter || !filter.includeUnflagged) {
            query = query.eq("flagged", true);
          }
          const { data, error } = await query;
          if (error) return { ok: false, ...formatAdapterError(error, "Could not load question flags.") };
          if (!await stillSignedIn(uid)) return changed();
          const flags = Array.isArray(data) ? data.map(normalizeAssessmentFlagRow).filter(Boolean) : [];
          return { ok: true, flags };
        } catch (err) {
          return { ok: false, ...formatAdapterError(err, "Network error loading question flags.") };
        }
      }
    };
  }

  // ============================================================================
  // Study Sync Controller (account isolation, HLC conflict safety, offline queue)
  // ============================================================================

  function createStudySyncController(options) {
    const opts = options || {};
    const adapter = opts.adapter;
    const storage = opts.storage || null;
    const now = typeof opts.now === "function" ? opts.now : () => Date.now();
    const isValidRoundKey = typeof opts.isValidRoundKey === "function" ? opts.isValidRoundKey : null;
    const getGuestSnapshotFn = typeof opts.getGuestSnapshot === "function" ? opts.getGuestSnapshot : null;
    const listeners = new Set();
    if (typeof opts.onChange === "function") listeners.add(opts.onChange);

    let generation = 0;
    let authStatus = "loading";
    let user = null;
    let syncStatus = "idle";
    let syncMessage = "";
    let lastSyncedAt = null;
    let rowsByKey = new Map();
    let maxStudyVersion = 0;
    let maxFlagVersion = 0;
    let assessmentFlagVersions = new Map();
    let externalGuestSnapshot = null;
    let pullRevision = 0;
    let flushInProgress = false;
    let authUnsubscribe = null;
    let pendingInviteTokenHash = "";
    let pendingInviteError = "";
    let inviteSetupPending = false;
    let inviteUser = null;
    let inviteOperationInFlight = false;
    let signingOut = false;
    let logoutRevision = 0;
    let signingIn = false;
    let eventActivation;
    const stale = () => ({ ok: false, code: "STALE_SESSION", message: "Session changed. Please try again." });
    let isDestroyed = false;

    function isCurrent(gen, uid) {
      return !isDestroyed && gen === generation && Boolean(user) && user.id === uid;
    }

    function cacheKeyFor(uid) {
      return CACHE_KEY_PREFIX + uid;
    }

    function queueKeyFor(uid) {
      return QUEUE_KEY_PREFIX + uid;
    }

    function importChoiceKeyFor(uid) {
      return IMPORT_CHOICE_PREFIX + uid;
    }

    function loadUserCache(uid) {
      const parsed = parseJson(safeStorageGet(storage, cacheKeyFor(uid)), null);
      if (!parsed || !Array.isArray(parsed.rows)) return [];
      return parsed.rows.map(normalizeArcadeRow).filter(Boolean);
    }

    function saveUserCache(uid, rowsMap) {
      const rows = Array.from(rowsMap.values());
      safeStorageSet(
        storage,
        cacheKeyFor(uid),
        JSON.stringify({ rows, savedAt: new Date(now()).toISOString() })
      );
    }

    // One atomic key per mutation. Tabs never replace another writer's list.
    // Keep a memory copy even after setItem succeeds in case reads later fail.
    const pendingByUser = new Map();
    const acknowledged = new Set();
    const storageErrors = new Set();
    function localPending(uid) {
      if (!pendingByUser.has(uid)) pendingByUser.set(uid, new Map());
      return pendingByUser.get(uid);
    }

    function isValidQueuedMutation(item) {
      if (!item || typeof item !== "object" || typeof item.mutationId !== "string" || !item.mutationId.trim()) {
        return false;
      }
      if (!Number.isFinite(item.clientVersion) || Math.trunc(item.clientVersion) < 1) {
        return false;
      }
      return validateArcadeMutation(item).ok;
    }

    function loadUserQueue(uid) {
      const base = queueKeyFor(uid);
      const prefix = base + ":item:";
      const ackPrefix = base + ":ack:";
      const merged = new Map(localPending(uid));
      try {
        // v1 arrays are read-only here. Mark individual legacy IDs acknowledged
        // until every item has been accepted, then retire the whole old array.
        const rawLegacy = storage.getItem(base);
        let hasValidLegacy = false;
        if (rawLegacy) {
          const legacy = parseJson(rawLegacy, null);
          if (Array.isArray(legacy)) {
            for (const item of legacy) {
              if (!isValidQueuedMutation(item)) continue;
              hasValidLegacy = true;
              if (!storage.getItem(ackPrefix + item.mutationId)) {
                merged.set(item.mutationId, item);
              }
            }
            if (!hasValidLegacy) {
              safeStorageRemove(storage, base);
            }
          } else {
            safeStorageRemove(storage, base);
          }
        }
        const keys = typeof storage.keys === "function" ? storage.keys() :
          Array.from({ length: storage.length }, (_, i) => storage.key(i));
        for (const key of keys) {
          if (!key) continue;
          if (!rawLegacy && key.startsWith(ackPrefix)) {
            safeStorageRemove(storage, key);
            continue;
          }
          if (!key.startsWith(prefix)) continue;
          const rawItem = storage.getItem(key);
          const item = parseJson(rawItem, null);
          if (isValidQueuedMutation(item) && key === prefix + item.mutationId) {
            merged.set(item.mutationId, item);
          } else {
            safeStorageRemove(storage, key);
          }
        }
        storageErrors.delete(uid);
      } catch {
        storageErrors.add(uid);
      }
      return [...merged.values()].filter(item => isValidQueuedMutation(item) && !acknowledged.has(base + ":" + item.mutationId))
        .sort((a, b) => a.clientVersion - b.clientVersion || String(a.mutationId).localeCompare(String(b.mutationId)));
    }

    function removeMutationFromUserQueue(uid, id) {
      const base = queueKeyFor(uid);
      localPending(uid).delete(id);
      acknowledged.add(base + ":" + id);
      safeStorageRemove(storage, base + ":item:" + id);
      const legacy = parseJson(safeStorageGet(storage, base), []);
      if (!Array.isArray(legacy) || !legacy.some(item => item && item.mutationId === id)) return;
      safeStorageSet(storage, base + ":ack:" + id, "1");
      const allAcked = legacy.every(item =>
        !isValidQueuedMutation(item) ||
        acknowledged.has(base + ":" + item.mutationId) ||
        Boolean(safeStorageGet(storage, base + ":ack:" + item.mutationId))
      );
      if (allAcked && safeStorageRemove(storage, base)) {
        for (const item of legacy) {
          if (item && typeof item.mutationId === "string") {
            safeStorageRemove(storage, base + ":ack:" + item.mutationId);
          }
        }
      }
    }

    function trackVersionsFromRows(rows) {
      for (const row of rows) {
        if (row.study_version > maxStudyVersion) maxStudyVersion = row.study_version;
        if (row.flag_version > maxFlagVersion) maxFlagVersion = row.flag_version;
      }
    }

    function nextArcadeVersion(axis) {
      const wall = Math.max(1, Math.trunc(now()));
      if (axis === "flag") {
        maxFlagVersion = Math.max(wall, maxFlagVersion + 1);
        return maxFlagVersion;
      }
      maxStudyVersion = Math.max(wall, maxStudyVersion + 1);
      return maxStudyVersion;
    }

    function nextAssessmentFlagVersion(assessmentId, questionId) {
      const key = assessmentId + "::" + questionId;
      const prev = assessmentFlagVersions.get(key) || 0;
      const wall = Math.max(1, Math.trunc(now()));
      const next = Math.max(wall, prev + 1);
      assessmentFlagVersions.set(key, next);
      return next;
    }

    function getResolvedGuestInfo() {
      if (safeStorageGet(storage, GUEST_PROGRESS_KEY) !== null) {
        return readGuestArcadeSnapshot(storage, isValidRoundKey);
      }
      if (externalGuestSnapshot) {
        const rows = snapshotToImportRows(externalGuestSnapshot, isValidRoundKey);
        return {
          snapshot: rowsToArcadeSnapshot(rows, isValidRoundKey),
          count: rows.length,
          hasUnmigratedLegacy: false
        };
      }
      if (getGuestSnapshotFn) {
        const snap = getGuestSnapshotFn();
        const rows = snapshotToImportRows(snap, isValidRoundKey);
        return {
          snapshot: rowsToArcadeSnapshot(rows, isValidRoundKey),
          count: rows.length,
          hasUnmigratedLegacy: false
        };
      }
      return readGuestArcadeSnapshot(storage, isValidRoundKey);
    }

    function getState() {
      const signedInUid = authStatus === "signed-in" && user ? user.id : null;
      const pendingCount = signedInUid ? loadUserQueue(signedInUid).length : 0;
      const volatile = signedInUid && [...localPending(signedInUid).keys()].some(id =>
        !safeStorageGet(storage, queueKeyFor(signedInUid) + ":item:" + id));
      const unreadable = signedInUid && storageErrors.has(signedInUid);
      const guestInfo = signedInUid ? getResolvedGuestInfo() : { count: 0, hasUnmigratedLegacy: false };
      const importChoice = signedInUid ? safeStorageGet(storage, importChoiceKeyFor(signedInUid)) : null;
      const hasLocalImportCandidate = Boolean(
        signedInUid && guestInfo.count > 0 && !importChoice
      );
      return {
        generation,
        authStatus,
        user: user ? { ...user } : null,
        syncStatus: volatile || unreadable ? "error" : pendingCount && syncStatus === "synced" ? "pending" : syncStatus,
        syncMessage: volatile ? "Changes are only in this tab. Retry before leaving." :
          unreadable ? "Cannot check browser storage for pending changes." :
          pendingCount && syncStatus === "synced" ? "Pending changes. Retry to sync." : syncMessage,
        lastSyncedAt,
        pendingCount,
        hasLocalImportCandidate,
        localImportCount: guestInfo.count,
        hasUnmigratedLegacy: Boolean(signedInUid && guestInfo.hasUnmigratedLegacy && !importChoice),
        activationPending: (authStatus === "invite-password" || authStatus === "recovery") &&
          Boolean(adapter?.activationPending?.(user?.id)),
        hasPendingInvite: Boolean(pendingInviteTokenHash),
        inviteSessionConflict: Boolean(pendingInviteTokenHash && authStatus === "signed-in" && user),
        inviteError: pendingInviteError,
        arcadeSnapshot: authStatus === "signed-in" ? rowsToArcadeSnapshot(rowsByKey, isValidRoundKey) : null
      };
    }

    function emit(reason) {
      const snapshot = getState();
      for (const listener of listeners) {
        try {
          listener(snapshot, { reason });
        } catch {
          // Keep other subscribers healthy if one callback throws.
        }
      }
    }

    function overlayUserQueue(uid) {
      const queue = loadUserQueue(uid);
      for (const item of queue) {
        const current = rowsByKey.get(item.roundKey);
        const updated = applyMutationLocally(current, item);
        rowsByKey.set(item.roundKey, updated);
        if (item.kind === "set_flag") {
          maxFlagVersion = Math.max(maxFlagVersion, item.clientVersion);
        } else {
          maxStudyVersion = Math.max(maxStudyVersion, item.clientVersion);
        }
      }
      return queue.length;
    }

    function resetToSignedOut(reason, message) {
      generation += 1;
      user = null;
      inviteUser = null;
      inviteSetupPending = false;

      rowsByKey = new Map();
      maxStudyVersion = 0;
      maxFlagVersion = 0;
      assessmentFlagVersions = new Map();
      flushInProgress = false;
      authStatus = adapter && adapter.isAvailable() ? "signed-out" : "unavailable";
      syncStatus = "idle";
      syncMessage = message || "";
      lastSyncedAt = null;
      emit(reason || "sign-out");
    }

    async function pullAndFlush(gen, uid) {
      if (!isCurrent(gen, uid)) return { ok: false, code: "STALE_SESSION" };
      syncStatus = "syncing";
      syncMessage = "Syncing study progress…";
      emit("sync");

      const revision = ++pullRevision;
      const fetchRes = await adapter.fetchArcadeProgress(uid);
      if (revision !== pullRevision || !isCurrent(gen, uid)) {
        return { ok: false, code: "STALE_SESSION" };
      }

      if (!fetchRes.ok) {
        const pending = loadUserQueue(uid).length;
        syncStatus = "error";
        syncMessage = pending
          ? `Offline or sync failed (${pending} pending). Previous saved progress is kept.`
          : "Could not load cloud progress. Showing last saved progress.";
        emit("error");
        return fetchRes;
      }

      // Merge server rows (authoritative base) and re-overlay any still-queued local mutations for THIS user.
      const nextMap = new Map();
      for (const row of fetchRes.rows || []) {
        nextMap.set(row.round_key, row);
      }
      rowsByKey = nextMap;
      trackVersionsFromRows(nextMap.values());
      const pendingCount = overlayUserQueue(uid);
      saveUserCache(uid, rowsByKey);

      if (pendingCount > 0) return flushQueue(gen, uid);
      if (storageErrors.has(uid)) return unreadableQueue();

      syncStatus = "synced";
      syncMessage = "Progress synced";
      lastSyncedAt = new Date(now()).toISOString();
      emit("sync");
      return { ok: true };
    }

    function unreadableQueue() {
      syncStatus = "error";
      syncMessage = "Cannot check browser storage for pending changes.";
      emit("error");
      return { ok: false, retryable: true, message: syncMessage };
    }

    async function flushQueue(gen, uid) {
      if (!isCurrent(gen, uid)) return { ok: false, code: "STALE_SESSION" };
      if (flushInProgress) return { ok: false, deferred: true, message: "Save in progress." };
      const initialQueue = loadUserQueue(uid);
      if (!initialQueue.length && storageErrors.has(uid)) return unreadableQueue();
      if (!initialQueue.length) {
        syncStatus = "synced";
        syncMessage = "Progress synced";
        lastSyncedAt = new Date(now()).toISOString();
        emit("sync");
        return { ok: true };
      }

      flushInProgress = true;
      syncStatus = "syncing";
      syncMessage = `Saving ${initialQueue.length} pending ${initialQueue.length === 1 ? "change" : "changes"}…`;
      emit("sync");

      try {
        while (true) {
          if (!isCurrent(gen, uid)) {
            return { ok: false, code: "STALE_SESSION" };
          }
          const queue = loadUserQueue(uid);
          if (!queue.length && storageErrors.has(uid)) return unreadableQueue();
          if (!queue.length) break;
          const nextItem = queue[0];
          if (localPending(uid).has(nextItem.mutationId)) {
            safeStorageSet(storage, queueKeyFor(uid) + ":item:" + nextItem.mutationId, JSON.stringify(nextItem));
          }
          let res;
          try {
            res = await adapter.applyArcadeMutation(nextItem, uid);
          } catch {
            res = { ok: false, code: "NETWORK_ERROR" };
          }
          if (res.ok && (!res.row || res.row.round_key !== nextItem.roundKey ||
              !(res.applied || res.deduplicated || res.stale))) {
            res = { ok: false, code: "MISSING_ACK" };
          }

          if (!res.ok) {
            if (isCurrent(gen, uid)) {
              syncStatus = "error";
              syncMessage = `Save failed (${queue.length} pending for retry). Local changes are preserved.`;
              emit("error");
            }
            return res;
          }

          // Server accepted (applied, deduplicated, or superseded by newer version).
          // Safe to remove this exact mutationId from uid's queue even if the UI already switched users.
          removeMutationFromUserQueue(uid, nextItem.mutationId);

          if (!isCurrent(gen, uid)) {
            return { ok: false, code: "STALE_SESSION" };
          }

          if (res.row) {
            pullRevision++; // A snapshot requested before this acknowledgement can be older.
            rowsByKey.set(res.row.round_key, res.row);
            trackVersionsFromRows([res.row]);
            // Re-overlay any remaining queued mutations for the same round on top of server response.
            const remaining = loadUserQueue(uid).filter((m) => m.roundKey === res.row.round_key);
            for (const rem of remaining) {
              rowsByKey.set(rem.roundKey, applyMutationLocally(rowsByKey.get(rem.roundKey), rem));
            }
            saveUserCache(uid, rowsByKey);
          }
        }

        if (isCurrent(gen, uid)) {
          syncStatus = "synced";
          syncMessage = "Progress synced";
          lastSyncedAt = new Date(now()).toISOString();
          emit("sync");
        }
        return { ok: true };
      } finally {
        if (isCurrent(gen, uid)) flushInProgress = false;
      }
    }

    async function activateUser(nextUser, reason) {
      const prevUid = user ? user.id : null;
      const isSameUser = prevUid === nextUser.id && authStatus === "signed-in";
      if (isSameUser) {
        user = { id: nextUser.id, email: nextUser.email || "" };
        return pullAndFlush(generation, user.id);
      }

      generation += 1;
      const myGen = generation;
      user = { id: nextUser.id, email: nextUser.email || "" };
      authStatus = "signed-in";
      rowsByKey = new Map();
      maxStudyVersion = 0;
      maxFlagVersion = 0;
      assessmentFlagVersions = new Map();
      flushInProgress = false;

      // Load this user's own cached rows + pending queue before network completes
      // so earlier saved state is preserved while loading or if offline.
      const cachedRows = loadUserCache(user.id);
      for (const row of cachedRows) {
        rowsByKey.set(row.round_key, row);
      }
      trackVersionsFromRows(cachedRows);
      const pending = overlayUserQueue(user.id);
      syncStatus = pending ? "pending" : "syncing";
      syncMessage = pending ? `${pending} pending change(s) queued…` : "Loading account progress…";
      emit(prevUid && prevUid !== user.id ? "account-switch" : reason || "sign-in");

      return pullAndFlush(myGen, user.id);
    }

    async function init() {
      generation += 1;
      authStatus = "loading";
      syncStatus = "idle";
      syncMessage = "Checking account session…";
      emit("init");

      if (!adapter) {
        authStatus = "unavailable";
        syncMessage = "Guest mode · Cloud sync adapter not configured.";
        emit("init");
        return getState();
      }

      const initGen = generation;
      const initRes = await adapter.init();
      if (isDestroyed || initGen !== generation) return getState();
      if (!initRes.ok || !adapter.isAvailable()) {
        authStatus = "unavailable";
        syncStatus = "idle";
        syncMessage = initRes.message || "Guest mode · Cloud sync unavailable.";
        emit("init");
        return getState();
      }

      if (authUnsubscribe) authUnsubscribe();
      authUnsubscribe = adapter.onAuthStateChange((event, nextUser) => {
        if (isDestroyed) return;

        if (event === "PASSWORD_RECOVERY" && nextUser) {
          generation += 1;
          pendingInviteTokenHash = "";
          pendingInviteError = "";
          inviteSetupPending = false;
          inviteUser = null;
          user = nextUser;
          authStatus = "recovery";
          syncStatus = "idle";
          syncMessage = "Choose a new password to finish account recovery.";
          emit("recovery");
          return;
        }

        if (event === "INITIAL_SESSION") return;
        // A storage read can invalidate the displayed account immediately.
        // Only a gated result may install its replacement.
        if (signingOut) logoutRevision++;
        if (event === "SESSION_CHANGING" || event === "SESSION_UNVERIFIED" || signingOut) {
          if (authStatus === "signed-in" && user.id !== nextUser?.id) {
            resetToSignedOut("account-switch", "Checking account session…");
          }
          return;
        }
        if (event === "SIGNED_OUT" || !nextUser) {
          if (user || inviteSetupPending || signingIn || authStatus === "loading") {
            resetToSignedOut("sign-out", "Signed out. Guest mode is active.");
            if (pendingInviteTokenHash) {
              authStatus = "invite-confirm";
              emit("invite-confirm");
            }
          }
          return;
        }
        if (authStatus === "recovery" && user?.id === nextUser.id) return;
        if (inviteSetupPending && inviteUser?.id === nextUser.id) return;
        if (user?.id === nextUser.id && authStatus === "signed-in") return;
        inviteSetupPending = false;
        inviteUser = null;
        eventActivation = activateUser(nextUser, "account-switch");
      });

      if (authStatus === "recovery") return getState();
      const sessionRes = await adapter.getSession();
      if (isDestroyed || initGen !== generation) return getState();
      if (authStatus === "recovery") {
        return getState();
      }
      if (!sessionRes.ok) {
        authStatus = "signed-out";
        syncStatus = "error";
        syncMessage = sessionRes.message || "Could not restore session. Guest mode is active.";
        emit("error");
        return getState();
      }
      if (sessionRes.user) {
        await activateUser(sessionRes.user, "session-restore");
        if (pendingInviteTokenHash && authStatus === "signed-in") {
          emit("invite-conflict");
        }
      } else if (pendingInviteTokenHash) {
        authStatus = "invite-confirm";
        syncStatus = "idle";
        syncMessage = "Confirm your invitation and set a password to activate your account.";
        emit("invite-confirm");
      } else {
        authStatus = "signed-out";
        syncStatus = "idle";
        syncMessage = pendingInviteError || "Guest mode · Sign in to sync progress across devices.";
        emit(pendingInviteError ? "invite-error" : "init");
      }
      return getState();
    }

    async function signIn(email, password) {
      if (!adapter || !adapter.isAvailable()) {
        return { ok: false, code: "UNAVAILABLE", message: "Cloud sign-in is unavailable." };
      }
      if (isDestroyed || signingIn || signingOut || inviteSetupPending || authStatus === "recovery" || authStatus === "loading") return stale();
      signingIn = true;
      const gen = generation;
      const prior = authStatus === "signed-in" && user?.id;
      try {
        const res = await adapter.signInWithPassword({ email, password });
        if (!res.ok || !res.user) return res;
        if (isDestroyed || (generation !== gen && !isCurrent(gen + 1, res.user.id))) return stale();
        pendingInviteError = "";
        if (generation === gen) await activateUser(res.user, "sign-in");
        else await eventActivation;
        const expectedGen = prior === res.user.id ? gen : gen + 1;
        return authStatus === "signed-in" && isCurrent(expectedGen, res.user.id) ? res : stale();
      } finally {
        signingIn = false;
      }
    }

    async function signOut(keepInvite = false) {
      if (isDestroyed || signingOut || signingIn || inviteOperationInFlight) return stale();
      signingOut = true;
      try {
        let res;
        try {
          res = await adapter.signOut(authStatus === "invite-password" ? null : user?.id ?? null);
        } catch {
          res = { ok: false, message: "Sign-out failed. Check your connection and retry." };
        }
        if (isDestroyed) return stale();
        if ((res.ok && authStatus === "signed-in") || res.grantReplaced) {
          resetToSignedOut("sign-out", "Checking account session…");
        }
        // Even an SDK error may follow a committed logout. Repeat a read
        // overtaken by an auth callback before deciding the invite state.
        let current, revision;
        do {
          revision = logoutRevision;
          current = await adapter.getSession(observed => {
            if (!isDestroyed && authStatus === "signed-in" && user.id !== observed?.id) {
              resetToSignedOut("account-switch", "Checking account session…");
            }
          });
          if (isDestroyed) return stale();
        } while (revision !== logoutRevision);
        if (!res.ok || !current.ok || current.user) {
          const failure = res.ok
            ? { ...stale(), message: "Could not confirm sign-out. Check your connection and retry." }
            : res;
          if (current.ok && current.user) {
            if (user?.id !== current.user.id) {
              inviteSetupPending = false;
              inviteUser = null;
              eventActivation = activateUser(current.user, "account-switch");
            }
          } else if (authStatus === "signed-in") {
            resetToSignedOut("sign-out", failure.message);
          } else if (authStatus === "signed-out") {
            syncMessage = failure.message;
            emit("error");
          }
          return failure;
        }
        if (!keepInvite) pendingInviteTokenHash = "";
        pendingInviteError = "";
        if (authStatus !== "signed-out") {
          resetToSignedOut("sign-out", "Signed out. Guest mode is active.");
        } else {
          syncMessage = "Signed out. Guest mode is active.";
          emit("sign-out");
        }
        if (pendingInviteTokenHash) {
          authStatus = "invite-confirm";
          emit("invite-confirm");
        }
        return { ok: true };
      } catch {
        if (!isDestroyed && authStatus === "signed-in") resetToSignedOut("sign-out", "Could not verify session.");
        return { ok: false, message: "Sign-out failed. Check your connection and retry." };
      } finally {
        signingOut = false;
      }
    }

    async function requestPasswordReset(email, redirectTo) {
      if (!adapter || !adapter.isAvailable()) {
        return { ok: false, code: "UNAVAILABLE", message: "Password recovery is unavailable offline." };
      }
      const trimmed = String(email || "").trim();
      if (!trimmed) {
        return { ok: false, code: "INVALID_EMAIL", message: "Enter your account email address." };
      }
      return adapter.resetPasswordForEmail(trimmed, {
        redirectTo: redirectTo || opts.passwordResetRedirectUrl || undefined
      });
    }

    async function submitInviteRequest(payload) {
      if (!adapter || !adapter.isAvailable() || typeof adapter.submitInviteRequest !== "function") {
        return {
          ok: false,
          code: "UNAVAILABLE",
          message: "Invite requests are unavailable while offline or before accounts are enabled."
        };
      }
      const p = payload && typeof payload === "object" ? payload : {};
      const fullName = String(p.fullName || "").trim();
      const email = String(p.email || "").trim().toLowerCase();
      const note = String(p.note || "").trim();
      const website = String(p.website || "").trim();
      if (!fullName || fullName.length > 120) {
        return { ok: false, code: "INVALID_NAME", message: "Enter your full name (up to 120 characters)." };
      }
      if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return { ok: false, code: "INVALID_EMAIL", message: "Enter a valid email address." };
      }
      if (note.length > 300) {
        return { ok: false, code: "INVALID_NOTE", message: "Keep your note under 300 characters." };
      }
      return adapter.submitInviteRequest({ fullName, email, note, website });
    }

    async function completePasswordRecovery(newPassword) {
      if (!adapter || !adapter.isAvailable()) {
        return { ok: false, code: "UNAVAILABLE", message: "Password update is unavailable offline." };
      }
      if (!adapter.activationPending?.(user?.id) && (typeof newPassword !== "string" || newPassword.length < 8)) {
        return { ok: false, code: "WEAK_PASSWORD", message: "Use at least 8 characters for your new password." };
      }
      if (authStatus !== "recovery" || !user || inviteOperationInFlight || signingOut) return stale();
      const gen = generation, uid = user.id;
      inviteOperationInFlight = true;
      try {
        const res = await adapter.updatePassword(newPassword, uid, () => isCurrent(gen, uid));
        if (!isCurrent(gen, uid)) return stale();
        if (!res.ok) return res;
        if (res.user?.id !== uid) return stale();
        await activateUser(res.user, "sign-in");
        return isCurrent(gen + 1, uid) ? res : stale();
      } finally {
        inviteOperationInFlight = false;
      }
    }

    function stageInviteTokenHash(tokenHash) {
      const clean = String(tokenHash || "").trim();
      if (!clean) return false;
      pendingInviteTokenHash = clean;
      pendingInviteError = "";
      if (authStatus === "signed-in" && user) {
        emit("invite-conflict");
        return true;
      }
      if (authStatus === "loading" || authStatus === "unavailable" || authStatus === "invite-password" || authStatus === "recovery") {
        return true;
      }
      authStatus = "invite-confirm";
      syncStatus = "idle";
      syncMessage = "Confirm your invitation and set a password to activate your account.";
      emit("invite-confirm");
      return true;
    }

    function stageInviteError(message) {
      pendingInviteTokenHash = "";
      pendingInviteError = String(
        message ||
          "This invite link has expired or was already used. Ask your instructor for a new invite, or enter a 6-digit invite code."
      );
      if (authStatus !== "loading") {
        emit("invite-error");
      }
      return true;
    }

    function stageInviteFromUrl(loc, hist) {
      const parsed = parseAndScrubInviteUrl(loc, hist);
      if (parsed.kind === "invite") {
        stageInviteTokenHash(parsed.tokenHash);
        return {
          kind: "invite",
          staged: true,
          scrubbed: parsed.scrubbed,
          cleanUrl: parsed.cleanUrl
        };
      }
      if (parsed.kind === "error") {
        stageInviteError(parsed.message);
        return {
          kind: "error",
          code: parsed.code,
          expired: parsed.expired,
          message: parsed.message,
          scrubbed: parsed.scrubbed,
          cleanUrl: parsed.cleanUrl
        };
      }
      return { kind: "none", staged: false, scrubbed: false };
    }

    function signOutForInvite() {
      return signOut(true);
    }

    function cancelInvite() {
      if (inviteOperationInFlight || signingOut) return stale();
      if (authStatus === "invite-password") return signOut();
      pendingInviteTokenHash = "";
      pendingInviteError = "";
      if (authStatus === "invite-confirm") {
        authStatus = "signed-out";
        syncMessage = "Guest mode · Sign in to sync progress across devices.";
      }
      emit("invite-cancelled");
      return { ok: true };
    }

    async function completeInvitePasswordOnly(newPassword) {
      if (signingOut || isDestroyed) return stale();
      if (!adapter || !adapter.isAvailable()) {
        return { ok: false, code: "UNAVAILABLE", message: "Password update is unavailable offline." };
      }
      if (authStatus !== "invite-password" || !inviteSetupPending || !inviteUser) {
        return {
          ok: false,
          code: "NO_ACTIVE_INVITE_SESSION",
          message: "No verified invitation session is waiting for a password."
        };
      }
      if (inviteOperationInFlight) {
        return {
          ok: false,
          code: "INVITE_IN_PROGRESS",
          message: "Password update is already in progress."
        };
      }
      if (!adapter.activationPending?.(user?.id) && (typeof newPassword !== "string" || newPassword.length < 8)) {
        return {
          ok: false,
          code: "WEAK_PASSWORD",
          stage: "password",
          retryable: true,
          message: "Use at least 8 characters for your new password."
        };
      }

      const expectedUser = { ...inviteUser };
      inviteOperationInFlight = true;
      const opGen = generation;
      try {
        const pwRes = await adapter.updatePassword(newPassword, expectedUser.id, () => isCurrent(opGen, expectedUser.id));
        if (isDestroyed || generation !== opGen || !inviteSetupPending) {
          return {
            ok: false,
            code: "STALE_SESSION",
            stage: "password",
            message: "Auth session changed while saving your password."
          };
        }
        if (!pwRes.ok) {
          syncStatus = "idle";
          syncMessage = pwRes.message || "Could not save password. Please choose another password.";
          emit("invite-password");
          return {
            ...pwRes,
            stage: "password",
            retryable: true
          };
        }
        const finalUser = pwRes.user || expectedUser;
        if (finalUser.id !== expectedUser.id) {
          generation += 1;
          inviteSetupPending = false;
          inviteUser = null;
          return {
            ok: false,
            code: "SESSION_USER_MISMATCH",
            stage: "password",
            message: "Session user mismatch while finalizing password."
          };
        }
        inviteSetupPending = false;
        inviteUser = null;
        await activateUser(finalUser, "sign-in");
        return isCurrent(opGen + 1, finalUser.id) ? { ok: true, user: finalUser } : stale();
      } finally {
        inviteOperationInFlight = false;
      }
    }

    async function completeInviteSetup(input) {
      const params = input || {};
      if (signingOut || signingIn || authStatus === "loading" || isDestroyed) return stale();
      if (!adapter || !adapter.isAvailable()) {
        return { ok: false, code: "UNAVAILABLE", message: "Cloud activation is unavailable offline." };
      }
      if (authStatus === "invite-password" && inviteSetupPending && inviteUser) {
        return completeInvitePasswordOnly(params.password);
      }
      if ((authStatus === "signed-in" || authStatus === "recovery") && user) {
        return {
          ok: false,
          code: "ACTIVE_SESSION_CONFLICT",
          message: "You are already signed in to another account. Sign out before accepting a new invitation."
        };
      }
      if (inviteOperationInFlight) {
        return {
          ok: false,
          code: "INVITE_IN_PROGRESS",
          message: "Invitation activation is already in progress."
        };
      }
      if (typeof params.password !== "string" || params.password.length < 8) {
        return {
          ok: false,
          code: "WEAK_PASSWORD",
          message: "Use at least 8 characters for your new password."
        };
      }

      const hashToUse = String(params.tokenHash || pendingInviteTokenHash || "").trim();
      const cleanEmail = String(params.email || "").trim();
      const cleanToken = String(params.token || "").trim();
      if (!hashToUse && !(cleanEmail && cleanToken)) {
        return {
          ok: false,
          code: "INVALID_INVITE_INPUT",
          message: "Enter your email and 6-digit invite code, or open a valid invite link."
        };
      }

      inviteOperationInFlight = true;
      inviteSetupPending = true;
      inviteUser = null;
      pendingInviteError = "";
      generation += 1;
      const opGen = generation;

      try {
        const verifyRes = await adapter.verifyInviteToken(
          hashToUse ? { tokenHash: hashToUse } : { email: cleanEmail, token: cleanToken }
        );

        if (isDestroyed || generation !== opGen) {
          inviteSetupPending = false;
          inviteUser = null;
          return {
            ok: false,
            code: "STALE_SESSION",
            stage: "verify",
            message: "Auth session changed while verifying invitation."
          };
        }

        if (!verifyRes.ok) {
          inviteSetupPending = false;
          inviteUser = null;
          if (verifyRes.expired || isExpiredOrConsumedInviteError(verifyRes)) {
            pendingInviteTokenHash = "";
            pendingInviteError =
              verifyRes.message ||
              "This invite link or code has expired or was already used. Ask your instructor for a new invite.";
            if (authStatus === "invite-confirm") {
              authStatus = "signed-out";
              syncStatus = "idle";
              syncMessage = pendingInviteError;
              emit("invite-error");
            }
          }
          return {
            ...verifyRes,
            stage: "verify"
          };
        }

        pendingInviteTokenHash = "";
        const verifiedUser = verifyRes.user || inviteUser;
        if (!verifiedUser || !verifiedUser.id) {
          inviteSetupPending = false;
          inviteUser = null;
          return {
            ok: false,
            code: "MISSING_INVITE_USER",
            stage: "verify",
            message: "Invitation verified, but no account session was returned."
          };
        }

        if (inviteUser && inviteUser.id !== verifiedUser.id) {
          generation += 1;
          inviteSetupPending = false;
          inviteUser = null;
          return {
            ok: false,
            code: "SESSION_USER_MISMATCH",
            stage: "verify",
            message: "Active session changed to a different user during activation."
          };
        }

        inviteUser = { id: verifiedUser.id, email: verifiedUser.email || "" };
        user = { ...inviteUser };
        authStatus = "invite-password";
        syncStatus = "idle";
        syncMessage = "Your invitation is verified. Choose a password to finish setup.";
        emit("invite-password");

        const pwRes = await adapter.updatePassword(params.password, verifiedUser.id, () => isCurrent(opGen, verifiedUser.id));
        if (isDestroyed || generation !== opGen || !inviteSetupPending) {
          return {
            ok: false,
            code: "STALE_SESSION",
            stage: "password",
            message: "Auth session changed while saving your password."
          };
        }

        if (!pwRes.ok) {
          syncStatus = "idle";
          syncMessage = pwRes.message || "Could not save password. Choose another password to finish setup.";
          emit("invite-password");
          return {
            ...pwRes,
            stage: "password",
            retryable: true
          };
        }

        const finalUser = pwRes.user || inviteUser;
        if (finalUser.id !== inviteUser.id) {
          generation += 1;
          inviteSetupPending = false;
          inviteUser = null;
          return {
            ok: false,
            code: "SESSION_USER_MISMATCH",
            stage: "password",
            message: "Session user mismatch while finalizing password."
          };
        }

        inviteSetupPending = false;
        inviteUser = null;
        await activateUser(finalUser, "sign-in");
        return isCurrent(opGen + 1, finalUser.id) ? { ok: true, user: finalUser } : stale();
      } finally {
        inviteOperationInFlight = false;
      }
    }

    async function recordArcadeMutation(rawMutation) {
      if (authStatus !== "signed-in" || !user) {
        return { ok: false, code: "SIGNED_OUT", message: "Not signed in." };
      }
      const checked = validateArcadeMutation(rawMutation);
      if (!checked.ok) {
        return { ok: false, code: "INVALID_MUTATION", message: checked.error };
      }

      const uid = user.id;
      const myGen = generation;
      // Include durable writes made by other tabs since the last pull.
      overlayUserQueue(uid);
      const axis = checked.value.kind === "set_flag" ? "flag" : "study";
      const mutation = {
        mutationId: createUuid(),
        roundKey: checked.value.roundKey,
        kind: checked.value.kind,
        flagged: checked.value.flagged,
        clientVersion: nextArcadeVersion(axis),
        createdAt: new Date(now()).toISOString()
      };

      // Optimistic local update + durable account-scoped queue entry.
      const updatedRow = applyMutationLocally(rowsByKey.get(mutation.roundKey), mutation);
      rowsByKey.set(mutation.roundKey, updatedRow);
      saveUserCache(uid, rowsByKey);

      localPending(uid).set(mutation.mutationId, mutation);
      safeStorageSet(storage, queueKeyFor(uid) + ":item:" + mutation.mutationId, JSON.stringify(mutation));
      const queue = loadUserQueue(uid);

      syncStatus = "pending";
      syncMessage = `Saving changes (${queue.length} pending)…`;
      emit("mutation");

      return flushQueue(myGen, uid);
    }

    async function refresh() {
      if (authStatus !== "signed-in" || !user) {
        return { ok: false, code: "SIGNED_OUT" };
      }
      return pullAndFlush(generation, user.id);
    }

    async function retryPending() {
      if (authStatus !== "signed-in" || !user) {
        return { ok: false, code: "SIGNED_OUT" };
      }
      return flushQueue(generation, user.id);
    }

    async function importGuestProgress(overrideSnapshot) {
      if (authStatus !== "signed-in" || !user) {
        return { ok: false, code: "SIGNED_OUT", message: "Sign in before importing local progress." };
      }
      const uid = user.id;
      const myGen = generation;
      const sourceSnapshot = overrideSnapshot || getResolvedGuestInfo().snapshot;
      const rows = snapshotToImportRows(sourceSnapshot, isValidRoundKey);
      if (!rows.length) {
        return { ok: true, importedStudyCount: 0, importedFlagCount: 0 };
      }

      syncStatus = "syncing";
      syncMessage = `Importing ${rows.length} browser-local ${rows.length === 1 ? "round" : "rounds"}…`;
      emit("sync");

      const res = await adapter.importArcadeProgress(rows, uid);
      if (!isCurrent(myGen, uid)) {
        return { ok: false, code: "STALE_SESSION" };
      }
      if (!res.ok) {
        syncStatus = "error";
        syncMessage = "Import failed. Your local browser progress is unchanged — you can safely retry.";
        emit("error");
        return res;
      }

      safeStorageSet(storage, importChoiceKeyFor(uid), "imported");
      await pullAndFlush(myGen, uid);
      return isCurrent(myGen, uid) ? res : stale();
    }

    function dismissGuestImport() {
      if (!user || authStatus !== "signed-in") return;
      safeStorageSet(storage, importChoiceKeyFor(user.id), "dismissed");
      emit("sync");
    }

    function setExternalGuestSnapshot(snapshot) {
      externalGuestSnapshot = snapshot || null;
      emit("sync");
    }

    // ------------------------------------------------------------------------
    // Callable Assessment Results & Question Flags API (account-scoped)
    // ------------------------------------------------------------------------
    const assessments = {
      async saveAttempt(input, saveOptions) {
        if (authStatus !== "signed-in" || !user || !adapter || !adapter.isAvailable()) {
          return { ok: false, code: "AUTH_REQUIRED", message: "Sign in to save assessment results." };
        }
        const checked = validateAssessmentAttempt(input);
        if (!checked.ok) {
          return { ok: false, code: "INVALID_ATTEMPT", message: checked.error };
        }
        const uid = user.id;
        const myGen = generation;
        const res = await adapter.saveAssessmentAttempt(checked.value, uid);
        if (!isCurrent(myGen, uid)) {
          return { ok: false, code: "STALE_SESSION", message: "Session changed before save completed." };
        }
        if (!res.ok) return res;

        const appliedFlags = [];
        if (saveOptions && saveOptions.applyFlaggedQuestionIds && checked.value.flagged_question_ids.length) {
          for (const questionId of checked.value.flagged_question_ids) {
            const flagRes = await assessments.flagQuestion({
              assessmentId: checked.value.assessment_id,
              questionId
            });
            if (!isCurrent(myGen, uid)) {
              return { ok: false, code: "STALE_SESSION", message: "Session changed while saving flags." };
            }
            if (!flagRes.ok) return flagRes;
            appliedFlags.push(flagRes.flag);
          }
        }
        return {
          ok: true,
          attempt: res.attempt,
          deduplicated: Boolean(res.deduplicated),
          appliedFlags
        };
      },

      async listAttempts(filter) {
        if (authStatus !== "signed-in" || !user || !adapter || !adapter.isAvailable()) {
          return { ok: false, code: "AUTH_REQUIRED", attempts: [] };
        }
        const uid = user.id;
        const myGen = generation;
        const res = await adapter.listAssessmentAttempts(filter, uid);
        if (!isCurrent(myGen, uid)) {
          return { ok: false, code: "STALE_SESSION", attempts: [] };
        }
        return res;
      },

      async getAttempt(attemptId) {
        if (authStatus !== "signed-in" || !user || !adapter || !adapter.isAvailable()) {
          return { ok: false, code: "AUTH_REQUIRED", attempt: null };
        }
        const uid = user.id;
        const myGen = generation;
        const res = await adapter.getAssessmentAttempt(attemptId, uid);
        if (!isCurrent(myGen, uid)) {
          return { ok: false, code: "STALE_SESSION", attempt: null };
        }
        return res;
      },

      async setQuestionFlag({ assessmentId, questionId, flagged, flagVersion, mutationId }) {
        if (authStatus !== "signed-in" || !user || !adapter || !adapter.isAvailable()) {
          return { ok: false, code: "AUTH_REQUIRED", message: "Sign in to save question flags." };
        }
        const aId = typeof assessmentId === "string" ? assessmentId.trim() : "";
        const qId = typeof questionId === "string" ? questionId.trim() : "";
        if (!aId || !qId) {
          return { ok: false, code: "INVALID_FLAG", message: "assessmentId and questionId are required." };
        }
        const uid = user.id;
        const myGen = generation;
        const version =
          Number.isSafeInteger(flagVersion) && flagVersion >= 1
            ? flagVersion
            : nextAssessmentFlagVersion(aId, qId);
        const mId = mutationId && isUuid(mutationId) ? mutationId : createUuid();

        const res = await adapter.setAssessmentQuestionFlag({
          assessmentId: aId,
          questionId: qId,
          flagged: Boolean(flagged),
          flagVersion: version,
          mutationId: mId
        }, uid);
        if (!isCurrent(myGen, uid)) {
          return { ok: false, code: "STALE_SESSION", message: "Session changed before flag save completed." };
        }
        if (res.ok && res.flag) {
          const key = aId + "::" + qId;
          const prev = assessmentFlagVersions.get(key) || 0;
          assessmentFlagVersions.set(key, Math.max(prev, res.flag.flag_version));
        }
        return res;
      },

      flagQuestion({ assessmentId, questionId, flagVersion, mutationId }) {
        return assessments.setQuestionFlag({
          assessmentId,
          questionId,
          flagged: true,
          flagVersion,
          mutationId
        });
      },

      unflagQuestion({ assessmentId, questionId, flagVersion, mutationId }) {
        return assessments.setQuestionFlag({
          assessmentId,
          questionId,
          flagged: false,
          flagVersion,
          mutationId
        });
      },

      async listFlags(filter) {
        if (authStatus !== "signed-in" || !user || !adapter || !adapter.isAvailable()) {
          return { ok: false, code: "AUTH_REQUIRED", flags: [], questionIds: [] };
        }
        const uid = user.id;
        const myGen = generation;
        const res = await adapter.listAssessmentQuestionFlags({
          assessmentId: filter && filter.assessmentId ? filter.assessmentId : undefined,
          includeUnflagged: true
        }, uid);
        if (!isCurrent(myGen, uid)) {
          return { ok: false, code: "STALE_SESSION", flags: [], questionIds: [] };
        }
        if (!res.ok) return { ...res, flags: [], questionIds: [] };
        for (const f of res.flags || []) {
          const key = f.assessment_id + "::" + f.question_id;
          const prev = assessmentFlagVersions.get(key) || 0;
          assessmentFlagVersions.set(key, Math.max(prev, f.flag_version));
        }
        const visibleFlags =
          filter && filter.includeUnflagged
            ? res.flags
            : (res.flags || []).filter((f) => f.flagged);
        return {
          ok: true,
          flags: visibleFlags,
          questionIds: visibleFlags.filter((f) => f.flagged).map((f) => f.question_id)
        };
      }
    };

    return {
      init,
      getState,
      subscribe(fn) {
        listeners.add(fn);
        return () => listeners.delete(fn);
      },
      signIn,
      signOut,
      requestPasswordReset,
      submitInviteRequest,
      completePasswordRecovery,
      stageInviteTokenHash,
      stageInviteError,
      stageInviteFromUrl,
      signOutForInvite,
      cancelInvite,
      completeInviteSetup,
      completeInvitePasswordOnly,
      recordArcadeMutation,
      refresh,
      retryPending,
      importGuestProgress,
      dismissGuestImport,
      setExternalGuestSnapshot,
      assessments,
      destroy() {
        isDestroyed = true;
        generation += 1;
        pendingInviteTokenHash = "";
        pendingInviteError = "";
        inviteSetupPending = false;
        inviteUser = null;
        inviteOperationInFlight = false;
        if (authUnsubscribe) authUnsubscribe();
        listeners.clear();
      }
    };
  }

  return {
    FRAME_PROTOCOL_VERSION,
    GUEST_PROGRESS_KEY,
    LEGACY_PREFIX,
    isUuid,
    createUuid,
    emptyArcadeSnapshot,
    isConfiguredSupabaseConfig,
    isHostedHttpsUrl,
    parseAndScrubInviteUrl,
    isExpiredOrConsumedInviteError,
    normalizeArcadeRow,
    rowsToArcadeSnapshot,
    snapshotToImportRows,
    readGuestArcadeSnapshot,
    validateArcadeMutation,
    validateAssessmentAttempt,
    validateFrameMessage,
    sanitizeStateForIframe,
    createParentArcadeBridge,
    createIframeArcadeBridge,
    createSupabaseStudyAdapter,
    createStudySyncController
  };
});
