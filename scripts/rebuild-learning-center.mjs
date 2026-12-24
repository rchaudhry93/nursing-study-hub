import { execFileSync } from 'node:child_process';
import {
  existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Marked } from './vendor/marked-17.0.5.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const library = path.join(root, 'N1 Learning Library');
const output = path.join(root, 'learning-center');
const hub = path.join(root, 'Nursing_Study_Hub_Layout_Revised.html');

const units = new Map([
  ['ron-bio', 'RON/BIO'],
  ['oxygen-circulation', 'Oxygenation and Circulation'],
  ['neuromuscular-skeletal-sensory', 'Neuromuscular, Skeletal, and Sensory'],
  ['protection-and-regulation', 'Protection and Regulation'],
  ['maternal-newborn-reproduction', 'Maternal, Newborn, and Reproduction'],
  ['ndee', 'NDEE'],
]);

const escape = (text) => text.replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const href = (from, to) => path.relative(from, to).split(path.sep).map(encodeURIComponent).join('/');
const read = (file) => readFileSync(file, 'utf8');
const indexRow = /^- \[([^\]\n]+)\]\(([^)\n]+\.md)\)([^\n]*)$/gm;

function replaceOnce(text, pattern, replacement, label) {
  const matches = [...text.matchAll(pattern)];
  if (matches.length !== 1) {
    throw new Error('Expected one ' + label + ', found ' + matches.length + '.');
  }
  return text.replace(pattern, replacement);
}

function updateSection(source, id, update) {
  const startTag = '<section class="wrap subpage" id="' + id + '"';
  const start = source.indexOf(startTag);
  if (start === -1 || source.indexOf(startTag, start + 1) !== -1) {
    throw new Error('Could not identify the Hub section ' + id + '.');
  }
  const end = source.indexOf('\n  </section>', start);
  if (end === -1) {
    throw new Error('Missing closing section tag for ' + id + '.');
  }
  return source.slice(0, start) + update(source.slice(start, end)) + source.slice(end);
}

function lintPage(relative, content, unit, aliases) {
  if (unit) {
    const terms = aliases.split(',').map((t) => t.trim()).filter(Boolean);
    const seen = new Set();
    for (const term of terms) {
      const normalized = term.toLowerCase();
      if (seen.has(normalized)) {
        throw new Error('Duplicate search term "' + term + '" in ' + relative);
      }
      seen.add(normalized);
    }
    if (!/^## Self-check$/m.test(content)) {
      throw new Error('Missing "## Self-check" section in ' + relative);
    }
    if (!/^### Show the reasoning$/m.test(content)) {
      throw new Error('Missing "### Show the reasoning" disclosure in ' + relative);
    }
    if (!/^#{2,3} Worked example\b/im.test(content)) {
      console.warn('Learning Center lint: missing "Worked example" heading in ' + relative);
    }
  }
  for (const match of content.matchAll(/\]\((https?:\/\/[^)\n]+)\)/g)) {
    const url = match[1];
    if (/\.(?:asp|php)\.html\b/i.test(url) || /\s/.test(url)) {
      throw new Error('Malformed external URL "' + url + '" in ' + relative);
    }
  }
  const sourcesMatch = content.match(/(?:^|\n)## Course sources and references\n([\s\S]*?)(?=\n## |$)/);
  if (sourcesMatch) {
    const sources = sourcesMatch[1].trim();
    if (/^- .+\n\n- /m.test(sources)) {
      throw new Error('Split bullet list inside "Course sources and references" in ' + relative);
    }
    const urls = new Set();
    for (const match of sources.matchAll(/https?:\/\/[^\s)\]>"]+/g)) {
      if (urls.has(match[0])) {
        throw new Error('Duplicate external URL "' + match[0] + '" in Course sources of ' + relative);
      }
      urls.add(match[0]);
    }
  }
}

