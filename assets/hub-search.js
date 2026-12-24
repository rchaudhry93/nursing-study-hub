function searchWords(text) {
  return text.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

const searchCategories = ["All", "Documents", "Calendar", "Lessons", "Guides", "Flashcards", "Games & Practice"];
const searchPriority = new Map([
  ["Documents", 0], ["Calendar", 1], ["Lessons", 2], ["Guides", 2],
  ["Flashcards", 3], ["Games & Practice", 4]
]);

// A bookmark, independent of saved-card keys (which include private answer text).
function cardSearchId(card) {
  let id = 2166136261;
  for (const ch of card.deck + "|" + card.question) id = Math.imul(id ^ ch.codePointAt(0), 16777619);
  return (id >>> 0).toString(36);
}

function searchScore(file, phrase, words) {
  const title = file.normalTitle;
  if (title === phrase) return 100;
  if ((" " + title + " ").includes(" " + phrase + " ")) return 90;
  if (title.includes(phrase)) return 80;
  if (words.every(w => title.includes(w))) return 70;
  if ((" " + file.aliases + " ").includes(" " + phrase + " ")) return 60;
  // A lesson name alone should not repeat every section in that lesson.
  if (file.type === "Section" && !words.some(w => title.includes(w))) return 0;
  if (words.every(w => file.terms.includes(w))) return 40;
  return 0;
}

// Limit typo recovery to a single edit in a long title word, only on zero hits.
function nearWord(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a.length < b.length) return nearWord(b, a);
  let i = 0;
  while (i < b.length && a[i] === b[i]) i++;
  if (a.length !== b.length) return a.slice(i+1) === b.slice(i);
  return a.slice(i+1) === b.slice(i+1) ||
    (a[i] === b[i+1] && b[i] === a[i+1] && a.slice(i+2) === b.slice(i+2));
}

function matchingFiles(files, phrase, category = "All") {
  if (!phrase) return {rows:[]};
  const words = phrase.split(" ");
  const matches = [];
  const pool = category === "All" ? files : files.filter(file => file.categories.has(category));
  for (const file of pool) {
    const score = searchScore(file, phrase, words);
    if (score) matches.push({file, score, relevance:score === 100 ? 2 : score >= 60 ? 1 : 0});
  }
  const near = !matches.length && words.length === 1 && phrase.length >= 5;
  if (near) {
    for (const file of pool) {
      if (file.normalTitle.split(" ").some(word => nearWord(phrase, word))) {
        matches.push({file, score:0, relevance:0});
      }
    }
  }
  matches.sort((a,b) => b.relevance - a.relevance ||
    (category === "All" ? a.file.priority - b.file.priority : 0) || b.score - a.score ||
    (a.file.date || "").localeCompare(b.file.date || "") ||
    a.file.title.length - b.file.title.length || a.file.title.localeCompare(b.file.title, "en") ||
    (a.file.url < b.file.url ? -1 : Number(a.file.url > b.file.url)));
  return {near, rows:matches.map(m => m.file)};
}

