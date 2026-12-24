// Run after the synthetic build. Network requests are intercepted, including the PDF.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const source = 'Nursing_Study_Hub_Layout_Revised.html';
const portable = 'convika/Nursing Study Hub.html';
const pdf = 'tentative-spring-2027-n2-calendar.pdf';
const title = 'Tentative Spring 2027 N2 Calendar (PDF)';
const worksheet = 'Dosage Calculation Worksheet (PDF)';
const origin = 'http://127.0.0.1:33333/';
const evidence = process.env.SEARCH_EVIDENCE;

async function check(browser, hosted) {
  const edition = hosted ? 'portable' : 'source';
  const context = await browser.newContext({serviceWorkers:'block',viewport:{width:1280,height:930}});
  const p = await context.newPage();
  p.setDefaultTimeout(4000);
  const errors = [];
  p.on('pageerror',e => errors.push(e.message));
  const placeholder = await p.pdf({pageRanges:"1"});
  let requests = 0;
  const file = hosted ? portable : source;
  const url = origin + encodeURI(file);
  const bytes = fs.statSync(file).size;
  if (hosted) assert(bytes < 4000000);
  await context.route('**/*', async route => {
    const request = route.request().url();
    if (!request.startsWith(origin)) return route.abort();
    const name = decodeURIComponent(request.slice(origin.length).split('?')[0]);
    if (name === pdf) {
      requests++;
      return route.fulfill({contentType:'application/pdf',body:placeholder});
    }
    if (![source,portable].includes(name) && !/^(assets|learning-center|N1 Learning Library)\/[\w ./-]+\.(html|js|css|png|svg)$/.test(name))
      return route.fulfill({status:404});
    if (name !== file) return route.fulfill({path:name});
    let body = fs.readFileSync(file,'utf8');
    assert(!body.includes(pdf));
    body = body.replace('>Course documents</h1>', '$&<a href="/'+pdf+'">'+title+'</a>' +
      '<a href="/fixture-dosage.pdf">'+worksheet+'</a>');
    // Mark non-public fields before startup, including a prompt in the diagnostic bank.
    body = body.replace(/(id="flashcard-data">\[\{.*?"answer":")/, '$1secretcardtoken ')
      .replace('<script type="application/json" id="flashcard-data">', '<script>NSHDiagnosticBank.items[0].stem="secretexamtoken"</script>$&');
    body = body.replace('>Course documents</h1>', '$&<a hidden href="/hidden.pdf">hiddentoken</a><a data-search-exclude href="/limited.pdf">limitedtoken</a>');
    await route.fulfill({contentType:'text/html',body});
  });
  await p.goto(url);
  const input = p.locator('#home-file-query');
  const results = p.locator('.home-file-search .file-results a');
  const first = results.first();
  const search = async q => {await input.fill(''); await input.fill(q);};
  const filters = p.getByRole('group',{name:'Narrow search results'});
  const button = name => filters.getByRole('button',{name,exact:true});
  const filter = async name => {
    await button(name).click();
    assert.equal(await button(name).getAttribute('aria-pressed'),'true');
  };
  const status = p.locator('.home-file-search [role=status]');
  const shot = async name => {
    await input.evaluate(n=>n.closest('.home-file-search').scrollIntoView({block:'center'}));
    if (evidence) await p.screenshot({path:path.join(evidence,edition+'-'+name+'.png')});
  };
  const back = async q => {
    await p.goBack();
    await input.waitFor();
    assert.equal(await input.inputValue(),q);
    await first.waitFor();
  };
  assert.deepEqual(errors,[]);
  const audit = await p.evaluate(() => {
    const {files:rows} = buildSearchIndex();
    if (!flashcards[0].answer.includes('secretcardtoken') ||
        NSHDiagnosticBank.items[0].stem !== 'secretexamtoken') throw Error('missing test canaries');
    const counts = {};
    for (const row of rows) counts[row.type] = (counts[row.type] || 0)+1;
    const cardIds = new Map();
    for (const card of flashcards) {
      const id = cardSearchId(card), key = card.deck+'|'+card.question;
      if (cardIds.has(id) && cardIds.get(id)!==key) throw Error('card ID collision');
      cardIds.set(id,key);
    }
    const missing = rows.filter(r=>r.url.startsWith('#')&&!document.getElementById(r.url.slice(1).split('?')[0])&&r.url!=='#essential-games');
    return {counts,missing:missing.length,unique:new Set(rows.map(r=>r.url)).size===rows.length,
      bad:JSON.stringify(rows).includes('secretexamtoken') || JSON.stringify(rows).includes('secretcardtoken'),
      sample:flashcards[111].question, long:hubCatalog.rounds.find(r=>r[0].length>120),
      section:hubCatalog.pages['learning-center/ron-bio/clinical-judgment.html'][1]};
  });
  console.log(edition,bytes,audit.counts);
  assert(audit.unique && !audit.bad && !audit.missing);
  for (const [kind,count] of Object.entries({Lesson:69,Reference:5,Game:10,Round:535,'Study guide':44,Event:24,Deadline:1,Assignment:4}))
    assert.equal(audit.counts[kind],count,kind);
  assert.deepEqual(await filters.getByRole('button').allTextContents(),
    ['All','Documents','Calendar','Lessons','Guides','Flashcards','Games & Practice']);
  assert.equal(await results.count(),0);
  assert.equal(await status.textContent(),'');
  assert.equal(await button('All').getAttribute('aria-pressed'),'true');
  for (const q of ['secretcardtoken','secretexamtoken','zzzzzyxx','!!!','SBAR dosage','hiddentoken','limitedtoken','Faculty Key','Practice Answer Key']) {
    await search(q);
    assert.match(await p.locator('.home-file-search [role=status]').textContent(),/No matches/);
  }
  await search('Spring 2027');
  assert.equal(await p.locator('.calendar-detail').count(),25);
  assert.equal(await first.textContent(),title);
  assert.equal(await first.getAttribute('href'),'/'+pdf);
  await filter('Calendar');
  assert.equal(await results.getByText(title,{exact:true}).count(),0);
  assert(await results.count());
  assert(await results.evaluateAll(links=>links.every(l=>l.hash && !l.target)));
  await filter('Documents');
  assert.equal(await first.textContent(),title);
  assert.equal(requests,0);
  await shot('pdf');
  const popup = p.waitForEvent('popup');
  await first.click();
  await (await popup).close();
  assert.equal(requests,1);
  await search('dosage calculation');
  assert.equal(await first.innerText(),worksheet);
  await shot('desktop');
  await filter('Games & Practice');
  assert.equal(await first.innerText(),'N2 Dosage Math Studio');
  assert.equal(await results.getByText(worksheet,{exact:true}).count(),0);
  await search('Rapid Recall');
  assert.match(await first.getAttribute('href'),/game-recall$/);
  await search('SBAR');
  await input.press('Tab');
  assert(await button('All').evaluate(n=>n===document.activeElement));
  for (let i=0;i<3;i++) await p.keyboard.press('Tab');
  assert(await button('Lessons').evaluate(n=>n===document.activeElement));
  await p.keyboard.press('Space');
  assert.equal(await button('Lessons').getAttribute('aria-pressed'),'true');
  assert.match(await first.innerText(),/communication, SBAR/);
  await input.press('ArrowDown');
  assert(await first.evaluate(a=>a===document.activeElement));
  await p.keyboard.press('End');
  assert(await results.last().evaluate(a=>a===document.activeElement));
  await p.keyboard.press('Home');
  await p.keyboard.press('Enter');
  await p.locator('h1:visible').filter({hasText:'SBAR'}).waitFor();
  await back('SBAR');
  assert.equal(await button('Lessons').getAttribute('aria-pressed'),'true');
  assert(await input.evaluate(n=>document.activeElement===n));
  await input.press('Escape');
  assert.equal(await results.count(),0);
  assert.equal(await button('All').getAttribute('aria-pressed'),'true');
  await search('SBAR');
  await filter('Documents');
  assert(await results.count()>0);
  assert(await results.evaluateAll(links=>links.every(l=>l.target==='_blank'||l.hasAttribute('download'))));
  await search('diabtees');
  assert.match(await p.locator('.home-file-search [role=status]').innerText(),/Similar/);
  for (const q of ['RAAS','ECG','dosage calculation']) {
    await search(q);
    assert(await results.count());
  }
  await search(audit.section);
  await filter('Lessons');
  assert.match(await first.getAttribute('href'),/section=/);
  await first.click();
  await p.waitForFunction(t=>document.activeElement.textContent.trim()===t,audit.section);
  await back(audit.section);
  await search('Reading & Clinical Orientation');
  await filter('Calendar');
  await input.press('Enter');
  await p.locator('#spring-2027-calendar-01:visible').waitFor();
  await back('Reading & Clinical Orientation');
  assert(await input.evaluate(n=>document.activeElement===n));
  assert.equal(await button('Calendar').getAttribute('aria-pressed'),'true');
  await search('Crosswalk Number Three');
  await filter('Documents');
  await first.click();
  await p.locator('#crosswalk-number-three:visible').waitFor();
  await back('Crosswalk Number Three');
  for (const q of ['Aug 31 lecture review','Anesthesia Study Guide']) {
    await search(q);
    await filter('Guides');
    const href = await first.getAttribute('href');
    assert.match(await first.innerText(),new RegExp(q,'i'));
    await filter('Documents');
    assert.equal(await first.getAttribute('href'),href);
  }
  await search(audit.sample);
  await filter('Flashcards');
  await first.click();
  assert.equal(await p.locator('#flashcard-question:visible').textContent(),audit.sample);
  assert(await p.locator('#flashcard-answer').isHidden());
  await back(audit.sample);
  await search('Diagnostic Assessment');
  await first.click();
  await p.locator('#diagnostic-app:visible').waitFor();
  await back('Diagnostic Assessment');
  for (const [q,selector] of [
    ['Nursing process and clinical judgment','#guide-dialog[open]'],
    ['Rapid Recall','.round-menu details[open]'],
    [audit.long[1],'.play h1'],
    ['Adult & Pediatric Dose Lab','#app .play']
  ]) {
    await search(q);
    if (selector.startsWith('#guide')) await filter('Guides');
    if (q===audit.long[1]) await filter('Games & Practice');
    console.log('Checking',await first.getAttribute('href'));
    await first.click();
    const frame = hosted ? p.frameLocator('#arcade-frame') : p;
    await frame.locator(selector).first().waitFor();
    if (hosted && selector.startsWith('#guide')) assert.equal(await p.locator('#arcade h1').innerText(),'N1 Finals Arcade');
    if (q===audit.long[1]) {
      assert.equal(await frame.locator(selector).first().textContent(),q);
      const keys = await frame.locator('#app').evaluate(() => ({
        rounds:everyRound.map(r=>r.key).sort(),
        guides:Object.keys(guidePages),
        labs:n2Modes.map(m=>m.id)
      }));
      await back(q);
      assert.deepEqual(keys,await p.evaluate(()=>({
        rounds:hubCatalog.rounds.map(r=>r[0]).sort(),
        guides:Object.keys(hubCatalog.guides),
        labs:Object.keys(hubCatalog.labs)
      })));
    } else await back(q);
  }
  await p.goto(url+'#learning-center');
  await p.fill('#lesson-query','SBAR');
  assert(await p.locator('#learning-center li:visible a').count()>0);
  await p.goto(url+'#course-documents');
  const docs = p.locator('#all-file-query');
  await docs.fill('SBAR');
  const files = p.locator('#course-documents .file-results a');
  assert(await files.count());
  if (hosted) assert((await files.first().getAttribute('href')).startsWith('https://drive.google.com/'));
  await docs.fill(audit.sample);
  assert.equal(await files.count(),0);
  await docs.fill('Crosswalk Number Three');
  assert.equal(await files.locator('[href="#crosswalk-number-three"]').count(),0);
  await docs.fill('Spring 2027');
  assert.equal(await files.count(),1);
  assert.equal(await files.first().textContent(),title);
  await p.locator('.file-browse').click();
  assert.equal(await files.count(),15);
  await p.goto(url+'#dashboard');
  await p.setViewportSize({width:375,height:812});
  await search('dosage calculation');
  await input.scrollIntoViewIfNeeded();
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert(await filters.evaluate(group=>{
    const rect = group.getBoundingClientRect();
    const buttons = [...group.children].map(button=>button.getBoundingClientRect());
    return new Set(buttons.map(button=>button.top)).size>1 &&
      buttons.every(button=>button.height>=44 && button.left>=rect.left && button.right<=rect.right);
  }), 'all phone filter buttons wrap within their container and meet the touch height');
  await shot('phone');
  await filter('Lessons');
  await first.click();
  await p.locator('h1:visible').filter({hasText:'Dosage'}).waitFor();
  await back('dosage calculation');
  assert.equal(await button('Lessons').getAttribute('aria-pressed'),'true');
  for (const [id,dialog] of [['history-open','version-history'],['hub-feedback-open','hub-feedback-dialog']]) {
    await p.locator('#'+id).click();
    await p.locator('#'+dialog+'[open]').waitFor();
    await p.keyboard.press('Escape');
  }
  await search("SBAR");
  const timings = await input.evaluate(n=>Array.from({length:60},(_,i)=>{
    n.value=['a','SBAR','Spring 2027','dosage calculation','zzzzzyxx','RAAS'][i%6];
    const start=performance.now();
    n.dispatchEvent(new Event('input'));
    n.closest('.file-search').getBoundingClientRect();
    return performance.now()-start;
  }).sort((a,b)=>a-b));
  console.log(edition,'60 input + layout ms median',timings[29],'p95',timings[56],'max',timings.at(-1));
  await p.goto(url+'?calendar=demo');
  assert(await p.evaluate(()=>buildSearchIndex().files.every(r=>!r.url.startsWith('#spring-2027-calendar-'))));
  assert.equal(requests,1);
  assert.deepEqual(errors,[]);
  await context.close();
}
(async()=>{
  const browser = await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'});
  try {
    console.log('Chrome',browser.version());
    for (const hosted of [false,true]) await check(browser,hosted);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
