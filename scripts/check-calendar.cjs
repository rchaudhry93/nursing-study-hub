// Run from project/. Set CHROME_BIN to use a local Chromium executable.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const fixture = require('../fixtures/calendar-demo.json');
const links = require('../convika/drive-links.json');
const source = 'Nursing_Study_Hub_Layout_Revised.html';
const portable = 'convika/Nursing Study Hub.html';
const due = fixture.assignments;
const evidence = process.env.CALENDAR_EVIDENCE;
const day = key => '#full-grid button.cal-date[data-date="' + key + '"]';
async function localContext(browser, url, options) {
  const context = await browser.newContext({...options,serviceWorkers:'block'});
  const origin = new URL(url).origin;
  await context.route(/^https?:/, route => new URL(route.request().url()).origin === origin
    ? route.continue() : route.abort());
  return context;
}
async function shot(locator, name) {
  if (evidence) await locator.screenshot({path:path.join(evidence, name + '.png')});
}
async function visible(p, selector) { await p.locator(selector).waitFor({state:'visible'}); }
async function fits(p) {
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'horizontal overflow');
}
async function walk(browser, url, built, capture) {
  const ctx = await localContext(browser,url,{viewport:{width:1280,height:940},hasTouch:true});
  const p = await ctx.newPage();
  p.setDefaultTimeout(4000);
  const errors = [];
  const verifiedDownloads = new Set();
  const diskDownloadAborts = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', msg => {if(msg.type()==='error') errors.push(msg.text());});
  p.on('requestfailed', req => {
    const reason = req.failure()?.errorText;
    if (req.url().startsWith('file:') && reason === 'net::ERR_ABORTED') {
      diskDownloadAborts.push(req.url());
    } else {
      errors.push('Failed ' + req.url() + ' (' + reason + ')');
    }
  });
  p.on('request', req => {if (/^https?:/.test(req.url()) && !req.url().startsWith('http://127.0.0.1:')) errors.push(req.url());});
  const dash = url + '?calendar=demo#dashboard';
  await p.goto(dash);
  assert.deepEqual(await p.locator('#mini-upcoming a > span').evaluateAll(ns=>ns.map(n=>n.firstChild.data)), due.map(x=>x.title));
  assert.match(await p.locator('#mini-upcoming').innerText(), /Nothing left this week.*Coming up/s);
  assert.match(await p.locator('.calendar-mini').innerText(), /Sample deadlines.*December 2026/s);
  for (const [i, item] of due.entries()) {
    await visible(p, "#dashboard");
    const mark = p.locator('#mini-grid a[data-date="'+item.dueDate+'"]');
    const columns = await p.locator('#mini-grid .cal-weekday').evaluateAll(ns=>ns.map(n=>n.offsetLeft));
    assert(Math.abs(await mark.evaluate(n=>n.parentNode.offsetLeft)-columns[2*i]) <= 1);
    await p.locator('#mini-upcoming').getByText(item.title).click();
    const detail = p.locator('#'+item.id);
    await visible(p, '#'+item.id);
    assert.equal(await detail.locator('h1').innerText(), item.title);
    assert.match(await detail.innerText(), /Sample deadline/);
    assert((await detail.innerText()).includes(item.summary));
    assert((await detail.innerText()).includes('December '+Number(item.dueDate.slice(-2))+', 2026'));
    for (const file of item.materials) {
      const a = detail.getByText(file.label, {exact:true});
      if (built) assert.equal(await a.getAttribute('href'),links[file.path]);
      else {
        const download = p.waitForEvent('download');
        await a.click();
        const downloaded = await download;
        assert.deepEqual(await fs.readFile(await downloaded.path()),await fs.readFile(file.path));
        verifiedDownloads.add(downloaded.url());
      }
    }
    if (item.sampleQuizDestination) {
      assert((await detail.innerText()).includes(item.sampleQuizDestination.note));
      await detail.getByText('Open quiz in D2L').click();
      await visible(p,'#d2l-lab-quiz-preview');
      assert.match(await p.locator('#d2l-lab-quiz-preview').innerText(), /open the lab quiz page in D2L/);
      await p.getByText('Return to D2L lab quiz').click();
    }
    if (capture && i===0) await shot(p,'desktop-elder');
    await visible(p, '#'+item.id);
    assert.equal(await p.locator('#header-back').getAttribute('href'),'#dashboard');
    await p.locator('#header-back').click();
  }
  await visible(p, "#dashboard");
  const width = await p.locator('.calendar-mini').evaluate(n=>[n.offsetWidth,n.closest('#dashboard').offsetWidth]);
  assert(width[0] === width[1]);
  if (capture) {
    await shot(p,'desktop-dashboard');
    await shot(p.locator('.calendar-mini'),'desktop-mini');
  }
  await p.getByText('View full calendar').click();
  await visible(p,'#assignment-calendar');
  assert.equal(await p.locator(':focus').innerText(),'Assignment calendar');
  assert.match(await p.locator('#day-agenda').innerText(),/December 11, 2026/);
  for (const item of due) {
    await p.locator(day(item.dueDate)).click();
    await p.locator('#full-grid').getByText(item.title).click();
    await visible(p,'#'+item.id);
    await p.goBack();
    await visible(p,'#assignment-calendar');
    assert.equal(await p.locator('#day-agenda a').innerText(), item.title);
    await p.locator('#day-agenda a').press('Enter');
    await visible(p,'#'+item.id);
    await p.locator('#header-back').click();
    await visible(p,'#assignment-calendar');
    assert.equal(await p.locator('#day-agenda a').innerText(), item.title);
  }
  await p.getByText('Next month',{exact:true}).press('Enter');
  await p.locator(day('2027-01-05')).press('Enter');
  assert.match(await p.locator('#day-agenda').innerText(), /January 5, 2027.*No assignments due/s);
  await p.getByText('Previous month',{exact:true}).press('Enter');
  await p.getByRole('button',{name:'Today',exact:true}).press('Enter');
  assert.match(await p.locator('#day-agenda').innerText(),/December 11/);
  await p.getByText('Next month',{exact:true}).click();
  await p.locator('#header-back').click();
  assert.match(await p.locator('#mini-month').innerText(),/December 2026/);
  await p.locator('#mini-grid a[data-date="2026-12-15"]').click();
  await visible(p,'#assignment-calendar');
  assert.equal(await p.locator('#day-agenda a').innerText(),due[1].title);
  const selectedVisible = () => p.locator('#full-grid [aria-pressed=true]').evaluate(button => {
    const style = getComputedStyle(button);
    return style.color !== style.backgroundColor;
  });
  assert(await selectedVisible());
  if(capture) await shot(p,'desktop-full');
  for (const w of [390,320]) {
    await p.setViewportSize({width:w,height:844});
    await fits(p);
    await p.locator('.theme').click();
    assert.equal(await p.locator('html').evaluate(n=>n.classList.contains('light')),w===390);
    assert(await selectedVisible());
    if(capture && w===390) await shot(p,'phone-full');
    await p.locator('#header-back').click();
    await visible(p,'#dashboard');
    await fits(p);
    assert(await p.locator('.calendar-mini').evaluate(n=>n.getBoundingClientRect().bottom <= document.querySelector('.lecture-column').getBoundingClientRect().top));
    if(capture && w===390) await shot(p.locator('.calendar-mini'),'phone-mini');
    const a = p.getByText('View full calendar');
    if(w===390) await a.tap(); else await a.press('Enter');
    await visible(p,'#assignment-calendar');
    assert.match(await p.locator('#day-agenda').innerText(),/December 11/);
  }
  await p.goto(url+'?calendar=demo#assignment-calendar');
  await p.reload();
  await visible(p,'#assignment-calendar');
  await p.goto(url);
  const realInfo = await p.evaluate(() => {
    const raw = document.querySelector('#calendar-schedule')?.textContent || '{}';
    const sched = JSON.parse(raw);
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
    const today = `${parts.find(x => x.type === 'year').value}-${parts.find(x => x.type === 'month').value}-${parts.find(x => x.type === 'day').value}`;
    const real = Array.isArray(sched.realAssignments) ? sched.realAssignments : [];
    const upcoming = real.filter(a => (a.date || a.dueDate || '') >= today).sort((a, b) => (a.date || a.dueDate || '').localeCompare(b.date || b.dueDate || ''));
    const dueToday = real.filter(a => (a.date || a.dueDate || '') === today);
    return { today, firstUpcomingTitle: upcoming[0]?.title || null, firstDueTodayTitle: dueToday[0]?.title || null };
  });
  if (realInfo.firstUpcomingTitle) {
    const upcomingText = await p.locator('#mini-upcoming').innerText();
    assert.match(upcomingText, /This week/);
    assert(upcomingText.includes(realInfo.firstUpcomingTitle), `Expected #mini-upcoming to include "${realInfo.firstUpcomingTitle}"`);
  } else {
    assert.match(await p.locator('#mini-upcoming').innerText(), /No upcoming (?:calendar items|assignments)/);
  }
  assert.equal(await p.locator('.subpage#upcoming-assignments,section.assignments').count(),0);
  const resources = p.locator('nav[aria-label="Course resources"] #upcoming-assignments');
  assert.equal(await resources.locator('.assignment-entry a').count(),4);
  await resources.locator('summary').press('Enter');
  for(const hash of ['#skills-checkoff','#crosswalk-number-three','#clinical-paperwork','#reading-quiz','#course-documents']){
    await p.locator('#dashboard a[href="'+hash+'"]').first().click();
    await visible(p,hash);
    if (hash === '#course-documents') await p.locator('.brand').click();
    else {
      assert.equal(await p.locator(hash+' a.resource-link').count(), {
        '#skills-checkoff':3,'#crosswalk-number-three':7,'#clinical-paperwork':3,'#reading-quiz':0
      }[hash]);
      await p.locator('#header-back').click();
      await visible(p,'#dashboard');
      assert(await resources.locator('summary').evaluate(n=>n.parentElement.open && n===document.activeElement));
    }
  }
  await p.getByText('View full calendar').click();
  await visible(p,'#assignment-calendar');
  if (realInfo.firstDueTodayTitle) {
    assert((await p.locator('#day-agenda').innerText()).includes(realInfo.firstDueTodayTitle));
  } else {
    assert.match(await p.locator('#day-agenda').innerText(), /No (?:calendar items|assignments due)/);
  }
  assert.deepEqual(diskDownloadAborts.filter(url => !verifiedDownloads.has(url)), []);
  assert.deepEqual(errors,[]);
  await ctx.close();
  console.log('PASS',url,'desktop mini/content widths',width.join('/'),'no page, console or request errors');
}