function buildSearchIndex() {
  const hosted = Boolean(document.getElementById("arcade-frame"));
  const arcade = view => hosted ? "#arcade?view=" + view : "assets/arcade.html#" + view;
  const index = new Map();
  const lessons = new Map();
  function add(url, title, type, context, aliases = "", categories = [], download = false) {
    const terms = searchWords([title, type, context, aliases].join(" "));
    let file = index.get(url);
    if (file) {
      file.terms += " " + terms;
    } else {
      file = {url, title, normalTitle:searchWords(title), context, type, download,
        aliases:searchWords(aliases), terms, categories:new Set(), priority:searchPriority.size,
        isFile:type === "File" || type === "PDF"};
      index.set(url, file);
    }
    for (const category of categories) {
      file.categories.add(category);
      file.priority = Math.min(file.priority, searchPriority.get(category));
    }
    return file;
  }

  // Read only published links. Drive controls access and unavailable rows have
  // already been removed. Never request a document to populate search.
  const documents = 'main a[href^="resources/"], main a[data-file-path], ' +
    '#course-documents a[href$=".pdf" i], #course-documents a[data-file-title]';
  for (const link of document.querySelectorAll(documents)) {
    if (link.closest(".file-results") || !["file:", "http:", "https:"].includes(link.protocol)) continue;
    const section = link.closest(".subpage");
    // A closed subpage is normal. Respect exclusions within it.
    if (link.closest("[data-search-exclude], [aria-hidden=true]") ||
        link.closest("[hidden]:not(.subpage)") || !link.getAttribute("href")) continue;
    const context = link.dataset.fileContext || [
      section?.querySelector("h1")?.textContent || "Home",
      link.closest("details")?.querySelector("summary")?.textContent ||
        link.closest(".panel")?.querySelector("h2")?.textContent
    ].filter(Boolean).join(" / ");
    const url = link.getAttribute("href");
    const filename = (link.dataset.filePath || link.pathname).split("/").pop();
    const label = filename.replace(/(%[a-f0-9]{2})+/gi, part => {
      try { return decodeURIComponent(part); } catch { return ""; }
    });
    const linkText = link.textContent.trim();
    const title = link.dataset.fileTitle || (link.closest("span") && /^(Word|PDF)$/i.test(linkText)
      ? link.closest("span").textContent.split("(")[0].trim() + " (" + linkText + ")" : linkText);
    if (/\b(answers?|faculty|rationales?|instructor key|roster)\b/.test(searchWords(title + " " + label))) continue;
    const guide = section?.id === "study-guide" ||
      /\/study-guides\//i.test(link.dataset.filePath || link.pathname) ||
      /\bguides?\b/.test(searchWords(title + " " + label));
    add(url, title, /\.pdf$/i.test(label) ? "PDF" : "File",
      context, [label, link.dataset.searchTerms].join(" "),
      guide ? ["Documents", "Guides"] : ["Documents"], link.hasAttribute("download"));
  }

  const links = new Map([...document.querySelectorAll("#learning-center [data-file-title]")]
    .map(a => [a.getAttribute("href"), a]));
  for (const [path, [title, ...sections]] of Object.entries(hubCatalog.pages)) {
    const url = hosted ? "#learn-" + path.slice("learning-center/".length,-5).replaceAll("/", "--") : path;
    const link = links.get(url);
    const categories = path === "learning-center/n2-dosage-math.html" ? ["Lessons", "Guides"] : ["Lessons"];
    const lesson = add(url, link?.dataset.fileTitle || title, path.split("/").length === 3 ? "Lesson" : "Reference",
      link?.dataset.fileContext || "Learning Center", [title,link?.dataset.searchTerms].join(" "), categories);
    lessons.set(url, lesson);
    for (const section of sections) {
      add(url + (hosted ? "?" : "#") + "section=" + encodeURIComponent(section),
        section, "Section", lesson.title, "", ["Lessons"]);
    }
  }
  for (const page of subpages) {
    if (page.matches(".library-page,.calendar-detail,#arcade,#d2l-lab-quiz-preview")) continue;
    const title = page.querySelector("h1")?.textContent;
    if (!title) continue;
    const assignment = page.querySelector('a[href="#upcoming-assignments"]');
    const category = assignment ? "Documents" : ({
      "course-documents": "Documents",
      "assignment-calendar": "Calendar",
      "learning-center": "Lessons",
      "study-guide": "Guides",
      "flashcards": "Flashcards",
      "diagnostic-assessment": "Games & Practice"
    })[page.id];
    add("#" + page.id, title, assignment ? "Assignment" : "Hub",
      assignment ? "Assignment resources" : "Study dashboard", "", category ? [category] : []);
  }
  const schedule = JSON.parse(document.getElementById("calendar-schedule").textContent);
  const monthName = new Intl.DateTimeFormat("en-US", {month:"long", timeZone:"UTC"});
  for (const row of [...schedule.assignments,...schedule.realAssignments]) {
    if (!document.getElementById(row.id)?.classList.contains("calendar-detail")) continue;
    const month = monthName.format(new Date(row.dueDate + "T00:00:00Z"));
    add("#" + row.id, row.title, row.event ? "Event" : "Deadline",
      row.dueDate + " · " + row.kind, [row.course,row.id,month,row.summary].join(" "), ["Calendar"]).date = row.dueDate;
  }
  const practice = ["Games & Practice"];
  add(hosted ? "#arcade" : "assets/arcade.html", "N1 Finals Arcade Study Games", "Arcade", "All games", "", practice);
  add(hosted ? "#essential-games" : arcade("essential-games"), "Essential Games", "Arcade", "Patient cases and Symptom Match", "", practice);
  for (const [id,name] of Object.entries(hubCatalog.modes)) {
    add(arcade("game-" + id), name, "Game", "Arcade · Choose a round", "", practice);
  }
  for (const [id,title,mode,unit] of hubCatalog.rounds) {
    add((hosted ? "#arcade?" : "assets/arcade.html#") + "round=" + id, title, "Round",
      [hubCatalog.modes[mode],hubCatalog.units[unit],id.startsWith("hard-") ? "Hard" : "Core"].join(" · "), "", practice);
  }
  for (const [id,title] of Object.entries(hubCatalog.guides)) {
    add(arcade("guide-" + id), title, "Study guide", "Arcade · Page " + id, "", ["Guides"]);
  }
  add(arcade("n2-math"), "N2 Dosage Math Studio", "Practice", "Adult and pediatric calculations", "dosage calculation dose calc", practice);
  for (const [id,[title,...topics]] of Object.entries(hubCatalog.labs)) {
    add(arcade(id), title, "Practice", "N2 Dosage Math Studio", topics.join(" "), practice);
  }
  for (const card of flashcards) {
    add("#flashcards?card=" + cardSearchId(card), card.question, "Flashcard",
      card.deck + " · " + card.topic, "", ["Flashcards"]);
  }
  const diagnostic = index.get("#diagnostic-assessment");
  if (diagnostic) diagnostic.terms += " diagnostic practice " + searchWords(
    window.NSHDiagnosticBank?.skills.map(skill => skill.label).join(" ") || "");
  return {files:[...index.values()], lessons};
}

