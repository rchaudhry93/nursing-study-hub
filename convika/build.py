"""Build the self-contained Convika edition using verified Google Drive links."""

import argparse
import base64
import html
from html.parser import HTMLParser
import json
import mimetypes
import os
from pathlib import Path
import re
import tempfile
from urllib.parse import unquote, urlsplit


if __package__:
    from . import search_catalog
else:
    import search_catalog


ROOT = Path(__file__).resolve().parents[1]
HUB = ROOT / "Nursing_Study_Hub_Layout_Revised.html"
LIBRARY = ROOT / "learning-center"
ARCADE_PATH = (
    "../../../Desktop/N%20one%20course%20materials%20final%20exam/"
    "09%20Final%20Exam%20Games/Clarks_N1_Finals_Arcade.html"
)
DRIVE_HOSTS = {"drive.google.com", "docs.google.com"}
URL_ATTRIBUTE = re.compile(r'\b(href|src)="([^"]*)"')
LESSON_REVIEW = re.compile(
    r'<details class="nsh-review-history" data-review-content-id="(lesson:[^"]+)">'
    r'[\s\S]*?</details>'
)
LINK_TAG = re.compile(r"<a\b[^>]*>", re.I)
FILE_LIST_ROW = re.compile(r'<li><a\b[^>]*\bhref="([^"]+)"[^>]*>[^\n]*?</li>\n?')


def replace_once(text, old, new):
    if text.count(old) != 1:
        raise ValueError(f"Expected one occurrence of {old[:90]!r}")
    return text.replace(old, new, 1)


def library_route(path):
    return "#learn-" + "--".join(path.relative_to(LIBRARY).with_suffix("").parts)


def omit_unavailable_files(markup, unavailable):
    omitted = set()

    def filter_row(match):
        key = unquote(html.unescape(urlsplit(match[1]).path))
        if key not in unavailable:
            return match[0]
        omitted.add(key)
        return ""

    filtered = FILE_LIST_ROW.sub(filter_row, markup)
    if omitted != unavailable:
        raise ValueError(f"Could not find the course-file rows for {sorted(unavailable - omitted)}")
    return filtered