function readPages() {
  const pages = new Map();
  const files = readdirSync(library, { recursive: true }).filter((file) => file.endsWith('.md'));
  for (const relative of files.sort()) {
    const folders = relative.split(path.sep).slice(0, -1);
    const unit = folders[0];
    if (folders.length > 1 || (unit && !units.has(unit))) {
      throw new Error('Place lesson Markdown directly in one of the six unit folders: ' + relative);
    }
    const from = path.join(library, relative);
    const content = read(from);
    const title = content.match(/^# (.+)$/m)?.[1];
    const aliases = content.match(/^\*\*Search terms:\*\* (.+)$/m)?.[1];
    if (!title || (unit && !aliases)) {
      throw new Error('Missing title or lesson search terms: ' + relative);
    }
    lintPage(relative, content, unit, aliases);
    const target = relative === 'README.md' ? 'index.html' : relative.replace(/\.md$/, '.html');
    pages.set(relative, { content, from, to: path.join(output, target), title, aliases, unit });
  }
  for (const required of ['README.md', 'topic-map.md', 'objective-and-source-audit.md']) {
    if (!pages.has(required)) throw new Error('Missing library source: ' + required);
  }
  if (new Set([...pages.values()].map(({ to }) => to.toLowerCase())).size !== pages.size) {
    throw new Error('Two Markdown files would generate the same HTML filename.');
  }
  return pages;
}

function rewriteUrl(url, page, pages) {
  if (/^https?:\/\//i.test(url) || url.startsWith('#')) return url;
  const resolved = new URL(url, pathToFileURL(page.from));
  if (resolved.protocol !== 'file:') {
    throw new Error('Unsupported URL ' + url + ' in ' + path.relative(library, page.from));
  }
  const target = fileURLToPath(resolved);
  const withinRoot = path.relative(root, target);
  if (withinRoot.startsWith('..' + path.sep) || path.isAbsolute(withinRoot)
      || !existsSync(target) || !statSync(target).isFile()) {
    throw new Error('Missing local link ' + url + ' in ' + path.relative(library, page.from));
  }
  const nextPage = pages.get(path.relative(library, target));
  return href(path.dirname(page.to), nextPage?.to ?? target) + resolved.search + resolved.hash;
}

function renderPage(page, pages, hubHeader) {
  const parser = new Marked({
    walkTokens(token) {
      if (token.type === 'link' || token.type === 'image') {
        token.href = rewriteUrl(token.href, page, pages);
      }
      if (token.type === 'html') {
        throw new Error('Unexpected raw HTML in ' + path.relative(library, page.from));
      }
    },
  });
  const source = page === pages.get('README.md')
    ? page.content.replace(indexRow, (row, _title, url, rest) => {
      const lesson = indexedLesson(page, url, pages);
      if (!lesson) return row;
      const title = lesson.title.replace(/[\\[\]]/g, '\\$&');
      const description = rest.replace(/(\*\*Search:\*\* ).*$/, (_match, prefix) => prefix + lesson.aliases);
      return '- [' + title + '](' + url + ')' + description;
    })
    : page.content;
  let markup = parser.parse(source)
    .replace(/<h3>Show the reasoning<\/h3>([\s\S]*?)(?=<h[123]>|$)/g,
      '<details class="reasoning"><summary>Show the reasoning</summary>$1</details>')
    .replaceAll('<table>', '<div class="table-wrap" tabindex="0"><table>')
    .replaceAll('</table>', '</table></div>');
  const folder = path.dirname(page.to);
  const home = href(folder, hub);
  const index = href(folder, pages.get('README.md').to);
  const topicMap = href(folder, pages.get('topic-map.md').to);
  const stylesheet = href(folder, path.join(root, 'assets/hub.css'));
  const reviewScript = href(folder, path.join(root, 'assets/content-reviews.js'));
  const script = href(folder, path.join(root, 'assets/theme.js'));
  const header = hubHeader.replace('href="#dashboard"', 'href="' + home + '#dashboard"');
  const relativePath = path.relative(library, page.from).split(path.sep).join('/');
  const isLearnerContent = Boolean(page.unit) || relativePath === 'medications.md' || relativePath === 'n2-dosage-math.md';
  const reviewId = isLearnerContent ? 'lesson:' + relativePath.replace(/\.md$/, '') : '';
  const reviewHistory = reviewId
    ? '<details class="nsh-review-history" data-review-content-id="' + escape(reviewId) + '">'
      + '<summary class="nsh-review-history-summary">Review history</summary>'
      + '<div class="nsh-review-history-body"><p class="nsh-review-empty">No editorial reviews recorded yet.</p></div></details>'
    : '';
  const reviewScriptTag = reviewId ? '<script src="' + reviewScript + '"></script>' : '';

  let navigation = '<nav aria-label="Learning Center"><a href="' + home + '#learning-center">Learning Center</a>';
  let footer = '';
  if (page.unit) {
    navigation = '<nav aria-label="Lesson navigation"><a href="' + home + '#learning-center">← Learning Center</a>'
      + '<a href="' + home + '#' + page.unit + '">Unit files</a><a href="' + topicMap + '">Topic map</a>';
    markup = markup
      .replace('<p><a href="' + index + '">Library index</a> · <a href="' + topicMap + '">Topic map</a></p>', '')
      // Search terms index Hub search and README; the curated "Key terms at a glance" table serves readers.
      .replace(/<p><strong>Search terms:<\/strong> [\s\S]*?<\/p>\n?/, '')
      .replaceAll('<p><strong>Text description:', '<p class="description"><strong>Text description:')
      .replace(/<h2>Course sources and references<\/h2>([\s\S]*?)(?=<h2>|$)/,
        '<details><summary>Course sources and references</summary>$1</details>');
    footer = reviewHistory + '<nav class="jump"><a href="#top">Back to top ↑</a></nav>';
  } else if (page !== pages.get('README.md')) {
    navigation += '<a href="' + index + '">Library index</a>';
    footer = reviewHistory;
  }
  return '<!doctype html><html lang="en"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<title>' + escape(page.title) + ' | Nursing Study Hub</title>'
    + '<link rel="stylesheet" href="' + stylesheet + '"></head><body class="reader" id="top">'
    + header + '<main>' + navigation + '</nav>' + markup + footer
    + '</main>' + reviewScriptTag + '<script src="' + script + '"></script></body></html>\n';
}

function indexedLesson(index, url, pages) {
  const target = new URL(url, pathToFileURL(index.from));
  if (target.protocol !== 'file:') return undefined;
  const lesson = pages.get(path.relative(library, fileURLToPath(target)));
  return lesson?.unit ? lesson : undefined;
}

function indexGroups(pages) {
  const indexed = new Set();
  const cross = new Map([...units].map(([id]) => [id, []]));
  const index = pages.get('README.md');
  // A cross-link in an earlier unit must not move a lesson ahead of its prerequisites.
  for (const section of index.content.split(/^## /m).slice(1)) {
    const [primaryPart, alsoPart = ''] = section.split('**Also used here**');
    let sectionUnit;
    for (const match of primaryPart.matchAll(indexRow)) {
      const lesson = indexedLesson(index, match[2], pages);
      if (lesson) {
        indexed.add(lesson);
        sectionUnit ??= lesson.unit;
      }
    }
    if (sectionUnit && alsoPart) {
      const seenCross = new Set();
      for (const match of alsoPart.matchAll(indexRow)) {
        const lesson = indexedLesson(index, match[2], pages);
        if (!lesson) {
          throw new Error('Invalid "Also used here" link "' + match[2] + '" in README.md');
        }
        if (lesson.unit === sectionUnit) {
          throw new Error('Redundant same-unit "Also used here" link "' + match[2] + '" in ' + sectionUnit);
        }
        if (!seenCross.has(lesson)) {
          seenCross.add(lesson);
          cross.get(sectionUnit).push(lesson);
        }
      }
    }
  }

  const missing = [...pages.values()].filter((page) => page.unit && !indexed.has(page));
  if (missing.length) {
    throw new Error('Add these lessons to the master index: ' + missing.map(({ from }) => path.relative(library, from)).join(', '));
  }
  const primary = new Map([...units].map(([id]) => [id, [...indexed].filter((page) => page.unit === id)]));
  return { primary, cross };
}

function lessonList(pages, unit, isUnitSection) {
  const label = units.get(unit);
  const summary = isUnitSection ? 'Lessons' : label;
  const rows = pages.map((page) => {
    const title = escape(page.title);
    const titleAttribute = isUnitSection ? '' : ' data-file-title="' + title + '"';
    return '          <li><a class="resource-link"' + titleAttribute
      + ' data-file-context="Learning Center / ' + escape(label) + '"'
      + ' data-search-terms="' + escape(page.aliases) + '" href="' + href(root, page.to)
      + '">' + title + '</a></li>';
  });
  return '<details><summary>' + summary + ' (' + pages.length + ')</summary>\n'
    + '        <ul class="rows">\n' + rows.join('\n') + '\n        </ul>\n      </details>';
}

function crossUnitList(pages) {
  if (!pages.length) return '';
  const rows = pages.map((page) => {
    const title = escape(page.title);
    const homeLabel = escape(units.get(page.unit));
    return '          <li><a class="resource-link" href="' + href(root, page.to)
      + '">' + title + '</a><span class="file-context">From ' + homeLabel + '</span></li>';
  });
  return '\n      <details class="cross-unit-lessons"><summary>Also used in this unit (' + pages.length + ')</summary>\n'
    + '        <ul class="rows">\n' + rows.join('\n') + '\n        </ul>\n      </details>';
}

function updateHub(original, groups, crossGroups) {
  const count = [...groups.values()].reduce((total, pages) => total + pages.length, 0);
  let hubHtml = replaceOnce(original,
    /(<a\b[^>]* href="#learning-center"[^>]*>[^\n]*?<small>Explore )\d+( lessons<\/small>)/g,
    (_match, before, after) => before + count + after,
    'Learning Center dashboard count');

  hubHtml = updateSection(hubHtml, 'learning-center', (section) => {
    let updated = replaceOnce(section, /(id="lesson-query"[^>]*placeholder="Search all )\d+( lessons")/g,
      (_match, before, after) => before + count + after, 'lesson search placeholder');
    for (const [unit, pages] of groups) {
      const label = units.get(unit).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const list = new RegExp('<details><summary>' + label + ' \\(\\d+\\)</summary>\\s*<ul class="rows">[\\s\\S]*?</details>', 'g');
      updated = replaceOnce(updated, list, () => lessonList(pages, unit, false), unit + ' Learning Center list');
    }
    return updated;
  });

  for (const [unit, pages] of groups) {
    const crossPages = crossGroups.get(unit) ?? [];
    hubHtml = updateSection(hubHtml, unit, (section) => replaceOnce(section,
      /(<div class="panel unit-lessons">)<details><summary>Lessons \(\d+\)<\/summary>[\s\S]*?<\/details>(?:\s*<details class="cross-unit-lessons">[\s\S]*?<\/details>)?(<\/div>)/g,
      (_match, before, after) => before + lessonList(pages, unit, true) + crossUnitList(crossPages) + after,
      unit + ' lesson list'));
  }
  return hubHtml;
}

function writeAtomically(file, contents) {
  mkdirSync(path.dirname(file), { recursive: true });
  const temporary = file + '.' + randomUUID() + '.tmp';
  try {
    writeFileSync(temporary, contents, { flag: 'wx' });
    renameSync(temporary, file);
  } finally {
    rmSync(temporary, { force: true });
  }
}

function main(args) {
  if (args.length && !(args.length === 1 && args[0] === '--check')) {
    throw new Error('Usage: node scripts/rebuild-learning-center.mjs [--check]');
  }
  const check = args.includes('--check');
  const original = read(hub);
  const header = original.match(/<header>[\s\S]*?<\/header>/)?.[0];
  if (!header?.includes('href="#dashboard"')) throw new Error('Missing Hub reader header.');
  for (const file of ['assets/hub.css', 'assets/content-reviews.js', 'assets/theme.js']) {
    if (!existsSync(path.join(root, file))) throw new Error('Missing Hub asset: ' + file);
  }

  const pages = readPages();
  const { primary: groups, cross: crossGroups } = indexGroups(pages);
  const files = [...pages.values()].map((page) => [page.to, renderPage(page, pages, header)]);
  files.push([hub, updateHub(original, groups, crossGroups)]); // Publish the Hub links after the lesson pages exist.
  const changed = files.filter(([file, contents]) => !existsSync(file) || read(file) !== contents);
  const lessonCount = [...groups.values()].reduce((total, unit) => total + unit.length, 0);
  const generated = new Set(files.map(([file]) => file));
  const oldPages = existsSync(output)
    ? readdirSync(output, { recursive: true }).filter((file) => (
      file.endsWith('.html') && !generated.has(path.join(output, file))
    ))
    : [];

  if (check && changed.length) {
    throw new Error(changed.length + ' generated files need a rebuild. Run node scripts/rebuild-learning-center.mjs.');
  }
  if (check && oldPages.length) {
    throw new Error('Older HTML pages with no Markdown source remain in learning-center: ' + oldPages.join(', '));
  }
  if (!check) {
    if (read(hub) !== original || [...pages.values()].some((page) => read(page.from) !== page.content)) {
      throw new Error('The Hub or lesson sources changed during the build. Run the command again.');
    }
    for (const [file, contents] of changed) writeAtomically(file, contents);
  }
  execFileSync('python3', [path.join(root, 'convika/search_catalog.py'), ...args], {stdio:'inherit'});
  console.log(lessonCount + ' lessons and ' + (pages.size - lessonCount) + ' library reference pages verified.'
    + (changed.length ? ' Updated ' + changed.length + ' generated files.' : ' Generated files are up to date.'));
  if (oldPages.length) {
    console.warn('Older HTML pages with no Markdown source remain in learning-center: ' + oldPages.join(', '));
  }
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error('Learning Center build: ' + error.message);
  process.exitCode = 1;
}
