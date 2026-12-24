const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {execFileSync} = require('node:child_process');
const context = vm.createContext({});
for (const file of ['search-catalog','hub-search']) {
  vm.runInContext(fs.readFileSync('assets/'+file+'.js','utf8'), context);
}

test('exact title, phrase, alias, then topic with stable tie breaking', () => {
  const file = (normalTitle,aliases='',context='') => ({
    title:normalTitle,normalTitle,aliases,terms:[normalTitle,aliases,context].join(' '),priority:0,url:normalTitle
  });
  const rows = [file('sbar'),file('sbar forms'),file('handoff','sbar'),file('report','','sbar')];
  assert.deepEqual(Array.from(context.matchingFiles([...rows].reverse(),'sbar').rows),rows);
  assert.equal(context.searchWords('  ÉCG / N₂  '),'ecg n2');
  assert.equal(context.matchingFiles(rows,'sbar dosage').rows.length,0);
  assert.equal(context.matchingFiles(rows,'sabr').rows.length,0);
  assert.equal(context.matchingFiles([file('diabetes')],'diabtees').near,true);
  assert.equal(context.nearWord('diabetes','diabtees'),true);
  assert.equal(context.nearWord('diabetes','diabxyzs'),false);
});

test('All ranks exact titles, then direct and context matches by category', () => {
  const row = (normalTitle, category, aliases='', url=normalTitle, terms='') => ({
    title:normalTitle, normalTitle, aliases, url,
    terms:[normalTitle, aliases, terms].join(' '),
    categories:new Set([category]),
    priority:vm.runInContext('searchPriority',context).get(category)
  });
  const practice = row('dosage calculation drill','Games & Practice');
  const document = row('medication worksheet','Documents','dosage calculation');
  const contextOnly = row('general worksheet','Documents','','general worksheet','dosage and calculation');
  const event = row('dosage calculation lab','Calendar');
  const guide = row('dosage calculations','Guides');
  const card = row('dosage calculation prompts','Flashcards');
  const lesson = row('dosage calculations','Lessons','','a lesson');
  const rows = [practice,contextOnly,card,guide,event,lesson,document];
  const search = (query, category) => Array.from(context.matchingFiles(rows,query,category).rows);
  assert.deepEqual(search('dosage calculation'),[document,event,lesson,guide,card,practice,contextOnly]);
  assert.deepEqual(search('dosage calculation drill'),[practice]);
  assert.deepEqual(search('dosage calculation','Games & Practice'),[practice]);
  assert.deepEqual(search('dosage calculation','Documents'),[document,contextOnly]);
  assert.deepEqual(search('dosage calculation lab','Games & Practice'),[]);
  assert.deepEqual(search(''),[]);
  const sameTitle = row(practice.title,'Documents');
  assert.deepEqual(Array.from(context.matchingFiles([practice,sameTitle],practice.title).rows),[sameTitle,practice]);
  const closeTitle = row('dosage calculation drill worksheet','Documents');
  assert.deepEqual(Array.from(context.matchingFiles([closeTitle,practice],practice.title).rows),[practice,closeTitle]);

  const fileGuide = row('medication worksheet','Documents','dosage calculation');
  fileGuide.categories.add('Guides');
  assert.deepEqual(Array.from(context.matchingFiles([guide,fileGuide],'dosage calculation','Guides').rows),
    [guide,fileGuide]);
});

test('catalog stays generated and includes only navigable public Arcade fields', () => {
  execFileSync('python3',['convika/search_catalog.py','--check']);
  const catalog = vm.runInContext('hubCatalog',context);
  assert.equal(catalog.rounds.length,535);
  assert.equal(Object.keys(catalog.labs).length,4);
  assert.equal(Object.keys(catalog.guides).length,44);
  for (const row of catalog.rounds) {
    const [id,title,mode,unit] = row;
    assert.equal(row.length,4);
    assert.match(id,/^[a-z0-9-]{1,200}$/);
    assert(title && catalog.modes[mode] && catalog.units[unit]);
  }
  for (const [page,[title,...sections]] of Object.entries(catalog.pages)) {
    assert(fs.existsSync(page) && title);
    assert.equal(new Set(sections).size,sections.length);
    assert(!sections.some(s=>/^(self.check|course sources and references)/i.test(s)));
  }
});

test('card bookmark depends on the displayed prompt and deck only', () => {
  const card = {deck:'N1',question:'Example public prompt'};
  assert.equal(context.cardSearchId(card),context.cardSearchId({...card,answer:'changed',saved:true}));
  assert.notEqual(context.cardSearchId(card),context.cardSearchId({...card,deck:'N2'}));
});