class PublishBuild:
    def __init__(self, links, allow_folder_fallback):
        self.links = links
        self.allow_folder_fallback = allow_folder_fallback
        self.images = {}
        self.missing = set()
        self.used_files = set()
        self.unavailable = {path for path, url in links.items() if url is None}
        self.pages = {path: library_route(path) for path in sorted(LIBRARY.rglob("*.html"))}

    def rewrite_links(self, markup, source, route=None):
        def rewrite(match):
            attr, escaped = match.groups()
            value = html.unescape(escaped)
            url = urlsplit(value)
            if value == "#top" and route:
                return f'href="{route}" data-scroll-top'
            if not url.path or url.scheme or url.netloc:
                return match[0]
            if value == ARCADE_PATH:
                return 'href="#arcade"'
            target = (source.parent / unquote(url.path)).resolve()
            if target == ROOT / "assets/arcade.html":
                if url.fragment == "essential-games":
                    return 'href="#essential-games"'
                if url.fragment in {"n2-math", "n2-setup", "n2-dosing", "n2-iv", "n2-mixed"}:
                    return f'href="#arcade?view={url.fragment}"'
                return 'href="#arcade"'
            if target == HUB:
                return f'href="#{html.escape(url.fragment or "dashboard")}"'
            if target in self.pages:
                query_suffix = f"?{html.escape(url.query)}" if url.query else ""
                return f'href="{self.pages[target]}{query_suffix}"'
            key = target.relative_to(ROOT).as_posix()
            if attr == "src" and key.startswith("N1 Learning Library/"):
                if key not in self.images:
                    media = mimetypes.guess_type(target)[0]
                    content = base64.b64encode(target.read_bytes()).decode("ascii")
                    self.images[key] = f"data:{media};base64,{content}"
                return f'src="{self.images[key]}"'
            if attr == "href" and (key.startswith("resources/") or key == "D2L-course-content-index.txt"):
                self.used_files.add(key)
                drive_url = self.links.get(key)
                if not drive_url:
                    self.missing.add(key)
                    drive_url = self.links["."]
                return f'href="{html.escape(drive_url)}" data-file-path="{html.escape(key)}"'
            raise ValueError(f"Unhandled {attr} {value!r} in {source.name}")

        def set_link_target(match):
            tag = match[0]
            if " data-file-path=" in tag:
                tag = re.sub(r'\s+(?:target|rel)="[^"]*"|\s+download(?:="[^"]*")?', "", tag)
                return tag[:-1] + ' target="_blank" rel="noopener">'
            if 'href="#' in tag:
                return re.sub(r'\s+(?:target|rel)="[^"]*"', "", tag)
            return tag

        return LINK_TAG.sub(set_link_target, URL_ATTRIBUTE.sub(rewrite, markup))

    def reader(self, source, route):
        markup = source.read_text()
        _, opening, tail = markup.partition("<main>")
        body, closing, _ = tail.partition("</main>")
        if not (opening and closing):
            raise ValueError(f"No lesson body in {source.name}")
        identifier = route[1:]
        title_id = identifier + "-title"
        body = replace_once(body, "<h1>", f'<h1 id="{title_id}" tabindex="-1">')
        body = LESSON_REVIEW.sub(
            lambda match: f'<template data-review-slot="{match[1]}"></template>', body
        )
        body = self.rewrite_links(body, source, route)
        return (
            f'<section class="wrap subpage library-page" id="{identifier}" '
            f'aria-labelledby="{title_id}" hidden><article class="library-reader">'
            f"{body}</article></section>"
        )

    def build(self):
        html_source = omit_unavailable_files(HUB.read_text(), self.unavailable)
        # Resolve calendar downloads using the same exact-path map as course resources.
        def calendar_schedule(match):
            schedule = json.loads(match[2])
            for record in schedule["assignments"] + schedule["realAssignments"]:
                for material in record.get("materials", []):
                    path = material["path"]
                    if not self.links.get(path):
                        raise ValueError(f"Missing calendar material: {path}")
                    self.used_files.add(path)
                    material["url"] = self.links[path]
            return match[1] + json.dumps(schedule, ensure_ascii=False).replace("<", "\\u003c") + "</script>"

        html_source = re.sub(r'(<script type="application/json" id="calendar-schedule">)(.*?)</script>',
                             calendar_schedule, html_source, count=1, flags=re.S)
        markup, boundary, after = html_source.partition("</main>")
        if not boundary:
            raise ValueError("No hub body found")
        css = (ROOT / "assets/hub.css").read_text().replace(".reader main", ".library-reader")
        css += """
.library-reader{width:min(760px,100%);padding-top:0}
.library-reader img{margin-inline:auto}
.drive-access{font-size:.92rem;color:var(--muted)}
#arcade .arcade-frame{display:block;width:100%;height:max(570px,calc(100vh - 12rem));height:max(570px,calc(100svh - 12rem));border:1px solid var(--line);border-radius:16px;background:#101724}
"""
        markup = replace_once(
            markup, '<link rel="stylesheet" href="assets/hub.css">', f"<style>\n{css}</style>"
        )
        markup = self.rewrite_links(markup, HUB)
        markup = replace_once(
            markup,
            '<h1 id="course-documents-title" tabindex="-1">Course documents</h1>',
            '<h1 id="course-documents-title" tabindex="-1">Course documents</h1>'
            '<p class="drive-access">Course files open in Google Drive without a Google sign-in. '
            f'<a href="{html.escape(self.links["."])}" target="_blank" rel="noopener">'
            'Open the Nursing Study Hub folder in Drive</a>.</p>',
        )
        markup += """
<section class="wrap subpage" id="arcade" aria-labelledby="arcade-title" hidden>
  <h1 id="arcade-title" tabindex="-1">N1 Finals Arcade</h1>
  <div id="essential-games">
    <iframe class="arcade-frame" id="arcade-frame" title="N1 Finals Arcade study games" allow="fullscreen"></iframe>
  </div>
</section>
"""
        markup += "\n".join(self.reader(path, route) for path, route in self.pages.items())
        if self.missing and not self.allow_folder_fallback:
            raise ValueError(f"{len(self.missing)} Drive links are missing: {sorted(self.missing)[:8]}")

        arcade = (ROOT / "assets/arcade.html").read_text()
        study_sync_js = inline_script_safe((ROOT / "assets/study-sync.js").read_text())
        account_ui_js = inline_script_safe((ROOT / "assets/account-ui.js").read_text())
        # Embedded iframe uses the parent Hub's Supabase session via postMessage, so
        # strip supabase-config.js and inline only the sync protocol + bridge UI.
        # The srcdoc frame shares the Hub's review renderer and documented entries.
        arcade = replace_once(
            arcade, '<script src="content-reviews.js"></script>',
            '<script>window.NSHContentReviews = window.parent.NSHContentReviews;</script>'
        )
        arcade = replace_once(arcade, '<script src="supabase-config.js"></script>\n', "")
        arcade = replace_once(arcade, '<script src="study-sync.js"></script>', f"<script>\n{study_sync_js}\n</script>")
        arcade = replace_once(arcade, '<script src="account-ui.js"></script>', f"<script>\n{account_ui_js}\n</script>")
        # JSON must escape HTML comment openers and script end tags.
        arcade_data = re.sub(r"<(?=[!/])", lambda _: r"\u003c", json.dumps(arcade, ensure_ascii=False))
        after = (
            f'\n<script type="application/json" id="arcade-document">{arcade_data}</script>'
            + edit_javascript(after)
        )
        return markup + boundary + after


