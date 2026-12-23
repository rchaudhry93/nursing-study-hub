#!/usr/bin/env node
/**
 * Compile a staged pilot Markdown lesson into standalone HTML using the repo's
 * vendored Marked parser (scripts/vendor/marked-17.0.5.mjs) and the exact same
 * structural lint & disclosure transforms as scripts/rebuild-learning-center.mjs.
 * Never touches N1 Learning Library/ or learning-center/.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked } from '../../scripts/vendor/marked-17.0.5.mjs';

const [, , mdPathArg, htmlOutArg, cssHrefArg] = process.argv;
if (!mdPathArg || !htmlOutArg) {
  console.error('Usage: node build_lesson_html.mjs <lesson.md> <out.html> [css-href]');
  process.exit(2);
}

const mdPath = path.resolve(mdPathArg);
const htmlOut = path.resolve(htmlOutArg);
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const cssHref = cssHrefArg || path.relative(path.dirname(htmlOut), path.join(repoRoot, 'assets/hub.css')).split(path.sep).join('/');

const content = readFileSync(mdPath, 'utf8').replace(/\r\n/g, '\n');

// Apply rebuild-learning-center.mjs lint invariants
const title = content.match(/^# (.+)$/m)?.[1];
const aliases = content.match(/^\*\*Search terms:\*\* (.+)$/m)?.[1];
if (!title) throw new Error('Missing # Title heading in ' + mdPath);
if (!aliases) throw new Error('Missing **Search terms:** line in ' + mdPath);
if (!/^## Self-check$/m.test(content)) throw new Error('Missing "## Self-check" section');
if (!/^### Show the reasoning$/m.test(content)) throw new Error('Missing "### Show the reasoning" disclosure');
if (!/^#{2,3} Worked example\b/im.test(content)) throw new Error('Missing "Worked example" heading');

const parser = new Marked({
  gfm: true,
  breaks: false,
  renderer: {
    html(token) {
      throw new Error('Raw HTML is not allowed in lesson Markdown: ' + token.raw.trim().slice(0, 80));
    },
    link({ href: url, tokens }) {
      const text = this.parser.parseInline(tokens);
      if (url && !/^https?:|^mailto:|^#/.test(url)) {
        const resolved = path.resolve(path.dirname(mdPath), decodeURIComponent(url.split('#')[0]));
        if (!existsSync(resolved)) {
          throw new Error('Broken local link in pilot lesson: ' + url + ' -> ' + resolved);
        }
      }
      return `<a href="${url}">${text}</a>`;
    }
  }
});

let markup = parser.parse(content)
  .replace(/<h3>Show the reasoning<\/h3>([\s\S]*?)(?=<h[123]>|$)/g,
    '<details class="reasoning"><summary>Show the reasoning</summary>$1</details>')
  .replaceAll('<table>', '<div class="table-wrap" tabindex="0"><table>')
  .replaceAll('</table>', '</table></div>')
  .replace(/<p><strong>Search terms:<\/strong> [\s\S]*?<\/p>\n?/, '')
  .replace(/<h2>Course sources and references<\/h2>([\s\S]*?)(?=<h2>|$)/,
    '<details><summary>Course sources and references</summary>$1</details>');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const htmlDoc =
  '<!doctype html><html lang="en"><head><meta charset="utf-8">'
  + '<meta name="viewport" content="width=device-width,initial-scale=1">'
  + '<title>' + esc(title) + ' | Nursing Study Hub (Pilot)</title>'
  + '<link rel="stylesheet" href="' + esc(cssHref) + '">'
  + '<style>@media print{body{background:#fff;color:#111}.reader main{max-width:none;width:100%;padding:0}details{display:block}details>*{display:block}}</style>'
  + '</head><body class="reader" id="top"><main>'
  + '<nav aria-label="Pilot lesson navigation"><span>Synthetic Pilot · Isolated from N1 Library</span></nav>'
  + markup
  + '</main></body></html>\n';

mkdirSync(path.dirname(htmlOut), { recursive: true });
writeFileSync(htmlOut, htmlDoc, 'utf8');
console.log(JSON.stringify({ ok: true, title, htmlOut, bytes: Buffer.byteLength(htmlDoc, 'utf8') }));
