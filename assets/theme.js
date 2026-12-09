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
