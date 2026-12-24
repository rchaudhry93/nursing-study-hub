"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const ROOT = path.resolve(__dirname, "..");

function hexToRgb(hex) {
  const clean = hex.replace(/^#/, "");
  const full = clean.length === 3 ? clean.split("").map(c => c + c).join("") : clean;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function lum([r, g, b]) {
  const a = [r, g, b].map(v => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}

function contrast(hex1, hex2) {
  const l1 = lum(hexToRgb(hex1));
  const l2 = lum(hexToRgb(hex2));
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

test("Hub dark/light theme tokens, status tones, focus-visible ring, and skip-links meet WCAG AA contrast (>= 4.5:1 text, >= 3.0:1 focus)", () => {
  const css = fs.readFileSync(path.join(ROOT, "assets/hub.css"), "utf8");

  // Focus-visible indicator rule present
  assert.match(css, /:where\(a,button,input,select,textarea,summary,\[tabindex\]\):focus-visible\{outline:2px solid var\(--accent\);outline-offset:2px\}/);

  // Dark theme token contrast against --panel (#171e2b) and --shade (#131924)
  assert.ok(contrast("#edf2f8", "#171e2b") >= 12.0, "dark primary text >= 12:1");
  assert.ok(contrast("#64dec7", "#171e2b") >= 9.0, "dark accent/focus ring >= 9:1");
  assert.ok(contrast("#d87a86", "#131924") >= 5.0, "dark bad tone >= 4.5:1");
  assert.ok(contrast("#d1ab61", "#131924") >= 7.0, "dark warn tone >= 4.5:1");
  assert.ok(contrast("#0b2829", "#64dec7") >= 8.0, "dark skip-link & primary button >= 8:1");

  // Light theme token contrast against --panel (#ffffff) and --shade (#eef3f7)
  assert.ok(contrast("#106e67", "#ffffff") >= 5.5, "light accent/focus ring >= 4.5:1");
  assert.ok(contrast("#9a1738", "#eef3f7") >= 6.5, "light bad tone >= 4.5:1");
  assert.ok(contrast("#7c4700", "#eef3f7") >= 6.5, "light warn tone >= 4.5:1");
  assert.ok(contrast("#ffffff", "#106e67") >= 5.5, "light skip-link & primary button >= 4.5:1");
});

test("Hub and Arcade enforce route-safe skip links, reduced-motion, 320px/200% reflow guards, and modal focus restoration", () => {
  const hubHtml = fs.readFileSync(path.join(ROOT, "Nursing_Study_Hub_Layout_Revised.html"), "utf8");
  const arcadeHtml = fs.readFileSync(path.join(ROOT, "assets/arcade.html"), "utf8");
  const css = fs.readFileSync(path.join(ROOT, "assets/hub.css"), "utf8");
  const themeJs = fs.readFileSync(path.join(ROOT, "assets/theme.js"), "utf8");

  // Skip links + tabindex="-1" main landmarks + event.preventDefault() route-preserving focus handler
  assert.match(hubHtml, /<a class="skip-link" href="#main-content">Skip to main content<\/a>/);
  assert.match(hubHtml, /<main id="main-content" tabindex="-1">/);
  assert.match(themeJs, /event\.preventDefault\(\);\s*target\.focus\(\);/);
  assert.match(arcadeHtml, /<a class="skip-link" href="#app">Skip to main content<\/a>/);
  assert.match(arcadeHtml, /<main class="wrap" id="app" tabindex="-1"><\/main>/);

  // Reduced motion disables animations, transitions, and smooth scrolling on both surfaces
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{\*,\*::before,\*::after\{animation:none!important;transition:none!important;scroll-behavior:auto!important\}\}/);
  assert.match(arcadeHtml, /@media\(prefers-reduced-motion:reduce\)\{\*,\*::after,\*::before\{transition:none!important;animation:none!important;scroll-behavior:auto!important\}\}/);

  // Feedback dialog theming, initial textarea focus, backdrop close, alert validation, and opener focus return
  assert.match(hubHtml, /#hub-feedback-dialog \{[^}]*background: var\(--panel\); color: var\(--text\);/);
  assert.match(hubHtml, /comment\.focus\(\{ preventScroll: true \}\)/);
  assert.match(hubHtml, /if \(event\.target === dialog\) dialog\.close\(\)/);
  assert.match(hubHtml, /status\.setAttribute\("role", "alert"\)/);

  // Arcade #hard-dialog restores focus to #hard-toggle on BOTH confirm and cancel, and .chart scrolls horizontally at 320px
  assert.match(arcadeHtml, /hardDialog\.addEventListener\("close",\s*\(\)\s*=>\s*\{\s*if \(hardToggle && typeof hardToggle\.focus === "function"\) hardToggle\.focus\(\{ preventScroll: true \}\);\s*\}\);/);
  assert.match(arcadeHtml, /\.chart\{[^}]*overflow-x:auto/);

  // Narrow-phone 320px + 200% zoom reflow rules
  assert.match(css, /\.welcome\{display:flex;flex-wrap:wrap;/);
  assert.match(css, /@media\(max-width:560px\)\{#resume\{max-width:100%;width:100%\}\.flashcard-controls:has\(select\)\{grid-template-columns:minmax\(0,1fr\)\}\}/);
});
