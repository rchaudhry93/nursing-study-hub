// The editable schedule lives in #calendar-schedule in the source dashboard.
const calendarRoute = (() => {
  const byId = id => document.getElementById(id);
  const schedule = JSON.parse(byId('calendar-schedule').textContent);
  const demo = new URLSearchParams(location.search).get('calendar') === 'demo';
  // Times are editorial text at the start of the summary. Keep ranges verbatim.
  const timeText = item => item.summary?.match(/^(?:Due (?:at )?)?(?:all[- ]day|noon|midnight|\d{1,2}:\d{2}[^·]*)/i)?.[0].trim() || '';
  function startMinutes(item) {
    const text = String(item.summary || "").split("·", 1)[0].trim();
    if (/all[- ]day/i.test(text)) return -1;
    if (/midnight/i.test(text)) return 0;
    const match = text.match(/(\d{1,2})(?::(\d{2}))?\s*([ap])\.m\./i);
    if (!match) return /noon/i.test(text) ? 720 : 1440;
    // An explicit start meridiem wins. Infer morning for shared p.m. ranges crossing noon.
    const shared = text.match(/(\d{1,2})(?::(\d{2}))?\s*[–-]\s*(\d{1,2})(?::\d{2})?\s*([ap])\.m\./i);
    if (shared) {
      const start = Number(shared[1]);
      const end = Number(shared[3]);
      const afternoon = /p/i.test(shared[4]);
      const crossesNoon = start >= 7 && start < 12 && (end === 12 || end < start);
      return (start % 12 + (afternoon && !crossesNoon ? 12 : 0)) * 60 + Number(shared[2] || 0);
    }
    return (Number(match[1]) % 12 + (/p/i.test(match[3]) ? 12 : 0)) * 60 + Number(match[2] || 0);
  }
  const records = (demo ? schedule.assignments : schedule.realAssignments)
    .slice().sort((a, b) => a.dueDate.localeCompare(b.dueDate) || startMinutes(a) - startMinutes(b));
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
  const group = item => item.title.match(/\bGroup ([AB])\b/i)?.[1].toUpperCase();
  const groupKey = 'nsh-calendar-lab-group';
  const filters = [];
  let visibleRecords = records;
  function filterGroup(value) {
    visibleRecords = records.filter(item => !group(item) || value === 'all' || group(item) === value);
    for (const select of filters) select.value = value;
  }
  if (!demo && records.some(group)) {
    for (const host of [byId('mini-heading').parentElement, byId('full-month').parentElement]) {
      const select = el('select');
      select.setAttribute('aria-label', 'Lab group');
      for (const value of ['all','A','B']) select.add(new Option(value === 'all' ? 'All groups' : 'Group ' + value, value));
      filters.push(select);
      host.insertBefore(select, host.lastElementChild);
      select.onchange = () => {
        filterGroup(select.value);
        try { localStorage.setItem(groupKey, select.value); } catch {}
        renderMini();
        renderFull();
      };
    }
    try {
      const saved = localStorage.getItem(groupKey);
      if (['A','B'].includes(saved)) filterGroup(saved);
    } catch {}
  }
  const forDay = key => visibleRecords.filter(item => item.dueDate === key);
  const status = demo ? 'Sample deadlines · Demo' : 'Central time';
  let selected = today();
  let preview = today();
  function shiftMonth(key, offset) {
    if (!offset) return today();
    const cursor = date(key.slice(0,7) + '-01');
    cursor.setUTCMonth(cursor.getUTCMonth() + offset);
    return keyOf(cursor);
  }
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
    if (!demo && !item.materials?.length) {
      const note = el('p', 'No files attached. Check D2L or ');
      note.append(link('Course documents', '#course-documents'), '.');
      panel.append(note);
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
  function eventLink(item) {
    const anchor = detailLink(item, 'cal-event');
    // Allow long compound titles to wrap at a slash before splitting a word.
    if (item.title.includes('/')) {
      const [first, ...rest] = item.title.split('/');
      anchor.replaceChildren(first);
      for (const part of rest) anchor.append('/', el('wbr'), part);
    }
    const time = timeText(item);
    if (time) anchor.prepend(el('span', time, 'cal-time'));
    anchor.setAttribute('aria-label', [fullDate(item.dueDate), time, item.title].filter(Boolean).join(', '));
    return anchor;
  }
  const monthAgenda = el('div', undefined, 'month-agenda');
  byId('mini-grid').after(monthAgenda);
  function renderGrid(grid, key, mini) {
    if (mini) monthAgenda.replaceChildren();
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
      const count = items.length + (items.length === 1 ? ' item' : ' items');
      control.setAttribute('aria-label', fullDate(day) + ', ' + count + (mini && items.length ? ', open day agenda' : ''));
      if (day === today()) control.setAttribute('aria-current', 'date');
      if (!mini) {
        control.setAttribute('aria-pressed', day === selected);
        control.tabIndex = day === selected ? 0 : -1;
        if (day === selected) control.setAttribute('aria-describedby', 'calendar-help');
      }
      if (items.length) control.append(el('span', String(items.length), 'cal-count'));
      cell.append(control);
      for (const item of items.slice(0,2)) cell.append(eventLink(item));
      if (items.length > 2) {
        const text = '+' + (items.length - 2) + ' more';
        const more = el(mini ? 'summary' : 'button', text, 'cal-more');
        more.setAttribute('aria-label', text + ' on ' + fullDate(day) + (mini ? '' : ', show all'));
        if (mini) {
          const details = el('details');
          details.append(more, ...items.slice(2).map(eventLink));
          cell.append(details);
        } else {
          more.dataset.date = day;
          cell.append(more);
        }
      }
      if (mini && items.length) {
        const row = el('div', undefined, 'month-agenda-day');
        const dateLink = link(format(day, {weekday:'short'}), '#assignment-calendar');
        dateLink.append(el('strong', shortDate(day)));
        dateLink.dataset.date = day;
        dateLink.setAttribute('aria-label', 'Open day agenda for ' + fullDate(day));
        const events = el('div');
        events.append(...items.map(eventLink));
        row.append(dateLink, events);
        monthAgenda.append(row);
      }
      grid.append(cell);
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
  }
  function renderPreview() {
    const total = visibleRecords.filter(item => item.dueDate.startsWith(preview.slice(0,7))).length;
    byId('calendar-open').dataset.date = preview;
    byId('mini-month').replaceChildren(el('h3', monthName(preview)));
    byId('calendar-open').setAttribute('aria-label', 'View full calendar for ' + monthName(preview));
    renderGrid(byId('mini-grid'), preview, true);
    if (total) monthAgenda.prepend(el('h3', format(preview, {month:'long'}) + ' agenda'));
    byId('month-note').textContent = total
      ? total + (total === 1 ? ' item' : ' items') + ' · Open a marked date for details.'
      : 'No items scheduled this month.';
  }
  document.querySelector('.month-preview').addEventListener('click', event => {
    const button = event.target.closest('[data-month]');
    if (!button) return;
    preview = shiftMonth(preview, Number(button.dataset.month));
    renderPreview();
  });
  function renderMini() {
    renderPreview();
    const now = today();
    const end = date(now);
    end.setUTCDate(end.getUTCDate() + 6 - end.getUTCDay());
    const last = keyOf(end);
    const upcoming = visibleRecords.filter(item => item.dueDate >= now);
    const week = upcoming.filter(item => item.dueDate <= last);
    const box = byId('mini-upcoming');
    box.replaceChildren(el('h3', 'This week'), el('p', 'Today ' + shortDate(now) +
      (last === now ? '' : ' – Sat ' + shortDate(last)) + ' · Central time', 'cal-status'));
    if (demo) box.prepend(el('p', status, 'cal-status'));
    if (!week.length) {
      box.append(el('p', upcoming.length ? 'Nothing left this week.' : 'No upcoming calendar items. Check D2L for current dates.'));
      if (upcoming.length) box.append(el('h3', 'Coming up'));
    }
    let list = el('ul');
    box.append(list);
    const items = week.length ? week : upcoming.slice(0,3);
    for (const [index, item] of items.entries()) {
      if (index === 3) {
        const more = el('details');
        more.append(el('summary', 'Show ' + (items.length - index) + ' more this week'));
        box.append(more);
        list = el('ul');
        more.append(list);
      }
      const row = el('li');
      const anchor = link(undefined, '#' + item.id);
      const when = el('time', item.dueDate === now ? 'Today' : format(item.dueDate, {weekday:'short'}));
      when.dateTime = item.dueDate;
      when.append(el('strong', shortDate(item.dueDate)));
      const label = el('span', item.title);
      label.append(el('small', [item.kind, timeText(item)].filter(Boolean).join(' · '), 'cal-status'));
      anchor.append(when, label);
      row.append(anchor);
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
  byId('full-grid').addEventListener('keydown', event => {
    const step = {ArrowRight:1, ArrowLeft:-1, ArrowUp:-7, ArrowDown:7}[event.key];
    if (!step || !event.target.matches('.cal-date') || event.altKey || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    const cursor = date(event.target.dataset.date);
    cursor.setUTCDate(cursor.getUTCDate() + step);
    selected = keyOf(cursor);
    saveSelection();
    byId('full-grid').querySelector('[aria-pressed=true]').focus();
  });
  byId('assignment-calendar').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.date) {
      selected = button.dataset.date;
      saveSelection();
      if (button.classList.contains('cal-more')) byId('day-agenda').querySelector('a').focus();
      else byId('full-grid').querySelector('[aria-pressed=true]').focus({preventScroll:true});
    } else if (button.hasAttribute('data-month')) {
      selected = shiftMonth(selected, Number(button.dataset.month));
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
      nextState = {fromCalendar:a.closest('.cal-day')?.querySelector('.cal-date').dataset.date || selected};
    } else if (a.closest('#d2l-lab-quiz, #d2l-lab-quiz-preview') && state?.fromCalendar) {
      nextState = {fromCalendar:state.fromCalendar};
    } else nextState = null;
  });
  let lastDate = today();
  function refreshDate() {
    const now = today();
    if (lastDate === now) return;
    const follow = selected === lastDate;
    if (preview === lastDate) preview = now;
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
