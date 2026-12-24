/*
 * Nursing Study Hub · Account & Sync UI Wiring
 *
 * Connects assets/study-sync.js to:
 *   1. The Hub dashboard (local HTML and Convika preview)
 *   2. Standalone assets/arcade.html
 *   3. Embedded assets/arcade.html inside the Convika srcdoc iframe
 */
(function (root) {
  "use strict";

  const Sync = root.NSHStudySync;
  if (!Sync || typeof document === "undefined") return;

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[ch]));
  }

  function isEmbeddedArcade() {
    if (!root.__nshArcadeHooks) return false;
    try {
      return Boolean(
        root.parent &&
        root.parent !== root &&
        typeof root.parent.postMessage === "function"
      );
    } catch {
      return false;
    }
  }

  function statusSummary(state) {
    if (state.authStatus === "loading") {
      return { pill: "Checking…", tone: "muted" };
    }
    if (state.authStatus === "invite-confirm") {
      return { pill: "Accept invite", tone: "warn" };
    }
    if (state.activationPending) return { pill: "Verify account", tone: "warn" };
    if (state.authStatus === "invite-password") {
      return { pill: "Set password", tone: "warn" };
    }
    if (state.authStatus === "recovery") {
      return { pill: "Reset password", tone: "warn" };
    }
    if (state.authStatus === "unavailable") {
      return { pill: "Guest mode", tone: "muted" };
    }
    if (state.authStatus === "signed-out") {
      return { pill: "Sign in", tone: "idle" };
    }
    if (state.inviteSessionConflict) {
      return { pill: "Invite pending", tone: "warn" };
    }
    if (state.syncStatus === "error") {
      return { pill: state.pendingCount ? `Sync failed (${state.pendingCount})` : "Sync error", tone: "bad" };
    }
    if (state.syncStatus === "pending") {
      return { pill: `Saving (${state.pendingCount})…`, tone: "warn" };
    }
    if (state.syncStatus === "syncing") {
      return { pill: "Syncing…", tone: "warn" };
    }
    return { pill: "Synced", tone: "good" };
  }

  function renderBannerMarkup(state, isArcade) {
    if (state.authStatus === "invite-confirm") {
      return (
        '<div class="nsh-sync-bar nsh-tone-warn">' +
        '<span>Confirm your invitation and set a password to activate your account.</span>' +
        '<div class="nsh-sync-actions"><button type="button" class="nsh-btn-primary" data-nsh-open-account>Accept invitation</button></div>' +
        "</div>"
      );
    }
    if (state.activationPending) {
      return '<div class="nsh-sync-bar nsh-tone-warn"><span>Password saved. Account verification is pending.</span>' +
        '<button type="button" class="nsh-btn-primary" data-nsh-open-account>Verify account</button></div>';
    }
    if (state.authStatus === "invite-password") {
      return (
        '<div class="nsh-sync-bar nsh-tone-warn">' +
        '<span>Your invitation is verified. Choose a password to finish setting up your account.</span>' +
        '<div class="nsh-sync-actions"><button type="button" class="nsh-btn-primary" data-nsh-open-account>Set password</button></div>' +
        "</div>"
      );
    }
    if (state.authStatus === "recovery") {
      return (
        '<div class="nsh-sync-bar nsh-tone-warn">' +
        '<span>Finish resetting your password to restore account sync.</span>' +
        '<div class="nsh-sync-actions"><button type="button" class="nsh-btn-primary" data-nsh-open-account>Set new password</button></div>' +
        "</div>"
      );
    }
    if (state.authStatus !== "signed-in") {
      return "";
    }
    const parts = [];
    if (state.inviteSessionConflict) {
      parts.push(
        '<div class="nsh-sync-bar nsh-tone-warn">' +
        '<span>An invitation link is waiting, but another account is signed in. Sign out first to activate the invite.</span>' +
        '<div class="nsh-sync-actions"><button type="button" class="nsh-btn-primary" data-nsh-open-account>Review invite</button></div>' +
        "</div>"
      );
    }
    if (state.syncStatus === "error") {
      parts.push(
        '<div class="nsh-sync-bar nsh-tone-bad">' +
        '<span>' + escapeHtml(state.syncMessage || "Could not sync changes. Saved data is preserved.") + "</span>" +
        '<div class="nsh-sync-actions">' +
        (state.pendingCount
          ? '<button type="button" class="nsh-btn-primary" data-nsh-action="retry">Retry save</button>'
          : '<button type="button" class="nsh-btn-ghost" data-nsh-action="refresh">Retry load</button>') +
        "</div></div>"
      );
    } else if (state.syncStatus === "pending" && state.pendingCount > 0) {
      parts.push(
        '<div class="nsh-sync-bar nsh-tone-warn">' +
        '<span>' + escapeHtml(state.syncMessage || `Saving ${state.pendingCount} pending change(s)…`) + "</span>" +
        '<div class="nsh-sync-actions"><button type="button" class="nsh-btn-ghost" data-nsh-action="retry">Retry now</button></div>' +
        "</div>"
      );
    }
    if (state.hasLocalImportCandidate && state.localImportCount > 0) {
      const roundLabel = state.localImportCount === 1 ? "1 browser-local round" : `${state.localImportCount} browser-local rounds`;
      parts.push(
        '<div class="nsh-sync-bar nsh-tone-info">' +
        `<span>Found ${escapeHtml(roundLabel)} on this device. Import into your account without overwriting cloud changes?</span>` +
        '<div class="nsh-sync-actions">' +
        '<button type="button" class="nsh-btn-primary" data-nsh-action="import-local">Import local progress</button>' +
        '<button type="button" class="nsh-btn-ghost" data-nsh-action="dismiss-import">Keep separate</button>' +
        "</div></div>"
      );
    } else if (!isArcade && state.hasUnmigratedLegacy) {
      parts.push(
        '<div class="nsh-sync-bar nsh-tone-info">' +
        '<span>Legacy browser Arcade progress was detected. Open Finals Arcade once to convert it before importing.</span>' +
        "</div>"
      );
    }
    return parts.join("");
  }

  let lastDialogOpener = null;

  function ensureDialog() {
    let dialog = document.getElementById("nsh-account-dialog");
    if (dialog) return dialog;
    dialog = document.createElement("dialog");
    dialog.id = "nsh-account-dialog";
    dialog.className = "nsh-account-dialog";
    dialog.setAttribute("aria-labelledby", "nsh-account-dialog-title");
    dialog.innerHTML =
      '<div class="nsh-dialog-head">' +
      '<h2 id="nsh-account-dialog-title">Student account</h2>' +
      '<button type="button" class="nsh-btn-ghost" data-nsh-close aria-label="Close account dialog">Close</button>' +
      "</div>" +
      '<div class="nsh-dialog-body" id="nsh-account-dialog-body"></div>';
    document.body.appendChild(dialog);
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
      if (event.target.closest("[data-nsh-close]")) dialog.close();
    });
    dialog.addEventListener("close", () => {
      const opener = lastDialogOpener && lastDialogOpener.isConnected !== false ? lastDialogOpener : null;
      lastDialogOpener = null;
      const returnBtn = opener || document.getElementById("account-trigger") || document.getElementById("account-button");
      if (returnBtn && typeof returnBtn.focus === "function") {
        returnBtn.focus({ preventScroll: true });
      }
    });
    return dialog;
  }

  function showDialogSafe(dialog) {
    if (!dialog) return;
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "open");
    }
  }

  function closeDialogSafe(dialog) {
    if (!dialog) return;
    if (typeof dialog.close === "function") {
      if (dialog.open) dialog.close();
    } else {
      dialog.removeAttribute("open");
    }
  }

  // ============================================================================
  // Mode 1: Embedded Arcade inside Convika iframe (parent owns Auth & Sync)
  // ============================================================================
  if (isEmbeddedArcade()) {
    const hooks = root.__nshArcadeHooks;
    const button = document.getElementById("account-button");
    const banner = document.getElementById("sync-banner");
    let currentGeneration = 0;
    let lastAuthStatus = "loading";
    let initialized = false;

    const bridge = Sync.createIframeArcadeBridge({
      win: root,
      parentWin: root.parent,
      onState(msg) {
        const initial = !initialized;
        if (msg.authStatus !== "loading") initialized = true;
        const switched = currentGeneration !== msg.generation;
        currentGeneration = msg.generation;
        const wasSignedIn = lastAuthStatus === "signed-in";
        const nowSignedIn = msg.authStatus === "signed-in";
        lastAuthStatus = msg.authStatus;

        if (nowSignedIn) {
          const mutationHandler = (mutation) => {
            bridge.sendMutation(msg.generation, mutation);
          };
          if (!wasSignedIn || switched || msg.resetScreen) {
            hooks.setAccountMode(msg.progress || Sync.emptyArcadeSnapshot(), mutationHandler, {
              resetScreen: !initial && (msg.resetScreen || switched || !wasSignedIn)
            });
          } else {
            hooks.applyAccountSnapshot(msg.progress || Sync.emptyArcadeSnapshot());
          }
        } else if (!initial && (wasSignedIn || msg.resetScreen)) {
          hooks.setGuestMode({ resetScreen: Boolean(wasSignedIn || msg.resetScreen) });
        }

        if (button) {
          const summary = statusSummary(msg);
          button.dataset.tone = summary.tone;
          button.textContent = nowSignedIn
            ? (msg.userLabel ? `${msg.userLabel.split("@")[0]} · ${summary.pill}` : summary.pill)
            : summary.pill;
          button.title = nowSignedIn ? `${msg.userLabel || "Signed in"} (${summary.pill})` : "Account & sync";
        }

        if (banner) {
          const markup = renderBannerMarkup(msg, true);
          banner.innerHTML = markup;
          banner.hidden = !markup;
        }
      }
    });

    if (button) {
      button.addEventListener("click", () => {
        bridge.sendCommand("open-account");
      });
    }
    if (banner) {
      banner.addEventListener("click", (event) => {
          const openBtn = event.target.closest("[data-nsh-open-account]");
        if (openBtn) {
          bridge.sendCommand("open-account");
          return;
        }
        const actionBtn = event.target.closest("[data-nsh-action]");
        if (!actionBtn) return;
        const action = actionBtn.dataset.nshAction;
        if (action === "import-local") {
          bridge.sendCommand("import-local", hooks.getGuestSnapshot());
        } else {
          bridge.sendCommand(action);
        }
      });
    }

    root.addEventListener("nsh-guest-saved", () => bridge.sendReady(hooks.getGuestSnapshot()));
    bridge.sendReady(hooks.getGuestSnapshot());
    root.NSHAccountUI = { mode: "iframe-bridge", bridge };
    return;
  }

  // ============================================================================
  // Mode 2: Top-level Hub Dashboard or Standalone Arcade
  // ============================================================================
  const isStandaloneArcade = Boolean(root.__nshArcadeHooks);
  const hooks = root.__nshArcadeHooks || null;
  const trigger =
    document.getElementById("account-trigger") ||
    document.getElementById("account-button");

  let banner = document.getElementById("sync-banner") || document.getElementById("hub-sync-notice");
  if (!banner && !isStandaloneArcade) {
    const mainEl = document.querySelector("main");
    if (mainEl) {
      banner = document.createElement("div");
      banner.id = "hub-sync-notice";
      banner.className = "wrap sync-banner";
      banner.hidden = true;
      banner.setAttribute("role", "status");
      banner.setAttribute("aria-live", "polite");
      mainEl.prepend(banner);
    }
  }

  const adapter =
    root.__NSH_TEST_ADAPTER__ ||
    Sync.createSupabaseStudyAdapter({
      config: root.NSH_SUPABASE_CONFIG || null,
      globalObj: root,
      document
    });

  const defaultResetUrl = (() => {
    const cfg = root.NSH_SUPABASE_CONFIG;
    if (cfg && cfg.passwordResetRedirectUrl) return cfg.passwordResetRedirectUrl;
    if (root.location && /^https?:$/i.test(root.location.protocol)) {
      return root.location.origin + root.location.pathname;
    }
    return "";
  })();

  const controller = Sync.createStudySyncController({
    adapter,
    storage: (() => {
      try {
        return root.localStorage;
      } catch {
        return null;
      }
    })(),
    isValidRoundKey: hooks ? hooks.isValidRoundKey : null,
    getGuestSnapshot: hooks ? hooks.getGuestSnapshot : null,
    passwordResetRedirectUrl: defaultResetUrl
  });

  if (hooks) {
    root.addEventListener("nsh-guest-saved", () => controller.setExternalGuestSnapshot(hooks.getGuestSnapshot()));
  }

  const dialog = ensureDialog();
  const dialogBody = dialog.querySelector("#nsh-account-dialog-body");
  let dialogView = "signin"; // "signin" | "forgot" | "invite-code"
  let dialogFeedback = null; // { tone: "good"|"bad"|"info", text: string }
  let dialogBusy = false;
  let lastAuthStatus = "loading";
  let lastUserId = null;
  let lastInviteConflict = false;

  function focusDialogContent(reason) {
    if (!dialog.open || dialogBusy || typeof dialogBody.querySelector !== "function") return;
    if (reason === "feedback-error") {
      const alertEl = dialogBody.querySelector('.nsh-feedback[role="alert"]');
      if (alertEl && typeof alertEl.focus === "function") {
        alertEl.focus({ preventScroll: true });
        return;
      }
    }
    const first = dialogBody.querySelector("input:not([disabled]), button:not([disabled]), [tabindex='-1']");
    if (first && typeof first.focus === "function") {
      first.focus({ preventScroll: true });
    }
  }

  function renderDialog(focusReason) {
    if (typeof dialogBody.setAttribute === "function") {
      dialogBody.setAttribute("aria-busy", String(Boolean(dialogBusy)));
    }
    renderDialogContent();
    if (focusReason) focusDialogContent(focusReason);
  }

  function renderDialogContent() {
    const state = controller.getState();
    const feedbackRole = dialogFeedback?.tone === "bad" ? "alert" : "status";
    const feedbackFocusAttr = dialogFeedback?.tone === "bad" ? ' tabindex="-1"' : "";
    const feedbackHtml = dialogFeedback
      ? `<p class="nsh-feedback nsh-tone-${escapeHtml(dialogFeedback.tone)}" role="${feedbackRole}"${feedbackFocusAttr}>${escapeHtml(dialogFeedback.text)}</p>`
      : "";

    if (state.authStatus === "unavailable") {
      dialogBody.innerHTML =
        feedbackHtml +
        '<p class="nsh-dialog-copy">Cloud sync is not configured in this preview build, or the Supabase client could not be reached offline.</p>' +
        '<p class="nsh-dialog-copy">Guest play and browser-local saves remain active. Flashcards, theme, and Arcade filters stay local to this browser.</p>';
      return;
    }

    if (state.authStatus === "loading") {
      dialogBody.innerHTML = '<p class="nsh-dialog-copy">Checking your student session…</p>';
      return;
    }

    if (state.authStatus === "invite-confirm") {
      dialogBody.innerHTML =
        feedbackHtml +
        '<p class="nsh-dialog-copy">Confirm your Nursing Study Hub invitation and choose a password to activate your account. Your invitation is not redeemed until you submit this form.</p>' +
        '<form id="nsh-invite-confirm-form" class="nsh-form">' +
        '<label>New password<input type="password" name="password" autocomplete="new-password" minlength="8" required></label>' +
        '<label>Confirm password<input type="password" name="confirm" autocomplete="new-password" minlength="8" required></label>' +
        '<div class="nsh-form-actions">' +
        `<button type="submit" class="nsh-btn-primary" ${dialogBusy ? "disabled" : ""}>${dialogBusy ? "Activating…" : "Activate account"}</button>` +
        `<button type="button" class="nsh-btn-ghost" data-nsh-dialog-action="cancel-invite" ${dialogBusy ? "disabled" : ""}>Cancel</button>` +
        "</div></form>";
      return;
    }

    if (state.activationPending) {
      const invite = state.authStatus === "invite-password";
      const formId = invite ? "nsh-invite-password-form" : "nsh-recovery-form";
      const disabled = dialogBusy ? "disabled" : "";
      dialogBody.innerHTML = feedbackHtml +
        '<p class="nsh-dialog-copy">Password saved. Retry account verification to finish signing in.</p>' +
        `<form id="${formId}" class="nsh-form"><div class="nsh-form-actions">` +
        `<button type="submit" class="nsh-btn-primary" ${disabled}>Retry verification</button>` +
        (invite ? `<button type="button" class="nsh-btn-ghost" data-nsh-dialog-action="cancel-invite" ${disabled}>Cancel</button>` : "") +
        "</div></form>";
      return;
    }

    if (state.authStatus === "invite-password") {
      dialogBody.innerHTML =
        feedbackHtml +
        '<p class="nsh-dialog-copy">Your invitation is verified. Choose a password to finish activating your account. If the save was interrupted, cancel and try signing in or use Forgot password.</p>' +
        '<form id="nsh-invite-password-form" class="nsh-form">' +
        '<label>New password<input type="password" name="password" autocomplete="new-password" minlength="8" required></label>' +
        '<label>Confirm password<input type="password" name="confirm" autocomplete="new-password" minlength="8" required></label>' +
        '<div class="nsh-form-actions">' +
        `<button type="submit" class="nsh-btn-primary" ${dialogBusy ? "disabled" : ""}>${dialogBusy ? "Saving…" : "Save password"}</button>` +
        `<button type="button" class="nsh-btn-ghost" data-nsh-dialog-action="cancel-invite" ${dialogBusy ? "disabled" : ""}>Cancel</button>` +
        "</div></form>";
      return;
    }

    if (state.authStatus === "recovery") {
      dialogBody.innerHTML =
        feedbackHtml +
        '<p class="nsh-dialog-copy">Enter a new password for ' + escapeHtml(state.user?.email || "your Nursing Study Hub account") + '.</p>' +
        '<form id="nsh-recovery-form" class="nsh-form">' +
        '<label>New password<input type="password" name="password" autocomplete="new-password" minlength="8" required></label>' +
        '<label>Confirm password<input type="password" name="confirm" autocomplete="new-password" minlength="8" required></label>' +
        '<div class="nsh-form-actions">' +
        `<button type="submit" class="nsh-btn-primary" ${dialogBusy ? "disabled" : ""}>${dialogBusy ? "Updating…" : "Update password"}</button>` +
        "</div></form>";
      return;
    }

    if (state.authStatus === "signed-in" && state.user) {
      const summary = statusSummary(state);
      const conflictBlock = state.inviteSessionConflict
        ? '<div class="nsh-import-card">' +
          '<p><strong>Invitation pending for another account</strong></p>' +
          `<p class="nsh-muted">You are currently signed in as ${escapeHtml(state.user.email || state.user.id)}. Sign out first to activate the invited account without mixing sessions, or cancel the invitation.</p>` +
          '<div class="nsh-form-actions">' +
          `<button type="button" class="nsh-btn-primary" data-nsh-dialog-action="sign-out-for-invite" ${dialogBusy ? "disabled" : ""}>Sign out &amp; accept invite</button>` +
          `<button type="button" class="nsh-btn-ghost" data-nsh-dialog-action="cancel-invite" ${dialogBusy ? "disabled" : ""}>Cancel invite</button>` +
          "</div></div>"
        : "";
      const importBlock =
        state.localImportCount > 0
          ? '<div class="nsh-import-card">' +
            `<p><strong>Browser-local Arcade progress</strong> (${state.localImportCount} ${state.localImportCount === 1 ? "round" : "rounds"} found on this browser)</p>` +
            '<p class="nsh-muted">Importing merges local progress into your account without overwriting newer cloud flags or cleared rounds. Safe to repeat.</p>' +
            '<div class="nsh-form-actions">' +
            `<button type="button" class="nsh-btn-primary" data-nsh-dialog-action="import-local" ${dialogBusy ? "disabled" : ""}>${state.hasLocalImportCandidate ? "Import local progress" : "Re-run safe import"}</button>` +
            (state.hasLocalImportCandidate
              ? '<button type="button" class="nsh-btn-ghost" data-nsh-dialog-action="dismiss-import">Keep separate</button>'
              : "") +
            "</div></div>"
          : "";

      dialogBody.innerHTML =
        feedbackHtml +
        conflictBlock +
        '<div class="nsh-account-summary">' +
        `<p><strong>Signed in as</strong> ${escapeHtml(state.user.email || state.user.id)}</p>` +
        `<p class="nsh-muted">Sync status: <span class="nsh-status-tag nsh-tone-${escapeHtml(summary.tone)}">${escapeHtml(summary.pill)}</span>` +
        (state.syncMessage ? ` · ${escapeHtml(state.syncMessage)}` : "") +
        "</p>" +
        '<p class="nsh-muted">Arcade progress and flags sync across devices. Flashcards, theme, and Arcade filters remain browser-local.</p>' +
        "</div>" +
        importBlock +
        '<div class="nsh-form-actions">' +
        `<button type="button" class="nsh-btn-ghost" data-nsh-dialog-action="refresh" ${dialogBusy ? "disabled" : ""}>Refresh now</button>` +
        (state.pendingCount
          ? `<button type="button" class="nsh-btn-primary" data-nsh-dialog-action="retry" ${dialogBusy ? "disabled" : ""}>Retry pending (${state.pendingCount})</button>`
          : "") +
        `<button type="button" class="nsh-btn-ghost" data-nsh-dialog-action="sign-out" ${dialogBusy ? "disabled" : ""}>Sign out</button>` +
        "</div>";
      return;
    }

    if (dialogView === "forgot") {
      dialogBody.innerHTML =
        feedbackHtml +
        '<p class="nsh-dialog-copy">Enter your account email to receive a password reset link.</p>' +
        '<form id="nsh-forgot-form" class="nsh-form">' +
        '<label>Email<input type="email" name="email" autocomplete="email" required></label>' +
        '<div class="nsh-form-actions">' +
        `<button type="submit" class="nsh-btn-primary" ${dialogBusy ? "disabled" : ""}>${dialogBusy ? "Sending…" : "Send reset link"}</button>` +
        '<button type="button" class="nsh-btn-ghost" data-nsh-view="signin">Back to sign in</button>' +
        "</div></form>";
      return;
    }

    if (dialogView === "invite-code") {
      dialogBody.innerHTML =
        feedbackHtml +
        '<p class="nsh-dialog-copy">Enter your invited email address, the 6-digit code from your invitation email, and choose a password.</p>' +
        '<form id="nsh-invite-code-form" class="nsh-form">' +
        '<label>Email<input type="email" name="email" autocomplete="email" required></label>' +
        '<label>6-digit invite code<input type="text" name="token" inputmode="numeric" autocomplete="one-time-code" required></label>' +
        '<label>New password<input type="password" name="password" autocomplete="new-password" minlength="8" required></label>' +
        '<label>Confirm password<input type="password" name="confirm" autocomplete="new-password" minlength="8" required></label>' +
        '<div class="nsh-form-actions">' +
        `<button type="submit" class="nsh-btn-primary" ${dialogBusy ? "disabled" : ""}>${dialogBusy ? "Activating…" : "Activate account"}</button>` +
        '<button type="button" class="nsh-btn-ghost" data-nsh-view="signin">Back to sign in</button>' +
        "</div></form>";
      return;
    }

    if (dialogView === "request-invite") {
      dialogBody.innerHTML =
        feedbackHtml +
        '<p class="nsh-dialog-copy">Request a Nursing Study Hub account invite. Your request goes to the instructor for review—once approved, you will receive an invitation email to set your password.</p>' +
        '<form id="nsh-request-invite-form" class="nsh-form">' +
        '<label>Full name<input type="text" name="fullName" autocomplete="name" maxlength="120" required></label>' +
        '<label>Email<input type="email" name="email" autocomplete="email" maxlength="254" required></label>' +
        '<label>Course / cohort or note (optional)<input type="text" name="note" maxlength="300" placeholder="e.g., N1 Fall 2026 or N2 Spring 2027"></label>' +
        '<div class="nsh-hp" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>' +
        '<div class="nsh-form-actions">' +
        `<button type="submit" class="nsh-btn-primary" ${dialogBusy ? "disabled" : ""}>${dialogBusy ? "Sending…" : "Send invite request"}</button>` +
        '<button type="button" class="nsh-btn-ghost" data-nsh-view="signin">Back to sign in</button>' +
        "</div></form>";
      return;
    }

    dialogBody.innerHTML =
      feedbackHtml +
      '<p class="nsh-dialog-copy">Sign in with your Nursing Study Hub account to sync Arcade progress and flagged questions across devices. Guest play stays available without signing in. If invitation setup was interrupted, try your new password or use Forgot password.</p>' +
      (state.syncStatus === "error" ? '<p>' + escapeHtml(state.syncMessage) + '</p><button type="button" data-nsh-dialog-action="sign-out">Clear local session</button>' : "") +
      '<form id="nsh-signin-form" class="nsh-form">' +
      '<label>Email<input type="email" name="email" autocomplete="username" required></label>' +
      '<label>Password<input type="password" name="password" autocomplete="current-password" required></label>' +
      '<div class="nsh-form-actions">' +
      `<button type="submit" class="nsh-btn-primary" ${dialogBusy ? "disabled" : ""}>${dialogBusy ? "Signing in…" : "Sign in"}</button>` +
      '<button type="button" class="nsh-btn-ghost" data-nsh-view="forgot">Forgot password?</button>' +
      '<button type="button" class="nsh-btn-ghost" data-nsh-view="invite-code">Have an invite code?</button>' +
      '<button type="button" class="nsh-btn-ghost" data-nsh-view="request-invite">Request an invite</button>' +
      "</div></form>";
  }

  function openDialog(openOpts) {
    const isPlainOpts = Boolean(openOpts && typeof openOpts === "object" && !("preventDefault" in openOpts));
    const optsOpen = isPlainOpts ? openOpts : {};
    if (!dialog.open) {
      const active = document.activeElement;
      const activeValid = active && active !== document.body && active !== dialog &&
        !(typeof dialog.contains === "function" && dialog.contains(active));
      lastDialogOpener = optsOpen.opener || (openOpts && openOpts.currentTarget) || (activeValid ? active : null);
    }
    if (!optsOpen.preserveFeedback) {
      dialogFeedback = null;
    }
    const status = controller.getState().authStatus;
    if (optsOpen.view) {
      dialogView = optsOpen.view;
    } else if (status !== "recovery" && status !== "invite-confirm" && status !== "invite-password") {
      dialogView = "signin";
    }
    renderDialog();
    showDialogSafe(dialog);
    focusDialogContent(dialogFeedback?.tone === "bad" ? "feedback-error" : "view");
  }

  dialogBody.addEventListener("click", async (event) => {
    const viewBtn = event.target.closest("[data-nsh-view]");
    if (viewBtn) {
      dialogFeedback = null;
      dialogView = viewBtn.dataset.nshView;
      renderDialog("view");
      return;
    }
    const actionBtn = event.target.closest("[data-nsh-dialog-action]");
    if (!actionBtn || dialogBusy) return;
    const action = actionBtn.dataset.nshDialogAction;
    dialogFeedback = null;

    if (action === "dismiss-import") {
      controller.dismissGuestImport();
      dialogFeedback = { tone: "info", text: "Browser-local progress was left separate on this device." };
      renderDialog();
      return;
    }

    dialogBusy = true;
    renderDialog();
    try {
      if (action === "cancel-invite") {
        const res = await controller.cancelInvite();
        dialogFeedback = res.ok ? { tone: "info", text: "Invitation cancelled." }
          : { tone: "bad", text: res.message || "Could not cancel setup." };
        dialogView = "signin";
      } else if (action === "refresh") {
        const res = await controller.refresh();
        dialogFeedback = res.ok
          ? { tone: "good", text: "Synced latest progress from your account." }
          : { tone: "bad", text: res.message || "Could not refresh right now." };
      } else if (action === "retry") {
        const res = await controller.retryPending();
        dialogFeedback = res.ok
          ? { tone: "good", text: "Pending changes saved." }
          : { tone: "bad", text: res.message || "Still unable to save pending changes." };
      } else if (action === "import-local") {
        const res = await controller.importGuestProgress();
        dialogFeedback = res.ok
          ? {
              tone: "good",
              text: `Import complete (${res.importedStudyCount || 0} study records, ${res.importedFlagCount || 0} flags added; existing cloud progress preserved).`
            }
          : { tone: "bad", text: res.message || "Import failed. Safe to retry." };
      } else if (action === "sign-out-for-invite") {
        const res = await controller.signOutForInvite();
        dialogFeedback = res.ok
          ? { tone: "info", text: "Signed out. Confirm your invitation and choose a password below." }
          : { tone: "bad", text: res.message || "Could not sign out to accept invitation." };
      } else if (action === "sign-out") {
        const res = await controller.signOut();
        dialogFeedback = res.ok ? { tone: "info", text: "Signed out. Guest mode is active." }
          : { tone: "bad", text: res.message || "Could not sign out." };
        dialogView = "signin";
      }
    } finally {
      dialogBusy = false;
      renderDialog(dialogFeedback?.tone === "bad" ? "feedback-error" : "view");
    }
  });

  dialogBody.addEventListener("submit", async (event) => {
    const form = event.target;
    if (!form || dialogBusy) return;
    event.preventDefault();

    const formId = form.id;
    const emailVal = form.elements && form.elements.email ? String(form.elements.email.value || "").trim() : "";
    const fullNameVal = form.elements && form.elements.fullName ? String(form.elements.fullName.value || "").trim() : "";
    const noteVal = form.elements && form.elements.note ? String(form.elements.note.value || "").trim() : "";
    const websiteVal = form.elements && form.elements.website ? String(form.elements.website.value || "").trim() : "";
    const tokenVal = form.elements && form.elements.token ? String(form.elements.token.value || "").trim() : "";
    const passwordVal = form.elements && form.elements.password ? String(form.elements.password.value || "") : "";
    const confirmVal = form.elements && form.elements.confirm ? String(form.elements.confirm.value || "") : "";

    dialogFeedback = null;
    dialogBusy = true;
    renderDialog();

    try {
      if (formId === "nsh-signin-form") {
        const res = await controller.signIn(emailVal, passwordVal);
        if (!res.ok) {
          dialogFeedback = { tone: "bad", text: res.message || "Check your email and password." };
        } else {
          dialogFeedback = { tone: "good", text: "Signed in." };
          closeDialogSafe(dialog);
        }
      } else if (formId === "nsh-forgot-form") {
        const res = await controller.requestPasswordReset(emailVal, defaultResetUrl);
        dialogFeedback = res.ok
          ? {
              tone: "good",
              text: "If an account exists for that email, a password reset link has been sent."
            }
          : { tone: "bad", text: res.message || "Could not send password reset email." };
      } else if (formId === "nsh-request-invite-form") {
        const res = await controller.submitInviteRequest({
          fullName: fullNameVal,
          email: emailVal,
          note: noteVal,
          website: websiteVal
        });
        if (!res.ok) {
          dialogFeedback = { tone: "bad", text: res.message || "Could not send invite request." };
        } else {
          dialogFeedback = {
            tone: "good",
            text: "Invite request received! Once approved, you will receive an invitation email to activate your account."
          };
          dialogView = "signin";
        }
      } else if (formId === "nsh-recovery-form") {
        if (passwordVal !== confirmVal) {
          dialogFeedback = { tone: "bad", text: "Passwords do not match." };
        } else {
          const res = await controller.completePasswordRecovery(passwordVal);
          if (!res.ok) {
            dialogFeedback = { tone: "bad", text: res.message || "Could not update password." };
          } else {
            dialogFeedback = { tone: "good", text: "Password updated and signed in." };
            closeDialogSafe(dialog);
          }
        }
      } else if (formId === "nsh-invite-confirm-form") {
        if (passwordVal !== confirmVal) {
          dialogFeedback = { tone: "bad", text: "Passwords do not match." };
        } else {
          const res = await controller.completeInviteSetup({ password: passwordVal });
          if (!res.ok) {
            dialogFeedback = {
              tone: "bad",
              text: res.message || "Could not verify invitation. Request a new invite or use your 6-digit code."
            };
          } else {
            dialogFeedback = { tone: "good", text: "Account activated and signed in." };
            closeDialogSafe(dialog);
          }
        }
      } else if (formId === "nsh-invite-password-form") {
        if (passwordVal !== confirmVal) {
          dialogFeedback = { tone: "bad", text: "Passwords do not match." };
        } else {
          const res = await controller.completeInvitePasswordOnly(passwordVal);
          if (!res.ok) {
            dialogFeedback = { tone: "bad", text: res.message || "Could not save password." };
          } else {
            dialogFeedback = { tone: "good", text: "Password saved and signed in." };
            closeDialogSafe(dialog);
          }
        }
      } else if (formId === "nsh-invite-code-form") {
        if (passwordVal !== confirmVal) {
          dialogFeedback = { tone: "bad", text: "Passwords do not match." };
        } else {
          const res = await controller.completeInviteSetup({
            email: emailVal,
            token: tokenVal,
            password: passwordVal
          });
          if (!res.ok) {
            dialogFeedback = { tone: "bad", text: res.message || "Invalid or expired invite code." };
          } else {
            dialogFeedback = { tone: "good", text: "Account activated and signed in." };
            closeDialogSafe(dialog);
          }
        }
      }
    } finally {
      dialogBusy = false;
      renderDialog(dialogFeedback?.tone === "bad" ? "feedback-error" : "view");
    }
  });

  if (trigger) {
    trigger.addEventListener("click", openDialog);
  }

  if (banner) {
    banner.addEventListener("click", async (event) => {
      const openBtn = event.target.closest("[data-nsh-open-account]");
      if (openBtn) {
        openDialog({ opener: openBtn });
        return;
      }
      const btn = event.target.closest("[data-nsh-action]");
      if (!btn) return;
      const action = btn.dataset.nshAction;
      if (action === "retry") await controller.retryPending();
      else if (action === "refresh") await controller.refresh();
      else if (action === "import-local") await controller.importGuestProgress();
      else if (action === "dismiss-import") controller.dismissGuestImport();
    });
  }

  function applyStateToUI(state, meta) {
    const uid = state.user ? state.user.id : null;
    const prevAuthStatus = lastAuthStatus;
    const prevInviteConflict = lastInviteConflict;
    const wasSignedIn = lastAuthStatus === "signed-in";
    const nowSignedIn = state.authStatus === "signed-in";
    const accountSwitched = Boolean(uid && lastUserId && uid !== lastUserId);
    const reason = meta && meta.reason;

    lastAuthStatus = state.authStatus;
    lastUserId = uid;
    lastInviteConflict = Boolean(state.inviteSessionConflict);

    if (hooks) {
      if (nowSignedIn) {
        const shouldReset = Boolean(
          !wasSignedIn || accountSwitched || reason === "sign-in" || reason === "account-switch"
        );
        if (shouldReset) {
          hooks.setAccountMode(
            state.arcadeSnapshot || Sync.emptyArcadeSnapshot(),
            (mutation) => controller.recordArcadeMutation(mutation),
            { resetScreen: Boolean(accountSwitched || reason === "sign-in") }
          );
        } else {
          hooks.applyAccountSnapshot(state.arcadeSnapshot || Sync.emptyArcadeSnapshot());
        }
      } else if (wasSignedIn) {
        hooks.setGuestMode({ resetScreen: true });
      }
    }

    if (trigger) {
      const summary = statusSummary(state);
      trigger.dataset.tone = summary.tone;
      if (nowSignedIn && state.user) {
        const shortName = state.user.email ? state.user.email.split("@")[0] : "Account";
        trigger.textContent = `${shortName} · ${summary.pill}`;
        trigger.title = `${state.user.email || "Signed in"} (${summary.pill})`;
      } else {
        trigger.textContent = summary.pill;
        trigger.title = state.syncMessage || "Student account";
      }
    }

    if (banner) {
      const markup = renderBannerMarkup(state, isStandaloneArcade);
      banner.innerHTML = markup;
      banner.hidden = !markup;
    }

    if (state.authStatus === "recovery" && prevAuthStatus !== "recovery") {
      openDialog({ preserveFeedback: Boolean(dialogFeedback) });
    } else if (state.authStatus === "invite-confirm" && prevAuthStatus !== "invite-confirm") {
      openDialog({ preserveFeedback: Boolean(dialogFeedback) });
    } else if (state.authStatus === "invite-password" && prevAuthStatus !== "invite-password") {
      openDialog({ preserveFeedback: Boolean(dialogFeedback) });
    } else if (state.inviteSessionConflict && (!prevInviteConflict || reason === "invite-conflict")) {
      openDialog();
    } else if (reason === "invite-error" && state.inviteError) {
      dialogFeedback = { tone: "bad", text: state.inviteError };
      openDialog({ preserveFeedback: true });
    } else if (dialog.open) {
      renderDialog();
    }
  }

  controller.subscribe(applyStateToUI);

  let parentBridge = null;
  function attachArcadeFrame(frame) {
    if (parentBridge) parentBridge.destroy();
    parentBridge = Sync.createParentArcadeBridge({
      win: root,
      frame,
      controller,
      onOpenAccount: () => openDialog({ opener: frame })
    });
    return parentBridge;
  }

  function consumeNonInviteAuthErrorUrl(loc, hist) {
    if (!loc) return "";
    const decodePart = (s) => {
      try {
        return decodeURIComponent(String(s || "").replace(/\+/g, " "));
      } catch {
        return String(s || "");
      }
    };
    const scrubContainer = (raw, prefix) => {
      if (typeof raw !== "string" || !raw.startsWith(prefix) || !raw.includes("=")) {
        return { matched: false, cleaned: raw || "", message: "" };
      }
      const pairs = raw.slice(1).split("&").filter(Boolean).map((entry) => {
        const eq = entry.indexOf("=");
        return eq === -1
          ? { raw: entry, key: decodePart(entry), val: "" }
          : { raw: entry, key: decodePart(entry.slice(0, eq)), val: decodePart(entry.slice(eq + 1)) };
      });
      const getParam = (name) => {
        const hit = pairs.find((p) => p.key === name);
        return hit ? hit.val : "";
      };
      const hasParam = (name) => pairs.some((p) => p.key === name);
      const type = String(getParam("type") || "").trim().toLowerCase();
      if (type === "invite" || hasParam("invite_token_hash")) {
        return { matched: false, cleaned: raw, message: "" };
      }
      const errCode = String(getParam("error_code") || "").trim().toLowerCase();
      const errName = String(getParam("error") || "").trim().toLowerCase();
      const isAuthErr = Boolean(
        errCode === "otp_expired" ||
        errCode === "otp_disabled" ||
        errCode === "flow_state_expired" ||
        errCode === "flow_state_not_found" ||
        errCode === "bad_code_verifier" ||
        (type === "recovery" && (errName || errCode)) ||
        (errName === "access_denied" && hasParam("error_description"))
      );
      if (!isAuthErr) return { matched: false, cleaned: raw, message: "" };
      const drop = new Set(["error", "error_code", "error_description", "type", "token_hash", "code"]);
      const rest = pairs.filter((p) => !drop.has(p.key)).map((p) => p.raw).join("&");
      return {
        matched: true,
        cleaned: rest ? (prefix + rest) : "",
        message: "That password reset link has expired or was already used. Enter your email below to request a new reset link."
      };
    };

    const sRes = scrubContainer(loc.search || "", "?");
    const hRes = scrubContainer(loc.hash || "", "#");
    if (!sRes.matched && !hRes.matched) return "";
    if (hist && typeof hist.replaceState === "function") {
      const nextUrl = (loc.pathname || "/") + sRes.cleaned + hRes.cleaned;
      try {
        hist.replaceState(hist.state ?? null, "", nextUrl);
      } catch {}
    }
    return hRes.message || sRes.message;
  }

  root.NSHAccountUI = {
    mode: isStandaloneArcade ? "standalone-arcade" : "hub-parent",
    controller,
    openDialog,
    attachArcadeFrame
  };
  root.NSHStudy = {
    sync: controller,
    assessments: controller.assessments
  };

  // Parse & scrub any invite token from window.location BEFORE controller.init()
  // loads external SDK scripts or issues network calls, preventing history/Referer leaks
  // and never redeeming the OTP token automatically.
  if (typeof controller.stageInviteFromUrl === "function") {
    controller.stageInviteFromUrl(root.location, root.history);
  }
  const recoveryUrlError = consumeNonInviteAuthErrorUrl(root.location, root.history);
  if (recoveryUrlError) {
    dialogFeedback = { tone: "bad", text: recoveryUrlError };
    openDialog({ view: "forgot", preserveFeedback: true });
  }
  controller.init().then(() => {
    if (recoveryUrlError && dialog.open) {
      focusDialogContent("feedback-error");
    }
  });
})(typeof globalThis !== "undefined" ? globalThis : window);
