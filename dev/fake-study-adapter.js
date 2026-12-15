/*
 * Nursing Study Hub · Fake StudyAdapter Backend (Dev & Offline Test Path)
 *
 * Implements the exact same StudyAdapter interface as createSupabaseStudyAdapter
 * in assets/study-sync.js so tests and the dev-only assessment harness exercise
 * the real controller, conflict handling, retries, and account isolation offline.
 *
 * NOTE: Simulated ownership checks verify client/controller behavior only.
 * Real PostgreSQL RLS enforcement must be verified against Supabase using
 * supabase/verify-rls.sql and scripts/verify-supabase-live.cjs.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.NSHFakeStudyAdapter = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const DEFAULT_USERS = [
    {
      id: "11111111-1111-4111-8111-111111111111",
      email: "student-a@example.test",
      password: "study-pass-a"
    },
    {
      id: "22222222-2222-4222-8222-222222222222",
      email: "student-b@example.test",
      password: "study-pass-b"
    }
  ];

  function createMemoryStorage() {
    const map = new Map();
    return {
      getItem(key) {
        return map.has(key) ? map.get(key) : null;
      },
      setItem(key, value) {
        map.set(key, String(value));
      },
      removeItem(key) {
        map.delete(key);
      },
      keys() {
        return Array.from(map.keys());
      },
      _map: map
    };
  }

  function createFakeStudyBackend(options) {
    const opts = options || {};
    const now = typeof opts.now === "function" ? opts.now : () => Date.now();
    const usersByEmail = new Map();
    const usersById = new Map();
    for (const u of opts.users || DEFAULT_USERS) {
      const rec = { id: u.id, email: u.email.toLowerCase(), password: u.password };
      usersByEmail.set(rec.email, rec);
      usersById.set(rec.id, rec);
    }

    const arcadeTables = new Map();
    const attemptTables = new Map();
    const flagTables = new Map();
    const passwordResets = [];
    const inviteRequests = [];

    function userMap(rootMap, uid) {
      if (!rootMap.has(uid)) rootMap.set(uid, new Map());
      return rootMap.get(uid);
    }

    function createClientAdapter(clientOpts) {
      const cOpts = clientOpts || {};
      const sessionStorage = cOpts.storage || createMemoryStorage();
      const sessionKey = cOpts.sessionKey || "nsh-fake-auth-session";
      let available = cOpts.available !== false;
      let offline = false;
      let initialized = false;
      let activeUser = null;
      const authListeners = new Set();
      const failCounts = new Map();
      const pendingDelays = new Map();

      function persistSession(user) {
        if (!user) {
          sessionStorage.removeItem(sessionKey);
        } else {
          sessionStorage.setItem(sessionKey, JSON.stringify({ id: user.id, email: user.email }));
        }
      }

      function emitAuth(event, user) {
        for (const fn of authListeners) {
          fn(event, user ? { id: user.id, email: user.email } : null);
        }
      }

      async function checkFaults(methodName) {
        if (pendingDelays.has(methodName) && pendingDelays.get(methodName).length) {
          const gate = pendingDelays.get(methodName).shift();
          await gate.promise;
        }
        if (offline) {
          return { ok: false, code: "NETWORK_ERROR", message: `Simulated offline error during ${methodName}.` };
        }
        const remaining = failCounts.get(methodName) || 0;
        if (remaining > 0) {
          failCounts.set(methodName, remaining - 1);
          return { ok: false, code: "INJECTED_FAILURE", message: `Simulated failure during ${methodName}.` };
        }
        return null;
      }

      function requireAuth(expectedUid) {
        if (expectedUid && expectedUid !== activeUser?.id) {
          return { ok: false, code: "42501", message: "Account mismatch." };
        }
        if (!activeUser) {
          return { ok: false, code: "42501", message: "Authentication required (anonymous access denied)." };
        }
        return null;
      }

      return {
        kind: "fake",
        isAvailable() {
          return available && initialized;
        },

        setOffline(nextOffline) {
          offline = Boolean(nextOffline);
        },

        failNext(methodName, count) {
          failCounts.set(methodName, (failCounts.get(methodName) || 0) + (count || 1));
        },

        delayNext(methodName) {
          let releaseFn;
          let rejectFn;
          const promise = new Promise((resolve, reject) => {
            releaseFn = resolve;
            rejectFn = reject;
          });
          if (!pendingDelays.has(methodName)) pendingDelays.set(methodName, []);
          pendingDelays.get(methodName).push({ promise });
          return {
            release() {
              releaseFn();
            },
            reject(err) {
              rejectFn(err || new Error("Delayed call aborted"));
            }
          };
        },

        triggerPasswordRecovery(email) {
          const rec = usersByEmail.get(String(email || "").trim().toLowerCase());
          if (!rec) return false;
          activeUser = { id: rec.id, email: rec.email };
          persistSession(activeUser);
          emitAuth("PASSWORD_RECOVERY", activeUser);
          return true;
        },

        async init() {
          if (!available) {
            initialized = false;
            return { ok: false, available: false, code: "UNAVAILABLE", message: "Fake Supabase unavailable." };
          }
          initialized = true;
          const raw = sessionStorage.getItem(sessionKey);
          if (raw) {
            try {
              const parsed = JSON.parse(raw);
              if (parsed && parsed.id && usersById.has(parsed.id)) {
                activeUser = { id: parsed.id, email: usersById.get(parsed.id).email };
              }
            } catch {
              activeUser = null;
            }
          }
          return { ok: true, available: true };
        },

        async getSession() {
          const fault = await checkFaults("getSession");
          if (fault) return { ...fault, user: null };
          return { ok: true, user: activeUser ? { ...activeUser } : null };
        },

        onAuthStateChange(handler) {
          authListeners.add(handler);
          return () => authListeners.delete(handler);
        },

        async signInWithPassword({ email, password }) {
          const fault = await checkFaults("signInWithPassword");
          if (fault) return fault;
          const rec = usersByEmail.get(String(email || "").trim().toLowerCase());
          if (!rec || rec.password !== String(password || "")) {
            return { ok: false, code: "INVALID_CREDENTIALS", message: "Invalid email or password." };
          }
          activeUser = { id: rec.id, email: rec.email };
          persistSession(activeUser);
          emitAuth("SIGNED_IN", activeUser);
          return { ok: true, user: { ...activeUser } };
        },

        async signOut() {
          activeUser = null;
          persistSession(null);
          emitAuth("SIGNED_OUT", null);
          return { ok: true };
        },

        async resetPasswordForEmail(email, optsReset) {
          const fault = await checkFaults("resetPasswordForEmail");
          if (fault) return fault;
          passwordResets.push({
            email: String(email || "").trim().toLowerCase(),
            redirectTo: (optsReset && optsReset.redirectTo) || "",
            requestedAt: new Date(now()).toISOString()
          });
          return { ok: true };
        },

        async submitInviteRequest(payload) {
          const fault = await checkFaults("submitInviteRequest");
          if (fault) return fault;
          const p = payload && typeof payload === "object" ? payload : {};
          const fullName = String(p.fullName || "").trim();
          const email = String(p.email || "").trim().toLowerCase();
          const note = String(p.note || "").trim();
          const website = String(p.website || "").trim();
          if (website) return { ok: true };
          if (!fullName || fullName.length > 120) {
            return { ok: false, code: "22023", message: "Please enter your full name (1 to 120 characters)." };
          }
          if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return { ok: false, code: "22023", message: "Please enter a valid email address." };
          }
          if (note.length > 300) {
            return { ok: false, code: "22023", message: "Please keep your note under 300 characters." };
          }
          const t = now();
          const cooldownMs = 10 * 60 * 1000;
          const existing = inviteRequests.find((r) => r.email === email && r.status === "pending");
          if (existing && t - existing.updatedAtMs < cooldownMs) {
            return { ok: true, deduplicated: true };
          }
          const recentCount = inviteRequests.filter((r) => t - r.updatedAtMs < cooldownMs).length;
          if (recentCount >= 30) {
            return { ok: false, code: "P0001", message: "Too many invite requests right now. Please try again in a few minutes." };
          }
          if (existing) {
            existing.fullName = fullName;
            if (note) existing.note = note;
            existing.updatedAtMs = t;
            existing.updatedAt = new Date(t).toISOString();
          } else {
            inviteRequests.push({
              fullName,
              email,
              note,
              status: "pending",
              createdAt: new Date(t).toISOString(),
              updatedAt: new Date(t).toISOString(),
              updatedAtMs: t
            });
          }
          return { ok: true };
        },

        async updatePassword(newPassword, expectedUid) {
          const fault = await checkFaults("updatePassword");
          if (fault) return fault;
          const denied = requireAuth(expectedUid);
          if (denied) return denied;
          const rec = usersById.get(activeUser.id);
          if (!rec) return { ok: false, code: "USER_NOT_FOUND", message: "User not found." };
          rec.password = String(newPassword);
          emitAuth("USER_UPDATED", activeUser);
          return { ok: true, user: { ...activeUser } };
        },

        async fetchArcadeProgress(expectedUid) {
          const fault = await checkFaults("fetchArcadeProgress");
          if (fault) return fault;
          const denied = requireAuth(expectedUid);
          if (denied) return denied;
          const uid = activeUser.id;
          const rows = Array.from(userMap(arcadeTables, uid).values()).map((r) => ({ ...r }));
          return { ok: true, rows };
        },

        async applyArcadeMutation(mutation, expectedUid) {
          const fault = await checkFaults("applyArcadeMutation");
          if (fault) return fault;
          const denied = requireAuth(expectedUid);
          if (denied) return denied;
          const uid = activeUser.id;
          const table = userMap(arcadeTables, uid);
          const key = mutation.roundKey;
          if (!table.has(key)) {
            table.set(key, {
              round_key: key,
              missed: false,
              practiced: false,
              mastered: false,
              flagged: false,
              study_version: 0,
              flag_version: 0,
              last_study_mutation_id: null,
              last_flag_mutation_id: null,
              updated_at: new Date(now()).toISOString()
            });
          }
          const row = table.get(key);
          let applied = false;
          let deduplicated = false;
          let stale = false;

          if (mutation.kind === "set_flag") {
            if (row.last_flag_mutation_id === mutation.mutationId) {
              deduplicated = true;
            } else if (mutation.clientVersion > row.flag_version) {
              row.flagged = Boolean(mutation.flagged);
              row.flag_version = mutation.clientVersion;
              row.last_flag_mutation_id = mutation.mutationId;
              row.updated_at = new Date(now()).toISOString();
              applied = true;
            } else {
              stale = true;
            }
          } else {
            if (row.last_study_mutation_id === mutation.mutationId) {
              deduplicated = true;
            } else if (mutation.clientVersion > row.study_version) {
              if (mutation.kind === "mark_missed") {
                row.missed = true;
              } else if (mutation.kind === "clear_with_mistakes") {
                row.missed = true;
                row.practiced = true;
                row.mastered = false;
              } else if (mutation.kind === "clear_clean") {
                row.missed = false;
                row.practiced = true;
                row.mastered = true;
              }
              row.study_version = mutation.clientVersion;
              row.last_study_mutation_id = mutation.mutationId;
              row.updated_at = new Date(now()).toISOString();
              applied = true;
            } else {
              stale = true;
            }
          }

          return {
            ok: true,
            row: {
              round_key: row.round_key,
              missed: row.missed,
              practiced: row.practiced,
              mastered: row.mastered,
              flagged: row.flagged,
              study_version: row.study_version,
              flag_version: row.flag_version,
              updated_at: row.updated_at
            },
            applied,
            deduplicated,
            stale
          };
        },

        async importArcadeProgress(rows, expectedUid) {
          const fault = await checkFaults("importArcadeProgress");
          if (fault) return fault;
          const denied = requireAuth(expectedUid);
          if (denied) return denied;
          const uid = activeUser.id;
          const table = userMap(arcadeTables, uid);
          let importedStudyCount = 0;
          let importedFlagCount = 0;
          for (const item of rows || []) {
            const key = typeof item.round_key === "string" ? item.round_key.trim() : "";
            if (!key) continue;
            const hasStudy = Boolean(item.missed || item.practiced || item.mastered);
            const hasFlag = Boolean(item.flagged);
            if (!hasStudy && !hasFlag) continue;
            if (!table.has(key)) {
              table.set(key, {
                round_key: key,
                missed: false,
                practiced: false,
                mastered: false,
                flagged: false,
                study_version: 0,
                flag_version: 0,
                last_study_mutation_id: null,
                last_flag_mutation_id: null,
                updated_at: new Date(now()).toISOString()
              });
            }
            const row = table.get(key);
            if (hasStudy && row.study_version === 0) {
              row.missed = Boolean(item.missed);
              row.practiced = Boolean(item.practiced);
              row.mastered = Boolean(item.mastered);
              row.study_version = 1;
              row.updated_at = new Date(now()).toISOString();
              importedStudyCount += 1;
            }
            if (hasFlag && row.flag_version === 0) {
              row.flagged = true;
              row.flag_version = 1;
              row.updated_at = new Date(now()).toISOString();
              importedFlagCount += 1;
            }
          }
          return { ok: true, importedStudyCount, importedFlagCount };
        },

        async saveAssessmentAttempt(attempt, expectedUid) {
          const fault = await checkFaults("saveAssessmentAttempt");
          if (fault) return fault;
          const denied = requireAuth(expectedUid);
          if (denied) return denied;
          const uid = activeUser.id;
          const table = userMap(attemptTables, uid);
          if (table.has(attempt.attempt_id)) {
            return {
              ok: true,
              attempt: { ...table.get(attempt.attempt_id) },
              deduplicated: true
            };
          }
          const stored = {
            attempt_id: attempt.attempt_id,
            assessment_id: attempt.assessment_id,
            assessment_version: attempt.assessment_version,
            score: Number(attempt.score),
            max_score: Number(attempt.max_score),
            completed_at: new Date(attempt.completed_at).toISOString(),
            metadata: attempt.metadata || {},
            created_at: new Date(now()).toISOString()
          };
          table.set(stored.attempt_id, stored);
          return { ok: true, attempt: { ...stored }, deduplicated: false };
        },

        async listAssessmentAttempts(filter, expectedUid) {
          const fault = await checkFaults("listAssessmentAttempts");
          if (fault) return fault;
          const denied = requireAuth(expectedUid);
          if (denied) return denied;
          const uid = activeUser.id;
          let rows = Array.from(userMap(attemptTables, uid).values()).map((r) => ({ ...r }));
          if (filter && filter.assessmentId) {
            rows = rows.filter((r) => r.assessment_id === filter.assessmentId);
          }
          rows.sort(
            (a, b) =>
              b.completed_at.localeCompare(a.completed_at) ||
              a.attempt_id.localeCompare(b.attempt_id)
          );
          return { ok: true, attempts: rows };
        },

        async getAssessmentAttempt(attemptId, expectedUid) {
          const fault = await checkFaults("getAssessmentAttempt");
          if (fault) return fault;
          const denied = requireAuth(expectedUid);
          if (denied) return denied;
          const uid = activeUser.id;
          const found = userMap(attemptTables, uid).get(String(attemptId)) || null;
          return { ok: true, attempt: found ? { ...found } : null };
        },

        async setAssessmentQuestionFlag(input, expectedUid) {
          const fault = await checkFaults("setAssessmentQuestionFlag");
          if (fault) return fault;
          const denied = requireAuth(expectedUid);
          if (denied) return denied;
          const uid = activeUser.id;
          const table = userMap(flagTables, uid);
          const composite = input.assessmentId + "::" + input.questionId;
          if (!table.has(composite)) {
            table.set(composite, {
              assessment_id: input.assessmentId,
              question_id: input.questionId,
              flagged: false,
              flag_version: 0,
              last_mutation_id: null,
              updated_at: new Date(now()).toISOString()
            });
          }
          const row = table.get(composite);
          let applied = false;
          let deduplicated = false;
          let stale = false;

          if (row.last_mutation_id === input.mutationId) {
            deduplicated = true;
          } else if (input.flagVersion > row.flag_version) {
            row.flagged = Boolean(input.flagged);
            row.flag_version = input.flagVersion;
            row.last_mutation_id = input.mutationId;
            row.updated_at = new Date(now()).toISOString();
            applied = true;
          } else {
            stale = true;
          }

          return {
            ok: true,
            flag: {
              assessment_id: row.assessment_id,
              question_id: row.question_id,
              flagged: row.flagged,
              flag_version: row.flag_version,
              updated_at: row.updated_at
            },
            applied,
            deduplicated,
            stale
          };
        },

        async listAssessmentQuestionFlags(filter, expectedUid) {
          const fault = await checkFaults("listAssessmentQuestionFlags");
          if (fault) return fault;
          const denied = requireAuth(expectedUid);
          if (denied) return denied;
          const uid = activeUser.id;
          let rows = Array.from(userMap(flagTables, uid).values()).map((r) => ({
            assessment_id: r.assessment_id,
            question_id: r.question_id,
            flagged: r.flagged,
            flag_version: r.flag_version,
            updated_at: r.updated_at
          }));
          if (filter && filter.assessmentId) {
            rows = rows.filter((r) => r.assessment_id === filter.assessmentId);
          }
          if (!filter || !filter.includeUnflagged) {
            rows = rows.filter((r) => r.flagged);
          }
          rows.sort(
            (a, b) =>
              a.assessment_id.localeCompare(b.assessment_id) ||
              a.question_id.localeCompare(b.question_id)
          );
          return { ok: true, flags: rows };
        }
      };
    }

    return {
      users: DEFAULT_USERS.map((u) => ({ id: u.id, email: u.email, password: u.password })),
      createClientAdapter,
      createMemoryStorage,
      getPasswordResets() {
        return passwordResets.map((r) => ({ ...r }));
      },
      getInviteRequests() {
        return inviteRequests.map(({ updatedAtMs, ...rest }) => ({ ...rest }));
      },
      inspectUser(uid) {
        return {
          arcade: Array.from(userMap(arcadeTables, uid).values()),
          attempts: Array.from(userMap(attemptTables, uid).values()),
          flags: Array.from(userMap(flagTables, uid).values())
        };
      }
    };
  }

  return {
    DEFAULT_USERS,
    createMemoryStorage,
    createFakeStudyBackend
  };
});