def inline_script_safe(code):
    return re.sub(r"</(script)", r"<\/\1", code, flags=re.I)


def edit_javascript(script):
    script = replace_once(
        script,
        'function showView(moveFocus) {',
        """let arcadeFrame = document.getElementById("arcade-frame");
const SAFE_ARCADE_ROUND = /^[A-Za-z0-9_-]{1,200}$/;
const SAFE_DIAG_RETURN = /^[A-Za-z0-9_-]{1,80}$/;
const SAFE_LESSON_RETURN = /^[a-z0-9-]+\/[a-z0-9-]+$/;
let arcadeView;
let arcadeRoundKey = "";
let arcadeFrameLoading = false;
let arcadeHtmlCache = null;
let arcadeReturnLesson = "";
function sendArcadeRoute() {
  if (!arcadeView || !arcadeFrame || !arcadeFrame.contentWindow) return;
  const payload = { type: "n1-arcade-route", view: arcadeView };
  if (arcadeRoundKey) {
    payload.roundKey = arcadeRoundKey;
  }
  if (arcadeReturnLesson) {
    payload.returnLesson = arcadeReturnLesson;
  }
  arcadeFrame.contentWindow.postMessage(
    payload,
    window.origin === "null" ? "*" : window.origin
  );
}
function isArcadeFrameHealthy() {
  if (!arcadeFrame || !arcadeFrame.isConnected || !arcadeFrame.hasAttribute("srcdoc")) return false;
  if (arcadeFrameLoading) return true;
  try {
    const doc = arcadeFrame.contentDocument;
    return Boolean(doc && doc.getElementById("app") && doc.getElementById("app").childElementCount > 0);
  } catch {
    return true;
  }
}
function mountArcadeFrame() {
  if (arcadeHtmlCache === null) {
    arcadeHtmlCache = JSON.parse(document.getElementById("arcade-document").textContent);
  }
  const fresh = document.createElement("iframe");
  fresh.className = "arcade-frame";
  fresh.id = "arcade-frame";
  fresh.title = "N1 Finals Arcade study games";
  fresh.setAttribute("allow", "fullscreen");
  fresh.srcdoc = arcadeHtmlCache;
  arcadeFrameLoading = true;
  fresh.addEventListener("load", () => {
    arcadeFrameLoading = false;
    let hasApp = true;
    try {
      const doc = fresh.contentDocument;
      hasApp = Boolean(doc && doc.getElementById("app"));
    } catch {}
    if (!hasApp) {
      if (arcadeFrame === fresh && !document.getElementById("arcade")?.hidden) {
        mountArcadeFrame();
      }
      return;
    }
    sendArcadeRoute();
  });
  if (arcadeFrame && arcadeFrame.parentNode) {
    arcadeFrame.replaceWith(fresh);
  } else {
    document.getElementById("essential-games")?.appendChild(fresh);
  }
  arcadeFrame = fresh;
  window.NSHAccountUI?.attachArcadeFrame(arcadeFrame);
}
function checkArcadeHealth() {
  if (!document.getElementById("arcade")?.hidden && !isArcadeFrameHealthy()) {
    mountArcadeFrame();
  }
}
window.addEventListener("pageshow", () => {
  showView(false);
  checkArcadeHealth();
});
window.addEventListener("popstate", () => {
  setTimeout(checkArcadeHealth, 60);
});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") setTimeout(checkArcadeHealth, 60);
});
window.addEventListener("message", event => {
  if (!arcadeFrame || event.source !== arcadeFrame.contentWindow) return;
  if (window.origin !== "null" && event.origin !== window.origin) return;
  const data = event.data;
  if (data && data.type === "n1-arcade-navigate" && typeof data.hash === "string" && /^#[A-Za-z0-9_-]+$/.test(data.hash)) {
    location.hash = data.hash;
  }
});

function showView(moveFocus) {""",
    )
    script = replace_once(
        script,
        'const activePage = subpages.find((page) => "#" + page.id === route);',
        'const viewRoute = route === "#essential-games" ? "#arcade" : route;\n'
        '  const activePage = subpages.find((page) => "#" + page.id === viewRoute);',
    )
    script = replace_once(
        script,
        """// Keep the original local URL for students who already have saved Arcade progress.
const arcadeLink = document.querySelector('a[href$="Clarks_N1_Finals_Arcade.html"]');
if (location.protocol === "file:") {
  const legacy = document.createElement("a");
  legacy.href = arcadeLink.href;
  legacy.textContent = "Original Arcade · previous local progress";
  legacy.className = "route-link quick";
  document.querySelector(".quick-links").append(legacy);
}
arcadeLink.href = "assets/arcade.html";
""",
        "",
    )
    script = replace_once(
        script,
        """  headerBack.textContent = activePage?.querySelector('a[href="#upcoming-assignments"]') ? "← Assignment resources" : "← Dashboard";
  headerBack.href = headerBack.textContent.includes("Assignment") ? "#upcoming-assignments" : "#dashboard";""",
        """  const rawReturnResult = routeParams.get("returnResult") || "";
  const returnResultId = SAFE_DIAG_RETURN.test(rawReturnResult) ? rawReturnResult : "";
  if (returnResultId && (activePage?.classList.contains("library-page") || activePage?.id === "arcade")) {
    headerBack.textContent = "← Diagnostic results";
    headerBack.href = "#diagnostic-assessment?result=" + encodeURIComponent(returnResultId);
  } else if (activePage?.classList.contains("library-page")) {
    headerBack.textContent = "Learning Center";
    headerBack.href = "#learning-center";
  } else if (activePage?.querySelector('a[href="#upcoming-assignments"]')) {
    headerBack.textContent = "Assignment resources";
    headerBack.href = "#upcoming-assignments";
  } else {
    headerBack.textContent = "Dashboard";
    headerBack.href = "#dashboard";
  }
  if (activePage?.id === "arcade") {
    const rawView = routeParams.get("view") || "";
    const n2Views = new Set(["n2-math", "n2-setup", "n2-dosing", "n2-iv", "n2-mixed"]);
    const studyView = n2Views.has(rawView) || /^(guide-[0-9]+|game-[a-z-]+)$/.test(rawView);
    const nextArcadeView = route === "#essential-games" ? "essential-games" : (studyView ? rawView : "arcade");
    const rawRound = (route === "#essential-games" || studyView) ? "" : (routeParams.get("round") || "");
    const nextRoundKey = SAFE_ARCADE_ROUND.test(rawRound) ? rawRound : "";
    const rawLessonRet = routeParams.get("returnLesson") || "";
    const nextReturnLesson = SAFE_LESSON_RETURN.test(rawLessonRet) ? rawLessonRet : "";
    const changed = nextArcadeView !== arcadeView || nextRoundKey !== arcadeRoundKey || nextReturnLesson !== arcadeReturnLesson || arcadeView === "essential-games" || studyView || Boolean(nextRoundKey);
    arcadeView = nextArcadeView;
    arcadeRoundKey = nextRoundKey;
    arcadeReturnLesson = nextReturnLesson;
    activePage.querySelector("h1").textContent =
      arcadeView === "essential-games" ? "Essential Games" : (n2Views.has(arcadeView) ? "N2 Dosage Math Studio" : "N1 Finals Arcade");
    if (!isArcadeFrameHealthy()) {
      mountArcadeFrame();
    } else if (changed) {
      sendArcadeRoute();
    }
  }""",
    )
    script = replace_once(
        script,
        'window.addEventListener("hashchange", () => showView(true));',
        """document.querySelectorAll("[data-scroll-top]").forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();
    link.closest(".library-page").querySelector("h1").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });
});
window.addEventListener("hashchange", () => showView(true));""",
    )
    calendar = inline_script_safe((ROOT / "assets/calendar.js").read_text())
    script = replace_once(script, '<script src="assets/calendar.js"></script>', f"<script>\n{calendar}</script>")
    script = replace_once(script, '<script src="assets/search-catalog.js"></script>',
                          f"<script>\n{search_catalog.javascript()}</script>")
    for asset_rel in (
        "assets/hub-search.js",
        "assets/content-reviews.js",
        "assets/diagnostic-bank.js",
        "assets/lesson-practice.js",
        "assets/diagnostic-engine.js",
        "assets/diagnostic-ui.js",
        "assets/theme.js",
        "assets/supabase-config.js",
        "assets/study-sync.js",
    ):
        asset_code = (ROOT / asset_rel).read_text()
        if asset_rel == "assets/diagnostic-bank.js":
            bank = diagnostic_bank_object(asset_code)
            compact = json.dumps(json.loads(bank[1]), ensure_ascii=False, separators=(",", ":"))
            asset_code = asset_code[:bank.start(1)] + compact + asset_code[bank.end(1):]
        asset_code = inline_script_safe(asset_code)
        script = replace_once(
            script,
            f'<script src="{asset_rel}"></script>',
            f"<script>\n{asset_code}\n</script>",
        )
    account_ui_code = inline_script_safe((ROOT / "assets/account-ui.js").read_text())
    script = replace_once(
        script,
        '<script src="assets/account-ui.js"></script>',
        f"<script>\n{account_ui_code}\nwindow.NSHAccountUI?.attachArcadeFrame(document.getElementById('arcade-frame'));\n</script>",
    )
    return script


