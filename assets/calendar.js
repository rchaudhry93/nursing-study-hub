// The editable schedule lives in #calendar-schedule in the source dashboard.
const calendarRoute = (() => {
  const byId = id => document.getElementById(id);
  const schedule = JSON.parse(byId('calendar-schedule').textContent);
  const demo = new URLSearchParams(location.search).get('calendar') === 'demo';
  const LAB_GROUP_KEY = 'nsh-calendar-lab-group';
  function startMinutes(item) {
    const s = String(item.summary || '');
    if (/\ball[- ]day\b/i.test(s)) return -1;
    const range = s.match(/\b(\d{1,2})(?::(\d{2}))?\s*(a\.m\.|p\.m\.)?\s*[–-]\s*(\d{1,2})(?::(\d{2}))?\s*(a\.m\.|p\.m\.)/i);
    if (range) {
      let h = Number(range[1]);
      const mins = Number(range[2] || 0);
      const startMer = range[3]?.toLowerCase() || '';
      const endH = Number(range[4]);
      const endMer = range[6].toLowerCase();
      let meridiem = startMer || endMer;
      if (!startMer && endMer === 'p.m.' && (endH === 12 || (h >= 7 && h <= 11 && endH < h))) {
        meridiem = 'a.m.';
      }
      if (meridiem === 'p.m.' && h < 12) h += 12;
      if (meridiem === 'a.m.' && h === 12) h = 0;
      return h * 60 + mins;
    }
    const explicit = s.match(/\b(\d{1,2})(?::(\d{2}))?\s*(a\.m\.|p\.m\.)/i);
    if (explicit) {
      let h = Number(explicit[1]);
      const mins = Number(explicit[2] || 0);
      const meridiem = explicit[3].toLowerCase();
      if (meridiem === 'p.m.' && h < 12) h += 12;
      if (meridiem === 'a.m.' && h === 12) h = 0;
      return h * 60 + mins;
    }
    if (/\bnoon\b/i.test(s)) return 12 * 60;
    return 24 * 60;
  }
  function eventMeta(item) {
    const s = String(item.summary || '').trim();
    if (!s) return '';
    const first = (s.match(/^(?:a\.m\.|p\.m\.|[^.])+/i)?.[0] || '').trim().replace(/\.$/, '');
    return /\b(?:a\.m\.|p\.m\.|noon|midnight|all[- ]day|HPB|due)\b/i.test(first) ? first : '';
  }
  function labGroupOf(item) {
    const text = String(item.title || '') + ' ' + String(item.summary || '');
    const m = text.match(/\bGroup\s+([AB])\b/i);
    return m ? m[1].toUpperCase() : null;
  }
  const allRecords = (demo ? schedule.assignments : schedule.realAssignments)
    .slice().sort((a, b) => a.dueDate.localeCompare(b.dueDate) || startMinutes(a) - startMinutes(b));
  const hasLabGroups = !demo && allRecords.some(item => labGroupOf(item) !== null);
  let labGroup = 'all';
  if (hasLabGroups) {
    try {
      const saved = localStorage.getItem(LAB_GROUP_KEY);
      if (saved === 'A' || saved === 'B') labGroup = saved;
    } catch {}
  }
  const activeRecords = () => labGroup === 'all'
    ? allRecords
    : allRecords.filter(item => {
        const g = labGroupOf(item);
        return !g || g === labGroup;
      });
  const central = new Intl.DateTimeFormat('sv-SE', {
    timeZone: schedule.timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
  });
  const today = () => demo ? schedule.previewToday : central.format(new Date());
  const date = key => new Date(key + 'T00:00:00Z');
  const keyOf = value => value.toISOString().slice(0, 10);
  const format = (key, options) => date(key).toLocaleDateString('en-US', {timeZone:'UTC', ...options});
  const fullDate = key => format(key, {dateStyle:'full'});
  const monthName = key => format(key, {month:'long', year:'numeric'});
  const shortDate = key => format(key, {month:'short', day:'numeric'});
  const forDay = key => activeRecords().filter(item => item.dueDate === key);
  const status = demo ? 'Sample deadlines · Demo' : 'Central time';
  let selected = today();
  let miniMonth = today().slice(0, 7) + '-01';
  let nextState;
  let fallbackState = null;
  let useFallbackState = false;
  function readHistoryState() {
    if (useFallbackState) return fallbackState;
    try { return history.state; } catch { return fallbackState; }
  }
  function mergeHistoryState(patch) {
    const merged = {...(readHistoryState() || {}), ...patch};
    try {
      history.replaceState(merged, '');
      useFallbackState = false;
      fallbackState = null;
    } catch {
      useFallbackState = true;
      fallbackState = merged;
    }
  }
  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function link(text, href, className) {
    const node = el('a', text, className);
    node.setAttribute('href', href);
    return node;
  }
  const detailLink = (item, className) => link(item.title, '#' + item.id, className);
  function groupFilterNode(scope) {
    if (!hasLabGroups) return null;
    const bar = el('div', undefined, 'cal-group-filter');
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Filter by lab group');
    bar.append(el('span', 'Lab group:'));
    for (const [val, label] of [['all', 'All'], ['A', 'Group A'], ['B', 'Group B']]) {
      const btn = el('button', label);
      btn.type = 'button';
      btn.dataset.labGroup = val;
      btn.dataset.groupScope = scope;
      btn.setAttribute('aria-pressed', String(labGroup === val));
      bar.append(btn);
    }
    return bar;
  }
  function setLabGroup(nextGroup, scope) {
    if (!hasLabGroups || !['all', 'A', 'B'].includes(nextGroup)) return;
    labGroup = nextGroup;
    try { localStorage.setItem(LAB_GROUP_KEY, labGroup); } catch {}
    renderMini();
    if (location.hash === '#assignment-calendar') renderFull();
    const host = scope === 'full' ? byId('full-month') : byId('mini-month');
    host?.querySelector('button[data-lab-group="' + labGroup + '"]')?.focus({preventScroll:true});
  }
  for (const item of allRecords) {
    const page = el('section', undefined, 'wrap subpage calendar-detail');
    page.id = item.id;
    page.hidden = true;
    const heading = el('h1', item.title);
    heading.tabIndex = -1;
    const panel = el('div', undefined, 'panel');
    panel.append(el('p', demo ? 'Sample deadline · Demo' : item.event ? 'Class calendar' : 'Assignment deadline', 'cal-status'),
      el('h2', (item.event ? '' : 'Due ') + fullDate(item.dueDate)), el('p', item.course + ' · ' + item.kind), el('p', item.summary));
    if (item.materials?.length) {
      const files = el('ul');
      for (const file of item.materials) {
        const anchor = link(file.label, file.url || file.path);
        if (file.url) { anchor.target = '_blank'; anchor.rel = 'noopener'; }
        else anchor.download = '';
        const row = el('li');
        row.append(anchor);
        files.append(row);
      }
      panel.append(el('h2', 'Instructions and files'), files);
    } else if (!item.sampleQuizDestination) {
      const fallback = el('p', 'No course files are attached to this calendar item yet. Check D2L for current handouts and announcements, or open ', 'cal-fallback');
      fallback.append(link('Course documents', '#course-documents'), '.');
      panel.append(fallback);
    }
    if (item.sampleQuizDestination) {
      const quiz = item.sampleQuizDestination;
      const p = el('p');
      p.append(link(quiz.label, quiz.href), ' ' + quiz.note);
      panel.append(p);
    }
    page.append(heading, panel);
    document.querySelector('main').append(page);
  }
  if (demo) {
    byId('quiz-preview-return').append(link('Return to D2L lab quiz', '#d2l-lab-quiz'));
  } else {
    byId('d2l-lab-quiz-preview').remove();
  }
  function renderGrid(grid, key, mini) {
    grid.replaceChildren(...['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(day => el('span', day, 'cal-weekday')));
    const cursor = date(key.slice(0,7) + '-01');
    const month = cursor.getUTCMonth();
    const offset = cursor.getUTCDay();
    while (cursor.getUTCMonth() === month) {
      const day = keyOf(cursor);
      const items = forDay(day);
      const cell = el('div', undefined, 'cal-day');
      if (cursor.getUTCDate() === 1) cell.style.gridColumnStart = offset + 1;
      const label = String(cursor.getUTCDate());
      const control = mini && items.length ? link(label, '#assignment-calendar') : el(mini ? 'span' : 'button', label);
      control.dataset.date = day;
      control.className = 'cal-date' + (items.length ? ' has-due' : '');
      control.setAttribute('aria-label', fullDate(day) + (items.length ? ', ' + items.length + (demo ? ' due' : ' items') : ''));
      if (day === today()) control.setAttribute('aria-current', 'date');
      if (!mini) {
        control.setAttribute('aria-pressed', day === selected);
        if (items.length) control.append(el('span', items.length + (demo ? ' due' : ' items'), 'cal-count'));
      }
      cell.append(control);
      if (!mini) for (const item of items) cell.append(detailLink(item, 'cal-event'));
      grid.append(cell);
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
  }
  function renderMini() {
    const now = today();
    const bar = el('div', undefined, 'mini-month-bar');
    const nav = el('div', undefined, 'mini-month-nav');
    const prev = el('button', '‹');
    prev.type = 'button';
    prev.dataset.miniMonth = '-1';
    prev.setAttribute('aria-label', 'Previous month on dashboard calendar');
    const next = el('button', '›');
    next.type = 'button';
    next.dataset.miniMonth = '1';
    next.setAttribute('aria-label', 'Next month on dashboard calendar');
    nav.append(prev, next);
    bar.append(el('h3', monthName(miniMonth)), nav);
    const headerNodes = [el('p', status + ' · Today ' + shortDate(now), 'cal-status'), bar];
    const filterBar = groupFilterNode('mini');
    if (filterBar) headerNodes.push(filterBar);
    byId('mini-month').replaceChildren(...headerNodes);
    renderGrid(byId('mini-grid'), miniMonth, true);
    const upcoming = activeRecords().filter(item => item.dueDate >= now).slice(0, 9);
    const box = byId('mini-upcoming');
    box.replaceChildren();
    if (!upcoming.length) {
      box.append(el('p', 'No upcoming calendar items. Check D2L for current dates.'));
      return;
    }
    const list = el('ul');
    box.append(el('h3', demo ? 'Next deadline' : 'Coming up'), list);
    for (const [index, item] of upcoming.entries()) {
      const row = el('li');
      const main = el('div', undefined, 'cal-upcoming-main');
      main.append(detailLink(item));
      const meta = eventMeta(item);
      if (meta) main.append(el('span', meta, 'cal-meta'));
      const time = el('time', (item.dueDate === now ? 'Today · ' : '') + shortDate(item.dueDate));
      time.dateTime = item.dueDate;
      if (index === 1) {
        const following = el('li', 'Also upcoming', 'cal-following');
        list.append(following);
      }
      row.append(main, time);
      list.append(row);
    }
  }
  function renderFull() {
    const fullHeader = [el('p', status + ' · Today ' + shortDate(today()), 'cal-status'), el('h2', monthName(selected))];
    const filterBar = groupFilterNode('full');
    if (filterBar) fullHeader.push(filterBar);
    byId('full-month').replaceChildren(...fullHeader);
    renderGrid(byId('full-grid'), selected, false);
    const agenda = byId('day-agenda');
    agenda.replaceChildren(el('h2', fullDate(selected)));
    const items = forDay(selected);
    if (!items.length) agenda.append(el('p',demo ? 'No assignments due' : 'No calendar items'));
    for (const item of items) {
      const article = el('article');
      const heading = el('h3');
      heading.append(detailLink(item));
      article.append(heading, el('p', item.course + ' · ' + item.kind, 'cal-status'), el('p', item.summary));
      agenda.append(article);
    }
  }
  function saveSelection() {
    mergeHistoryState({calendarDay:selected});
    renderFull();
  }
  byId('mini-month').addEventListener('click', event => {
    const groupBtn = event.target.closest('button[data-lab-group]');
    if (groupBtn) {
      setLabGroup(groupBtn.dataset.labGroup, 'mini');
      return;
    }
    const button = event.target.closest('button[data-mini-month]');
    if (!button) return;
    const offset = Number(button.dataset.miniMonth);
    const cursor = date(miniMonth);
    cursor.setUTCMonth(cursor.getUTCMonth() + offset);
    miniMonth = keyOf(cursor);
    renderMini();
    byId('mini-month').querySelector('button[data-mini-month="' + offset + '"]')?.focus({preventScroll:true});
  });
  byId('assignment-calendar').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.labGroup) {
      setLabGroup(button.dataset.labGroup, 'full');
    } else if (button.dataset.date) {
      selected = button.dataset.date;
      saveSelection();
      byId('full-grid').querySelector('[aria-pressed=true]').focus({preventScroll:true});
    } else if (button.hasAttribute('data-month')) {
      const offset = Number(button.dataset.month);
      const cursor = date(selected.slice(0,7) + '-01');
      cursor.setUTCMonth(cursor.getUTCMonth() + offset);
      selected = offset ? keyOf(cursor) : today();
      saveSelection();
    }
  });
  document.addEventListener('click', event => {
    const a = event.target.closest('a');
    if (!a || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const hash = a.getAttribute('href');
    const state = readHistoryState();
    if (hash === '#assignment-calendar') {
      nextState = {calendarDay:a.dataset.date || state?.fromCalendar || today()};
    } else if (a.closest('#assignment-calendar')) {
      nextState = {fromCalendar:selected};
    } else if (a.closest('#d2l-lab-quiz, #d2l-lab-quiz-preview') && state?.fromCalendar) {
      nextState = {fromCalendar:state.fromCalendar};
    } else nextState = null;
  });
  let lastDate = today();
  function refreshDate() {
    const now = today();
    if (lastDate === now) return;
    const follow = selected === lastDate;
    const followMini = miniMonth.slice(0, 7) === lastDate.slice(0, 7);
    lastDate = now;
    if (followMini) miniMonth = now.slice(0, 7) + '-01';
    renderMini();
    if (location.hash === '#assignment-calendar') {
      if (follow) selected = now;
      saveSelection();
    }
  }
  if (!demo) {
    setInterval(refreshDate, 1000);
    document.addEventListener('visibilitychange', refreshDate);
  }
  renderMini();
  return function route(page, back) {
    if (nextState) mergeHistoryState(nextState);
    else if (useFallbackState) fallbackState = null;
    nextState = null;
    const state = readHistoryState();
    if (page?.id === 'assignment-calendar') {
      selected = state?.calendarDay || today();
      renderFull();
    } else if (page?.classList.contains('calendar-detail') && state?.fromCalendar) {
      back.href = '#assignment-calendar';
      back.textContent = '← Assignment calendar';
    }
  };
})();
