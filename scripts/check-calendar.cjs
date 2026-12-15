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
const day = key => '#full-grid button[data-date="' + key + '"]';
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
  assert.deepEqual(await p.locator('#mini-upcoming a').allTextContents(), due.map(x=>x.title));
  assert.match(await p.locator('#mini-month').innerText(), /Sample deadlines.*December 2026/s);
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
  const width = await p.locator('.calendar-mini').evaluate(n=>[n.offsetWidth,n.closest('.columns').offsetWidth]);
  assert(width[0]/width[1] > .28 && width[0]/width[1] < .38);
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
    assert.match(upcomingText, /Coming up/);
    assert(upcomingText.includes(realInfo.firstUpcomingTitle), `Expected #mini-upcoming to include "${realInfo.firstUpcomingTitle}"`);
  } else {
    assert.match(await p.locator('#mini-upcoming').innerText(), /No upcoming (?:calendar items|assignments)/);
  }
  assert.equal(await p.locator('.assignment-column .assignment-entry a').count(),4);
  for(const hash of ['#skills-checkoff','#crosswalk-number-three','#clinical-paperwork','#reading-quiz','#course-documents']){
    await p.locator('#dashboard a[href="'+hash+'"]').first().click();
    await visible(p,hash);
    await p.locator('.brand').click();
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
    assert.match(await p.locator('#mini-upcoming li').first().innerText(),/Elder Project Test.*Today/s);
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
