/*
 * Nursing Study Hub · Supabase browser configuration
 *
 * Leave url and publishableKey empty for offline/guest-only preview builds.
 * Copy values from assets/supabase-config.example.js when connecting a real
 * Supabase project. NEVER put service_role or database secrets here.
 */
(function (root) {
  "use strict";
  if (root.NSH_SUPABASE_CONFIG) return;
  root.NSH_SUPABASE_CONFIG = {
    url: "",
    publishableKey: "",
    passwordResetRedirectUrl: "",
    inviteRedirectUrl: "",
    sdkUrl: "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js",
    sdkIntegrity: ""
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
