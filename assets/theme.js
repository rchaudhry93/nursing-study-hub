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

// Use local scrolling so section jumps never replace the Hub's route.
for (const reader of document.querySelectorAll('.reader main, .library-reader')) {
  const check = reader.querySelector('.check');
  if (!check) continue;
  const tools = document.createElement('nav');
  tools.className = 'lesson-tools';
  tools.setAttribute('aria-label', 'Jump within this lesson');
  const example = [...reader.querySelectorAll('h2')].find(h => h.textContent.trim() === 'Worked example');
  for (const [label, target] of [['Worked example', example], ['Self-check', check], ['Related lessons', [...reader.querySelectorAll('h2')].find(h => h.textContent === 'Related lessons')]]) {
    if (!target) continue;
    const button = document.createElement('button');
    button.textContent = label;
    button.onclick = () => {
      target.tabIndex = -1;
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'start'});
    };
    tools.append(button);
  }
  reader.querySelector('h1').after(tools);
}
