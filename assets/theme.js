const themeToggle = document.querySelector('.theme');
function applyTheme(light) {
  document.documentElement.classList.toggle('light', light);
  themeToggle.setAttribute('aria-label', light ? 'Use dark theme' : 'Use light theme');
  themeToggle.setAttribute('aria-pressed', String(light));
}
try { applyTheme(localStorage.getItem('n1-light') === 'yes'); } catch { applyTheme(false); }
themeToggle.addEventListener('click', () => {
  const light = !document.documentElement.classList.contains('light');
  applyTheme(light);
  try { localStorage.setItem('n1-light', light ? 'yes' : 'no'); } catch {}
});

document.querySelectorAll('.skip-link').forEach(link => {
  link.addEventListener('click', event => {
    const target = document.querySelector(link.getAttribute('href') || '');
    if (!target) return;
    event.preventDefault();
    target.focus();
  });
});

// Use local scrolling so section jumps never replace the Hub's route.
for (const reader of document.querySelectorAll('.reader main, .library-reader')) {
  if (!reader.querySelector('nav[aria-label="Lesson navigation"]')) continue;
  const headings = [...reader.querySelectorAll('h2, h3')];
  const findHeading = pattern => headings.find(h => pattern.test(h.textContent.trim()));
  const tools = document.createElement('nav');
  tools.className = 'lesson-tools';
  tools.setAttribute('aria-label', 'Jump within this lesson');
  const jumps = [
    ['Worked example', findHeading(/^worked example\b/i)],
    ['Self-check', findHeading(/^self[- ]check\b/i)],
    ['Key terms', findHeading(/^key terms at a glance$/i)],
    ['Related lessons', findHeading(/^related lessons\b/i)],
  ];
  for (const [label, target] of jumps) {
    if (!target) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.onclick = () => {
      target.tabIndex = -1;
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'start'});
    };
    tools.append(button);
  }
  if (tools.childElementCount) reader.querySelector('h1').after(tools);
}

// Standalone lessons can be opened directly or reached from another lesson.
if (document.querySelector('.reader main nav[aria-label="Lesson navigation"]')) {
  const lessonPath = location.pathname.match(/\/(learning-center\/[^/]+\/[^/]+\.html)$/)?.[1];
  if (lessonPath) window.addEventListener('pageshow', () => {
    try { localStorage.setItem('hub-lesson', lessonPath); } catch {}
  });
}


// Preserve explicit return-to-results navigation when a local lesson page is opened from Diagnostic Assessment.
try {
  const params = new URLSearchParams(location.search);
  const returnId = params.get('returnResult') || '';
  if (/^[A-Za-z0-9_-]{1,80}$/.test(returnId)) {
    const readerMain = document.querySelector('.reader main');
    const nav = readerMain && readerMain.querySelector('nav');
    const hubLink = document.querySelector('header .brand[href*="Nursing_Study_Hub_Layout_Revised.html"]');
    if (nav && hubLink) {
      const baseHubHref = hubLink.getAttribute('href').split('#')[0];
      const back = document.createElement('a');
      back.href = baseHubHref + '#diagnostic-assessment?result=' + encodeURIComponent(returnId);
      back.textContent = '← Return to diagnostic results';
      back.style.fontWeight = '700';
      nav.prepend(back);
    }
  }
} catch {}

// Link by heading text so reordering a lesson keeps section links valid.
function focusSection(reader, title) {
  if (!title) return;
  const heading = [...reader.querySelectorAll('h2')].find(h => h.textContent.trim() === title);
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus({preventScroll:true});
  heading.scrollIntoView({block:'start'});
}
if (document.querySelector('.reader main')) {
  const jump = () => focusSection(document.querySelector('.reader main'),
    new URLSearchParams(location.hash.slice(1)).get('section'));
  window.addEventListener('hashchange', jump);
  jump();
}
