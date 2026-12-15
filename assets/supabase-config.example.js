/*
 * Nursing Study Hub · Supabase browser configuration (EXAMPLE TEMPLATE)
 *
 * Copy this file to assets/supabase-config.js (or edit assets/supabase-config.js)
 * and fill in your Supabase project's public browser credentials before building
 * or hosting.
 *
 * SECURITY:
 *   - Only the Supabase Project URL and the browser publishable key (anon /
 *     sb_publishable_...) belong in browser code.
 *   - NEVER place a service_role key, database password, JWT secret, or admin
 *     credential in this file or any frontend asset.
 */
(function (root) {
  "use strict";
  root.NSH_SUPABASE_CONFIG = {
    // Example: "https://your-project-ref.supabase.co" or "http://127.0.0.1:54321"
    url: "https://YOUR_PROJECT_REF.supabase.co",

    // Browser publishable key (Supabase Dashboard -> Project Settings -> API)
    publishableKey: "YOUR_SUPABASE_PUBLISHABLE_KEY",

    // Optional: explicit HTTPS URL to receive password reset links. Must be
    // listed in Supabase Auth -> URL Configuration -> Redirect URLs.
    // For hosted staging/production, use an HTTPS origin (never loopback).
    // Leave empty to default to the current page origin + pathname.
    passwordResetRedirectUrl: "",

    // Optional: hosted HTTPS staging/production landing URL for student invite
    // links (must match Supabase Auth -> URL Configuration -> Site URL and
    // Redirect URLs; never use http://127.0.0.1 or http://localhost in hosted
    // staging). Invite emails render {{ .SiteURL }}#invite_token_hash=...&type=invite.
    inviteRedirectUrl: "",

    // Optional: UMD bundle URL for @supabase/supabase-js v2 when not already
    // loaded on window.supabase. For offline or self-hosted deployments, point
    // this to a local vendored copy or preload @supabase/supabase-js before
    // assets/study-sync.js.
    sdkUrl: "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js",

    // Optional Subresource Integrity (SRI) hash when loading sdkUrl from a CDN.
    // Example: "sha384-..."
    sdkIntegrity: ""
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