function initializeSearch() {
  const {files, lessons} = buildSearchIndex();
  const docs = files.filter(f => f.isFile).sort((a,b) => a.title.localeCompare(b.title));
  for (const box of document.querySelectorAll("[data-file-search]")) {
    const home = box.classList.contains("home-file-search");
    attachSearch(box, home ? files : docs, home);
  }
  return lessons;
}

let searchReturn;
function restoreSearchFocus() {
  if (!searchReturn) return;
  const {input, target} = searchReturn;
  if (!input.closest("[hidden]")) {
    input.focus();
    searchReturn = null;
  } else if (location.hash !== target) searchReturn = null;
}

function attachSearch(box, files, home) {
  const input = box.querySelector("input");
  const list = box.querySelector(".file-results");
  const status = box.querySelector("[role=status]");
  const browse = box.querySelector(".file-browse");
  const more = document.createElement("button");
  more.textContent = "Show more";
  more.hidden = true;
  list.after(more);
  const filters = document.createElement("div");
  filters.className = "search-scope";
  filters.setAttribute("role","group");
  filters.setAttribute("aria-label","Narrow search results");
  if (home) box.querySelector(".search-field").after(filters);
  let category = "All", browsing = false, limit = 15;
  for (const label of home ? searchCategories : []) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.onclick = () => { category = label; limit = 15; render(); };
    filters.append(button);
  }
  function render() {
    const query = searchWords(input.value);
    const active = Boolean(input.value.trim() || browsing);
    const {rows,near} = browsing ? {rows:files} : matchingFiles(files, query, category);
    for (const child of filters.children) child.setAttribute("aria-pressed",String(child.textContent === category));
    list.hidden = !rows.length;
    more.hidden = rows.length <= limit;
    status.textContent = !active ? "" : rows.length ?
      (near ? "Similar titles · " : "") + rows.length + (rows.length === 1 ? " result" : " results") :
      "No matches. Try a shorter term" + (category === "All" ? " or a unit name." : " or select All.");
    if (browse) {
      browse.setAttribute("aria-expanded",String(browsing));
      browse.textContent = browsing ? "Hide file list" : "Browse all files";
    }
    list.replaceChildren(...rows.slice(0,limit).map((file, i) => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.className = "resource-link";
      link.href = file.url;
      if (file.download) link.download = "";
      else if (file.isFile) {
        link.target = "_blank";
        link.rel = "noopener";
      }
      link.textContent = file.title;
      const context = document.createElement("span");
      context.className = "file-context";
      context.textContent = file.type + " · " + file.context;
      context.id = input.id + "-" + i;
      link.setAttribute("aria-describedby",context.id);
      item.append(link, context);
      return item;
    }));
    list.scrollTop = 0;
  }
  more.onclick = () => {
    const start = limit;
    limit += 30;
    render();
    list.children[start]?.firstChild.focus();
  };
  function reset() {
    browsing = false;
    limit = 15;
    if (!input.value.trim()) category = "All";
    render();
  }
  input.addEventListener("input", reset);
  if (browse) browse.onclick = () => {
    input.value = "";
    browsing = !browsing;
    limit = 15;
    render();
  };
  list.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (!link || link.target || link.hasAttribute("download") || event.metaKey || event.ctrlKey) return;
    if (link.getAttribute("href").startsWith("#")) searchReturn = {input,target:link.hash};
    else {
      // Standalone readers may evict the Hub from the back-forward cache.
      const hubSearch = {query:input.value, category, limit};
      try { history.replaceState({...history.state,hubSearch}, ""); } catch {}
    }
  });
  box.addEventListener("keydown", event => {
    if (event.isComposing || event.metaKey || event.ctrlKey || event.altKey) return;
    const links = [...list.querySelectorAll("a")];
    const index = links.indexOf(event.target);
    if (event.key === "Escape" && (index >= 0 || event.target === input || filters.contains(event.target))) {
      input.value = "";
      reset();
      input.focus();
    } else if (!links.length || (index < 0 && event.target !== input)) return;
    else if (event.key === "Enter" && index < 0) links[0].click();
    else if (event.key === "ArrowDown") links[Math.min(index+1, links.length-1)].focus();
    else if (event.key === "ArrowUp") (index < 0 ? links.at(-1) : links[index-1] || input).focus();
    else if (event.key === "Home" && index >= 0) links[0].focus();
    else if (event.key === "End" && index >= 0) links.at(-1).focus();
    else return;
    event.preventDefault();
  });
  render();
  window.addEventListener("pageshow", () => {
    let saved;
    try { saved = home && history.state?.hubSearch; } catch {}
    if (saved) {
      input.value = saved.query;
      category = searchCategories.includes(saved.category) ? saved.category : "All";
      limit = saved.limit;
      const {hubSearch,...rest} = history.state;
      try { history.replaceState(rest,""); } catch {}
      input.focus();
      render();
    } else if (input.value && !list.children.length) render();
  });
}
