/* Nursing Study Hub — Expandable Content Review History Store & Renderer
 *
 * Truthfulness & Governance:
 * - Production review entries start empty ({}) until actual documented Claude Sonnet
 *   or human faculty/editor reviews are recorded for specific stable content IDs.
 * - "Reviewed by Claude Sonnet · [date]" is displayed ONLY when an actual Claude Sonnet
 *   review entry with a date is documented for that exact item.
 * - Supports multiple independent dated reviewer entries per item (repeatable array).
 * - Synthetic entries are for automated tests only via setTestEntries() / __NSH_TEST_REVIEWS__.
 * - Study guides (#study-guide and Arcade guidePages) are intentionally excluded.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.NSHContentReviews = api;
    if (typeof document !== "undefined") {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", function () {
          api.hydrate(document);
        });
      } else {
        api.hydrate(document);
      }
    }
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  const SCHEMA_VERSION = "1.0.0";

  // Documented editorial reviews keyed by canonical stable content ID.
  // Intentionally empty until actual Claude Sonnet or human reviews are completed.
  // Example documented entry shape (for future real reviews only):
  //   "lesson:ron-bio/clinical-judgment": [
  //     { reviewer: "Claude Sonnet", date: "2026-12-24", role: "Editorial review", evidence: "docs/content-review/batch-01-clinical-judgment.md" }
  //   ]
  const DOCUMENTED_REVIEWS = Object.freeze({});

  let testOverrideEntries = null;

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[ch];
    });
  }

  // Pure-JS synchronous SHA-256 (UTF-8) for deterministic flashcard stable IDs across
  // Node, file://, HTTPS, and single-file Convika builds with zero external dependencies.
  const SHA256_K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];

  function utf8Bytes(str) {
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        const next = str.charCodeAt(i + 1);
        if (next >= 0xdc00 && next <= 0xdfff) {
          c = ((c - 0xd800) << 10) + (next - 0xdc00) + 0x10000;
          i++;
        }
      }
      if (c < 0x80) {
        out.push(c);
      } else if (c < 0x800) {
        out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      } else if (c < 0x10000) {
        out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      } else {
        out.push(
          0xf0 | (c >> 18),
          0x80 | ((c >> 12) & 0x3f),
          0x80 | ((c >> 6) & 0x3f),
          0x80 | (c & 0x3f)
        );
      }
    }
    return out;
  }

  function sha256Hex(text) {
    const bytes = utf8Bytes(String(text));
    const bitLen = bytes.length * 8;
    bytes.push(0x80);
    while ((bytes.length % 64) !== 56) bytes.push(0);
    const hi = Math.floor(bitLen / 0x100000000);
    const lo = bitLen >>> 0;
    bytes.push(
      (hi >>> 24) & 0xff, (hi >>> 16) & 0xff, (hi >>> 8) & 0xff, hi & 0xff,
      (lo >>> 24) & 0xff, (lo >>> 16) & 0xff, (lo >>> 8) & 0xff, lo & 0xff
    );

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Array(64);

    for (let offset = 0; offset < bytes.length; offset += 64) {
      for (let i = 0; i < 16; i++) {
        const j = offset + i * 4;
        w[i] = ((bytes[j] << 24) | (bytes[j + 1] << 16) | (bytes[j + 2] << 8) | bytes[j + 3]) >>> 0;
      }
      for (let i = 16; i < 64; i++) {
        const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
        const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }

      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ (~e & g);
        const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }

      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }

    return [h0, h1, h2, h3, h4, h5, h6, h7]
      .map(function (n) { return n.toString(16).padStart(8, "0"); })
      .join("");
  }

  function flashcardId(card) {
    if (!card) return "";
    const key = typeof card.key === "string" && card.key.length
      ? card.key
      : [card.deck || "", card.question || "", card.answer || ""].join("|");
    return "flashcard:fc-" + sha256Hex(key).slice(0, 12);
  }

  function normalizeEntry(raw) {
    if (!raw || typeof raw !== "object") return null;
    const reviewer = String(raw.reviewer || "").trim();
    const date = String(raw.date || "").trim();
    if (!reviewer || !date) return null;
    const role = raw.role ? String(raw.role).trim() : "";
    const note = raw.note ? String(raw.note).trim() : "";
    const evidence = raw.evidence ? String(raw.evidence).trim() : "";
    if (/^Claude Sonnet\b/i.test(reviewer) && !evidence) return null;
    return { reviewer: reviewer, date: date, role: role, note: note, evidence: evidence };
  }

  function getActiveStore() {
    if (testOverrideEntries && typeof testOverrideEntries === "object") {
      return testOverrideEntries;
    }
    if (root && root.__NSH_TEST_REVIEWS__ && typeof root.__NSH_TEST_REVIEWS__ === "object") {
      return root.__NSH_TEST_REVIEWS__;
    }
    return DOCUMENTED_REVIEWS;
  }

  function getEntries(contentId) {
    if (!contentId) return [];
    const store = getActiveStore();
    const rawList = store[contentId];
    if (!Array.isArray(rawList) || rawList.length === 0) return [];
    return rawList
      .map(normalizeEntry)
      .filter(Boolean)
      .sort(function (a, b) {
        if (a.date === b.date) return 0;
        return a.date < b.date ? 1 : -1;
      });
  }

  function formatEntryLine(entry) {
    return "Reviewed by " + entry.reviewer + " \u00b7 " + entry.date;
  }

  function renderBodyHtml(contentId, metadataOnly) {
    const entries = getEntries(contentId);
    if (!entries.length) {
      return '<p class="nsh-review-empty">No editorial reviews recorded yet.</p>';
    }
    const items = entries
      .map(function (entry) {
        const line = esc(formatEntryLine(entry));
        const role = !metadataOnly && entry.role ? ' <span class="nsh-review-role">(' + esc(entry.role) + ")</span>" : "";
        const note = !metadataOnly && entry.note ? '<p class="nsh-review-note">' + esc(entry.note) + "</p>" : "";
        return '<li class="nsh-review-item"><span class="nsh-review-line">' + line + "</span>" + role + note + "</li>";
      })
      .join("");
    return '<ul class="nsh-review-history-list">' + items + "</ul>";
  }

  function renderHtml(contentId, options) {
    if (!contentId) return "";
    const opts = options || {};
    const extraClass = opts.className ? " " + esc(opts.className) : "";
    const metadataOnly = opts.metadataOnly ? ' data-review-metadata-only' : '';
    return (
      '<details class="nsh-review-history' + extraClass + '" data-review-content-id="' + esc(contentId) + '"' + metadataOnly + '>' +
      '<summary class="nsh-review-history-summary">Review history</summary>' +
      '<div class="nsh-review-history-body">' + renderBodyHtml(contentId, opts.metadataOnly) + "</div>" +
      "</details>"
    );
  }

  function hydrateElement(el) {
    if (!el || typeof el.getAttribute !== "function") return;
    const contentId = el.getAttribute("data-review-content-id");
    if (!contentId) return;
    let body = el.querySelector(".nsh-review-history-body");
    if (!body && typeof document !== "undefined") {
      body = document.createElement("div");
      body.className = "nsh-review-history-body";
      el.appendChild(body);
    }
    if (body) {
      body.innerHTML = renderBodyHtml(contentId, el.hasAttribute("data-review-metadata-only"));
    }
  }

  function hydrate(scope) {
    const target = scope || (typeof document !== "undefined" ? document : null);
    if (!target || typeof target.querySelectorAll !== "function") return;
    for (const slot of target.querySelectorAll("template[data-review-slot]")) {
      slot.insertAdjacentHTML("beforebegin", renderHtml(slot.dataset.reviewSlot));
      slot.remove();
    }
    const nodes = target.querySelectorAll("details.nsh-review-history[data-review-content-id]");
    for (let i = 0; i < nodes.length; i++) {
      hydrateElement(nodes[i]);
    }
  }

  // Test-only helper: inject synthetic entries during automated verification.
  function setTestEntries(map) {
    testOverrideEntries = map && typeof map === "object" ? map : null;
    if (typeof document !== "undefined") {
      hydrate(document);
    }
  }

  return {
    SCHEMA_VERSION: SCHEMA_VERSION,
    DOCUMENTED_REVIEWS: DOCUMENTED_REVIEWS,
    sha256Hex: sha256Hex,
    flashcardId: flashcardId,
    getEntries: getEntries,
    formatEntryLine: formatEntryLine,
    renderBodyHtml: renderBodyHtml,
    renderHtml: renderHtml,
    hydrate: hydrate,
    hydrateElement: hydrateElement,
    setTestEntries: setTestEntries,
  };
});