async function clockChecks(browser,url) {
  for(const tz of ['America/Los_Angeles','Asia/Tokyo']){
    const ctx=await localContext(browser,url,{timezoneId:tz});
    const p=await ctx.newPage();
    // Supply a temporary real schedule in memory, leaving shipped data intact.
    await p.addInitScript(() => {
      const parse=JSON.parse;
      JSON.parse=function(input,...args){
        const value=parse(input,...args);
        if(value?.previewToday && Array.isArray(value.realAssignments)){
          value.realAssignments=value.assignments.map(item=>({...item,id:'real-'+item.id}));
          value.realAssignments.push({...value.realAssignments[1],id:'long-project',
            title:'A longer clinical assignment title that wraps on narrow screens',summary:'Second distinct summary.'});
        }
        return value;
      };
    });
    await p.clock.install({time:new Date('2026-12-14T05:59:00Z')});
    await p.clock.pauseAt(new Date('2026-12-14T05:59:01Z'));
    await p.goto(url);
    assert.match(await p.locator('#mini-upcoming li').first().innerText(),/Today.*Elder Project Test/s);
    await p.clock.fastForward(60000);
    assert.match(await p.locator('#mini-upcoming li').first().innerText(),/Culture Project Test/);
    assert.equal(await p.locator('#mini-grid [data-date="2026-12-13"]').getAttribute('class'),'cal-date has-due');
    await p.locator('#mini-grid [data-date="2026-12-15"]').click();
    await visible(p,'#assignment-calendar');
    for (const w of [1280,320]){
      await p.setViewportSize({width:w,height:844});
      const agenda=p.locator('#day-agenda');
      assert.equal(await agenda.locator('article').count(),2);
      assert((await agenda.innerText()).includes(due[1].summary));
      assert((await agenda.innerText()).includes('Second distinct summary.'));
      assert.deepEqual(await agenda.locator('a').evaluateAll(ns=>ns.map(n=>n.hash)),['#real-culture-project-test','#long-project']);
      await fits(p);
      await agenda.locator('a').last().click();
      await visible(p,'#long-project');
      await p.locator('#header-back').click();
      await visible(p,'#assignment-calendar');
    }
    await p.locator('#header-back').click();
    await p.clock.fastForward(4*86400000);
    assert.match(await p.locator('#mini-upcoming').innerText(), /No upcoming (?:calendar items|assignments)/);
    await ctx.close();
    console.log('PASS midnight Central, expired list, real schedule, crowded day and wrapped title:',tz);
  }
}
async function january(browser, url, capture) {
  const ctx = await localContext(browser,url,{viewport:{width:1280,height:940},hasTouch:true});
  const p = await ctx.newPage();
  p.setDefaultTimeout(4500);
  await p.clock.setFixedTime(new Date('2027-01-26T14:00:00Z'));
  await p.goto(url+'#dashboard');
  const mini = p.locator('.calendar-mini');
  const date = '2027-01-26';
  const schedule = JSON.parse(await p.locator('#calendar-schedule').textContent()).realAssignments;
  const events = schedule.filter(item => item.dueDate === date);
  const cell = key => mini.locator('#mini-grid .cal-day:has(.cal-date[data-date="'+key+'"])');
  const mobile = key => mini.locator('.month-agenda-day:has([data-date="'+key+'"])');
  const times = ['9:00–11:00 a.m.', '11:00 a.m.–1:20 p.m.'];
  assert.equal(events.length,2);
  assert.equal(await cell('2027-01-24').locator('a').count(),0);
  for (const width of [1280,941,940,390,320]) {
    await p.setViewportSize({width,height:width>940?940:844});
    await fits(p);
    const links = (width>940 ? cell : mobile)(date).locator('.cal-event:visible');
    assert.deepEqual(await links.locator('.cal-time').allTextContents(),times);
    for (const [i,time] of times.entries()) {
      const item = events.find(event => event.summary.startsWith(time));
      assert.equal(await links.nth(i).getAttribute('href'),'#'+item.id);
      assert.equal(await links.nth(i).textContent(),time+item.title);
    }
    if (capture && [1280,390].includes(width)) await shot(mini,'january-'+width);
    if (width===1280 || width===390) {
      const feedback = p.locator('#hub-feedback-open');
      const history = p.getByRole('link',{name:'Version history'});
      await feedback.press('Enter');
      await visible(p,'#hub-feedback-dialog');
      await p.locator('#hub-feedback-comment').fill('Preview only');
      await p.locator('#hub-feedback-close').press('Enter');
      const box = await feedback.boundingBox();
      assert((await history.boundingBox()).y >= box.y + box.height);
      await feedback.press('Tab');
      assert(await history.evaluate(n=>n.matches(':focus-visible')));
      await p.keyboard.press('Enter');
      const dialog = p.getByRole('dialog',{name:'Version history'});
      assert.deepEqual(await dialog.locator('li').allInnerTexts(),[
        'v14.4 · Moved the Spring 2027 calendar PDF to Google Drive and verified guest access to linked course files.',
        'v14.3 · Added expandable Review history to lessons, questions, flashcards, and Arcade practice. Moved search above Study dashboard.',
        'v14.2 · Search and study improvements',
        'v14.1 · Calendar improvements'
      ]);
      await p.keyboard.press(width===1280?'Escape':'Enter');
      await dialog.waitFor({state:'hidden'});
      assert(await history.evaluate(n=>n===document.activeElement));
      if (width===1280) {
        await cell(date).locator('.cal-date').press('Tab');
        assert(await links.first().evaluate(n=>n.matches(':focus-visible')));
        await links.first().press('Enter');
      } else await links.first().tap();
      await visible(p,'.calendar-detail:not([hidden])');
      assert.equal(await p.locator('#header-back').getAttribute('href'),'#dashboard');
      await p.locator('#header-back').click();
      await visible(p,'#dashboard');
    }
  }
  assert.equal(await mobile('2027-01-25').locator('.cal-event:visible').count(),3);
  await mobile(date).locator('[data-date]').tap();
  await visible(p,'#assignment-calendar');
  assert.equal(await p.locator('#day-agenda a').count(),2);
  await p.locator('#header-back').click();
  await visible(p,'#dashboard');
  await p.setViewportSize({width:1280,height:940});
  const busy = cell('2027-01-25');
  assert.equal(await busy.locator('.cal-event:visible').count(),2);
  await busy.locator('.cal-more').press('Enter');
  assert.equal(await busy.locator('.cal-event:visible').count(),3);
  await busy.locator('.cal-more').press('Enter');
  assert.equal(await busy.locator('.cal-event:visible').count(),2);
  await mini.getByRole('button',{name:'Next month'}).click();
  await mini.getByRole('combobox',{name:'Lab group'}).selectOption('A');
  for (const selector of ['#mini-grid','.month-agenda']) {
    const titles = await mini.locator(selector+' .cal-event').allTextContents();
    assert(titles.some(t=>t.includes('Group A')));
    assert(!titles.some(t=>t.includes('Group B')));
  }
  await ctx.close();
  console.log('PASS January dashboard times, empty and dense dates, links, focus and return');
}
async function planning(browser, url, capture) {
  const ctx = await localContext(browser,url,{viewport:{width:1280,height:940},hasTouch:true,timezoneId:'Asia/Tokyo'});
  const p = await ctx.newPage();
  p.setDefaultTimeout(4500);
  await p.clock.setFixedTime(new Date('2027-01-01T04:30:00Z'));
  await p.addInitScript(() => {
    const parse = JSON.parse;
    JSON.parse = function(input,...args) {
      const data = parse(input,...args);
      if (data?.previewToday && data.realAssignments) {
        data.realAssignments = [
          ['Skills lab · Group B','2:00–3:00 p.m.'],
          ['Care plan workshop','9:00–1:00 p.m.'],
          ['Skills lab · Group A','8:00–9:00 a.m.'],
          ['Practice quiz','Due 11:00 a.m.'],
          ['Study group','4:00–5:00 p.m.'],
          ['Reading review','9:00 a.m.','2027-01-01'],
          ...[2,5,8,9,12,14,19,20,22,23,29].map(day =>
            ['Review session','10:00 a.m.', '2026-12-' + String(day).padStart(2,'0')])
        ].map(([title,summary,dueDate='2026-12-31'],i) => ({
          title,summary,dueDate,id:'sample-'+i,kind:'Practice',course:'Demo',event:true
        }));
      }
      return data;
    };
  });
  await p.goto(url+'#dashboard');
  const mini = p.locator('.calendar-mini');
  const agenda = p.locator('#mini-upcoming');
  const next = mini.getByRole('button',{name:'Next month'});
  const marked = mini.getByRole('link',{name:/December 31, 2026, 5 items/});
  for (const width of [1280,390,320]) {
    await p.setViewportSize({width,height:width === 1280 ? 940 : 844});
    await fits(p);
    assert(await mini.evaluate(n => n.previousElementSibling.matches('.welcome') &&
      n.previousElementSibling.previousElementSibling.matches('.home-file-search') &&
      !n.previousElementSibling.querySelector('.eyebrow') &&
      n.previousElementSibling.previousElementSibling.getBoundingClientRect().bottom <=
        n.previousElementSibling.getBoundingClientRect().top));
    const rect = await marked.boundingBox();
    assert(rect.width >= 24 && rect.height >= 44);
    if (width === 390) await p.locator('.theme').click();
    if (capture) await shot(mini,'week-'+width);
  }
  assert.match(await agenda.innerText(),/Skills lab · Group A.*Care plan workshop.*Practice quiz/s);
  await agenda.locator('summary').press('Enter');
  assert.equal(await agenda.locator('a:visible').count(),6);
  const pinned = await agenda.innerText();
  await next.tap();
  assert.match(await mini.innerText(),/January 2027/);
  assert.equal(await agenda.innerText(),pinned);
  await next.press('Enter');
  assert(await next.evaluate(n => document.activeElement === n && n.matches(':focus-visible')));
  assert.match(await mini.innerText(),/February 2027.*No items scheduled/s);
  await mini.getByRole('button',{name:'Today'}).tap();
  await marked.tap();
  await visible(p,'#assignment-calendar');
  await fits(p);
  assert.equal(await p.locator('#day-agenda a').count(),5);
  assert.equal(await p.locator('#full-grid button[tabindex="0"]').count(),1);
  await p.locator(day('2026-12-31')).press('ArrowRight');
  assert.equal(await p.locator(':focus').getAttribute('data-date'),'2027-01-01');
  await p.keyboard.press('ArrowLeft');
  await p.setViewportSize({width:1280,height:940});
  if (capture) await shot(p,'busy-month');
  await p.locator('#full-grid .cal-more').press('Enter');
  assert.equal(await p.locator(':focus').innerText(),'Skills lab · Group A');
  await p.locator('#day-agenda a').last().click();
  await visible(p,'#sample-4');
  await p.locator('#header-back').click();
  await visible(p,'#assignment-calendar');
  assert.equal(await p.locator('#day-agenda a').count(),5);
  await p.getByRole('combobox',{name:'Lab group'}).selectOption('A');
  assert.equal(await p.locator('#day-agenda a').count(),4);
  await p.locator('#header-back').click();
  await visible(p,'#dashboard');
  assert.equal(await p.locator(':focus').innerText(),'Study dashboard');
  await p.keyboard.press('/');
  assert.equal(await p.locator(':focus').getAttribute('id'),'home-file-query');
  await p.reload();
  assert.equal(await p.getByRole('combobox',{name:'Lab group'}).inputValue(),'A');
  await p.goto(url+'#sample-0');
  await visible(p,'#sample-0');
  assert.match(await p.locator('#sample-0').innerText(),/No files attached/);
  await ctx.close();
  console.log('PASS busy week, year boundary, empty month, group filter, detail, keyboard and touch');
}
(async()=>{
  if(evidence) await fs.mkdir(evidence,{recursive:true});
  const server=http.createServer(async(req,res)=>{
    try{
      const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      if(pathname==='/favicon.ico'){res.writeHead(204);res.end();return;}
      const file=path.resolve('.'+pathname);
      if(!file.startsWith(process.cwd()+path.sep)) throw Error();
      const bytes=await fs.readFile(file);
      res.setHeader('Content-Type',({'.html':'text/html','.css':'text/css','.js':'text/javascript'})[path.extname(file)] || 'application/octet-stream');
      res.end(bytes);
    }catch{res.writeHead(404);res.end();}
  });
  await new Promise((resolve,reject)=>{
    server.once('error',reject);
    server.listen(0,'127.0.0.1',resolve);
  });
  const browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'});
  try{
    console.log('Browser',browser.version(),'demo reference',fixture.previewToday);
    for(const file of [source,portable]){
      const url='http://127.0.0.1:'+server.address().port+'/'+encodeURI(file);
      await january(browser,url,file===portable);
      await planning(browser,url,file===portable);
      await walk(browser,url,file===portable,file===portable);
      try {
        await walk(browser,pathToFileURL(path.resolve(file)).href,file===portable,false);
      } catch(error) {
        if(process.env.CI || !error.message.includes('ERR_BLOCKED_BY_ADMINISTRATOR')) throw error;
        console.warn('BLOCKED by browser administrator policy: direct file navigation',file);
      }
      await clockChecks(browser,url);
    }
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1);});
