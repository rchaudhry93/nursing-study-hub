// The editable schedule lives in #calendar-schedule in the source dashboard.
const calendarRoute = (() => {
  const byId = id => document.getElementById(id);
  const schedule = JSON.parse(byId('calendar-schedule').textContent);
  const demo = new URLSearchParams(location.search).get('calendar') === 'demo';
  const records = (demo ? schedule.assignments : schedule.realAssignments)
    .slice().sort((a, b) => a.dueDate.localeCompare(b.dueDate));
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
  const forDay = key => records.filter(item => item.dueDate === key);
  const status = demo ? 'Sample deadlines · Demo' : 'Central time';
  let selected = today();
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
  for (const item of records) {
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
    byId('mini-month').replaceChildren(el('p', status + ' · Today ' + shortDate(today()), 'cal-status'), el('h3', monthName(now)));
    renderGrid(byId('mini-grid'), now, true);
    const upcoming = records.filter(item => item.dueDate >= now).slice(0, 4);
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
      const time = el('time', (item.dueDate === now ? 'Today · ' : '') + shortDate(item.dueDate));
      time.dateTime = item.dueDate;
      if (index === 1) {
        const following = el('li', 'Also upcoming', 'cal-following');
        list.append(following);
      }
      row.append(detailLink(item), time);
      list.append(row);
    }
  }
  function renderFull() {
    byId('full-month').replaceChildren(el('p', status + ' · Today ' + shortDate(today()), 'cal-status'), el('h2', monthName(selected)));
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
  byId('assignment-calendar').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.date) {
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
    lastDate = now;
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