class VerifyHTML(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.fragments = set()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        identifier = attrs.get("id")
        if identifier:
            if identifier in self.ids:
                raise ValueError(f"Duplicate ID {identifier}")
            self.ids.add(identifier)
        for attr in ("href", "src"):
            value = attrs.get(attr)
            if not value:
                continue
            uri = urlsplit(value)
            if value.startswith("#"):
                self.fragments.add(uri.fragment.split("?", 1)[0])
            elif uri.scheme not in ("https", "http", "data", "mailto"):
                raise ValueError(f"Unexpected relative or unsafe URL {value!r}")


def diagnostic_bank_object(source):
    match = re.search(r"\"use strict\";\s*return\s+(\{[\s\S]*\});\s*\}\);\s*$", source)
    if not match:
        raise ValueError("Could not parse diagnostic bank object in assets/diagnostic-bank.js")
    return match


def verify_diagnostic_targets(built_ids):
    bank_path = ROOT / "assets/diagnostic-bank.js"
    if not bank_path.is_file():
        return
    bank = json.loads(diagnostic_bank_object(bank_path.read_text())[1])
    lessons = bank.get("lessonCatalog", {})
    rounds = bank.get("roundCatalog", {})
    targets = [(it["id"], it["lessonId"], it["roundKey"], it.get("sourceLessonPath")) for it in bank.get("items", [])]
    for idx, mp in enumerate(bank.get("maintenancePractice", [])):
        targets.append((f"maintenance-{idx}", mp["lessonId"], mp["roundKey"], None))
    for label, lesson_id, round_key, source_path in targets:
        if lesson_id not in lessons:
            raise ValueError(f"Dangling diagnostic lessonId {lesson_id!r} in {label}")
        lesson = lessons[lesson_id]
        if not (ROOT / lesson["localHref"]).is_file():
            raise ValueError(f"Missing local lesson file {lesson['localHref']!r} for {label}")
        if lesson["hostedHref"][1:] not in built_ids:
            raise ValueError(f"Missing hosted lesson section {lesson['hostedHref']!r} for {label}")
        if source_path and not (ROOT / source_path).is_file():
            raise ValueError(f"Missing source lesson markdown {source_path!r} for {label}")
        if round_key not in rounds:
            raise ValueError(f"Dangling diagnostic roundKey {round_key!r} in {label}")


def atomic_write_text(output_path: Path, content: str):
    output_path = output_path.resolve()
    output_path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=f".{output_path.name}.", suffix=".tmp", dir=output_path.parent)
    tmp_path = Path(tmp_name)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            handle.write(content)
        os.replace(tmp_path, output_path)
    except Exception:
        tmp_path.unlink(missing_ok=True)
        raise


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--links", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--allow-folder-fallback", action="store_true")
    parser.add_argument("--max-bytes", type=int, default=4_000_000)
    args = parser.parse_args()
    links = json.loads(args.links.read_text())
    for url in links.values():
        if url is None:
            continue
        parts = urlsplit(url)
        if parts.scheme != "https" or parts.netloc not in DRIVE_HOSTS:
            raise ValueError(f"Expected a Google Drive URL, received {url!r}")
    build = PublishBuild(links, args.allow_folder_fallback)
    page = build.build()
    checker = VerifyHTML()
    checker.feed(page)
    checker.close()
    unmatched = checker.fragments - checker.ids
    if unmatched:
        raise ValueError(f"Links pointing to missing sections: {sorted(unmatched)}")
    verify_diagnostic_targets(checker.ids)
    byte_count = len(page.encode("utf-8"))
    max_bytes = min(args.max_bytes, 4_000_000)
    if byte_count >= max_bytes:
        raise ValueError(f"Convika page exceeds its {max_bytes:,}-byte limit: {byte_count:,} bytes")
    atomic_write_text(args.output, page)
    print(f"{len(build.pages)} library pages, {len(build.images)} embedded illustrations, "
          f"{len(build.used_files)} resource links, {len(build.unavailable)} omitted rows, "
          f"{len(build.missing)} folder fallbacks, "
          f"{byte_count:,} bytes")


if __name__ == "__main__":
    main()
