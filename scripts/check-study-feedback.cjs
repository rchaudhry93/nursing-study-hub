const vm=require("vm"),fs=require("fs"),assert=require('node:assert/strict')
const html=fs.readFileSync('assets/arcade.html','utf8')
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1]
// Exercise the actual embedded game logic with a minimal DOM and in-memory progress.
const hub=fs.readFileSync("Nursing_Study_Hub_Layout_Revised.html","utf8")
const cards=JSON.parse(hub.match(/id="flashcard-data">([\s\S]*?)<\/script>/)[1])
const recall=JSON.parse(html.match(/const games=(.*);/)[1]).recall
const deck=cards.filter(c=>c.deck==="N1 Comprehensive Final")
assert.equal(deck.length,recall.length)
const prompts = new Set(), identities = new Set()
for (const c of cards) {
 const q = (c.reviewQuestion ?? c.question).trim().toLowerCase().replace(/\s+/g, " ")
 assert(q && (c.reviewAnswer ?? c.answer).trim())
 assert(!prompts.has(q), "Repeated visible question: " + q)
 prompts.add(q)
 const id = [c.deck,c.question,c.answer].join("|")
 assert(!identities.has(id), "Duplicate saved card key: " + q)
 identities.add(id)
}
for(const r of recall){
 const card=deck.find(c=>(c.reviewQuestion??c.question)===r.title)
 assert(card?.explanation,r.title)
 assert.equal(card.reviewAnswer??card.answer,r.answerText)
}
console.log(cards.length,"cards checked,",deck.length,"recall answers matched")
const el=()=>({classList:{toggle(){}},dataset:{},setAttribute(){},querySelectorAll:()=>[],querySelector:()=>null,append(){},addEventListener(){},select(){},focus(){},getBoundingClientRect:()=>({width:0,height:0})})
const progressKey = "n1-finals-arcade-v2-progress"
const legacyPrefix = "n1-finals-arcade-v1-"
const memory=new Map([
  [legacyPrefix + "missed", "{}"],
  [legacyPrefix + "practiced", JSON.stringify(["symptoms-0","priority-0","hard-recall-4","match-999","symptoms-0"])],
  [legacyPrefix + "mastered", JSON.stringify(["hard-match-0"])],
  [legacyPrefix + "flagged-rounds", JSON.stringify(["cases-0","hard-cases-0"])],
])
const topicOptions = hub.match(/<select id="flashcard-topic">([\s\S]*?)<\/select>/)[1]
const reversedTopics = [...topicOptions.matchAll(/<option>([^<]+)<\/option>/g)].map(match => match[1]).reverse()
const shortcuts = [...hub.matchAll(/data-practice-topic="([^"]+)"/g)].map(match => match[1])
assert.equal(shortcuts.length, 6)
assert.deepEqual(new Set(shortcuts), new Set(reversedTopics))
assert(hub.includes("cardTopic.value = link.dataset.practiceTopic;"))
function runArcade(source, checks, storage = memory) {
 let click
 const document={querySelector:el,createElement:el,querySelectorAll:()=>[],body:el(),addEventListener:(name,cb)=>{if(name==='click')click=cb}}
 const press=dataset=>click({target:{closest:()=>({dataset,hasAttribute:()=>false})}})
 vm.runInNewContext(source+checks,{
  assert,document,window:{addEventListener(){},scrollTo(){},top:1,self:2},location:{hash:'#essential-games'},
  localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)},console,press,setTimeout:()=>{}
 },{filename:'arcade.js',displayErrors:false})
}
// Reorder the data before startup and insert a new round at a former legacy position.
// Both a legacy save and a v2 reload should still find the same questions and feedback.
const reordered = script.replace('const coreRounds = makeRounds(games);', `
 games.match.reverse();
 const {legacyIndex, ...sample} = games.match[0];
 games.match.unshift({...sample,id:"migration-test-round",title:"New round"});
 games.symptoms.reverse();
 games.cases.reverse();
 hardGames.cases.reverse();
 const coreRounds = makeRounds(games);
`)
assert.notEqual(reordered,script)
const migrationChecks = String.raw`
assert.equal(byKey.size,everyRound.length);
assert.equal(legacyRoundKeys.size,509);
assert.equal(missed.size,0);
assert.equal(practiced.size,1);
assert(practiced.has("symptoms-delirium-and-dementia"));
assert(mastered.has("hard-match-focused-health-assessment-1"));
assert(flaggedRounds.has("cases-lunch-is-untouched"));
assert(flaggedRounds.has("hard-cases-lunch-is-untouched"));
assert(!legacyRoundKeys.has("priority-0"));
assert(!legacyRoundKeys.has("hard-recall-4"));
assert.equal(byKey.get(legacyRoundKeys.get("match-0")).data.title,"Ethics at the bedside");
assert(itemNotes["match-ethics-at-the-bedside"][0].includes("informed patient"));
`
runArcade(reordered, migrationChecks)
assert.deepEqual(JSON.parse(memory.get(progressKey)),{
 missed:[],
 practiced:["symptoms-delirium-and-dementia"],
 mastered:["hard-match-focused-health-assessment-1"],
 "flagged-rounds":["cases-lunch-is-untouched","hard-cases-lunch-is-untouched"],
})
assert(JSON.parse(memory.get(legacyPrefix + "practiced")).includes("priority-0"))
const migratedSnapshot = memory.get(progressKey)
runArcade(script, migrationChecks)
assert.equal(memory.get(progressKey),migratedSnapshot)
runArcade(reordered, String.raw`
hardMode=false;
selections.unit=-1;
const symptom = "symptoms-delirium-and-dementia";
startRound(symptom);
session.state.symptomLocations = session.state.symptomClues.map(clue=>clue[1]);
interaction("symptom-check","check");
assert(app.innerHTML.includes('data-insert-chart="cases-lunch-is-untouched"'));
setRoundFlag("cases-lunch-is-untouched", false);
setRoundFlag("cases-lunch-is-untouched", false);
`)
runArcade(script, String.raw`
assert(!flaggedRounds.has("cases-lunch-is-untouched"));
assert(flaggedRounds.has("hard-cases-lunch-is-untouched"));
assert(practiced.has("symptoms-delirium-and-dementia"));
assert(mastered.has("symptoms-delirium-and-dementia"));
`)
console.log("Arcade progress migration, reordered rounds and reload checked")

runArcade(script, String.raw`
assert.equal(missed.size, 0)
assert(practiced.has("symptoms-delirium-and-dementia"))
let all=0;
for(const h of [false,true]){
 hardMode=h;selections.unit=-1;
 for(const r of everyRound.filter(fits)){
  all++;startRound(r.key);
  const st=session.state,d=r.data,m=r.mode.id;
  assert(d.guide.every(p=>guidePages[p]),r.key);
  if (m==="cases" || m==="priority") {
    assert.equal(new Set(d.choices).size,d.choices.length,r.key)
    assert.equal(d.reasons.length,d.choices.length-1,r.key)
    assert([d.why,...d.reasons].every(reason=>reason.trim().length>10),r.key)
  }
  if (m==="symptoms") {
    const reasons = itemNotes[r.key.replace(/^hard-/,"")]
    for (const variant of d.variants) {
      for (const [label,group] of variant) {
        assert(group>=-1 && group<d.groups.length && reasons[label]?.trim(),r.key+" "+label)
      }
    }
  }
  const check=()=>{const review=roundExplanation(r,st);assert(review.length>80&&!/undefined|\[object Object\]/.test(review+app.innerHTML),r.key)};
  check();
  switch(m){
   case 'match': interaction('term','l0');interaction('pair','r1');break;
   case 'sort': interaction('sort-tile','t0');interaction('bucket','b'+((d.tiles[0][1]+1)%d.groups.length));break;
   case 'sequence': st.order=[...d.steps.keys()].reverse();interaction('check-order','check');break;
   case 'math': submitMath({elements:{answer:{value:'-999'}}});break;
   case 'clusters': st.checked=st.clusterTiles.filter(t=>t.group===1).map(t=>t.key);interaction('check-cluster','check');break;
   case 'recall':
    interaction('recall-reveal','reveal');assert(app.innerHTML.includes(roundExplanation(r,st)),r.key);
    assert(legalCareReviews[d.title]||app.innerHTML.includes("How to apply it"),r.key);
    interaction('recall-yes','yes');assert(st.done&&app.innerHTML.includes(roundExplanation(r,st)),r.key);break;
   case 'detective':st.checked=[d.evidence.findIndex(e=>!e[2])];interaction('check-evidence','check');break;
   case 'symptoms':interaction('symptom-check','check');break;
   default:interaction('priority-choice','p1');
  }
  check();if(m!=='recall')assert(st.status.length>10,r.key);
  if(m==='math'){submitMath({elements:{answer:{value:String(d.answer)}}});assert(st.done)}
 }
}
assert.equal(all,everyRound.length);
const sepsisRound = byKey.get("detective-recognize-deterioration-with-infection");
assert(roundExplanation(sepsisRound, fresh(sepsisRound)).includes("sepsis response pathway"));
const rolesRound = byKey.get("clusters-roles-in-patient-care");
assert(roundExplanation(rolesRound, fresh(rolesRound)).includes("Related comparisons"));
assert(roundExplanation(rolesRound, fresh(rolesRound)).includes("ANA Code of Ethics"));
console.log(all,"rounds checked");
let counts={};
for (const hard of [false,true]) {
 hardMode=hard;
 essentialGames(false);
 assert(app.innerHTML.includes('Patient Cases'));
 for(let unit=0;unit<6;unit++){
  selections.unit=unit;start('cases');
  assert(session.queue.length && session.queue.every(r=>r.data.unit===unit));
 }
 selections.unit=-1;
 for(const r of everyRound.filter(fits)){
  if(!['cases','priority','detective','symptoms'].includes(r.mode.id)) continue;
  counts[r.mode.id]=(counts[r.mode.id]||0)+1;
  startRound(r.key);
  const d=r.data;
  assert(d.guide.every(p=>guidePages[p]));
  if(r.mode.id==='symptoms'){
   session.state.symptomLocations=session.state.symptomClues.map(row=>row[1]);
   interaction('symptom-check','check');
   assert(session.state.done);
   const matches=everyRound.filter(other=>fits(other) && other.mode.id==="cases" && other.data.id===d.caseId);
   assert.equal(matches.length,1,r.key);
   const paired=matches[0].key;
   assert(app.innerHTML.includes('data-insert-chart="'+paired+'"'));
   press({insertChart:paired});
   assert.equal(session.position,1);assert.equal(session.queue[1].key,paired);
   interaction('priority-choice','p0');assert.equal(session.clean,2);
  }else if(r.mode.id==='detective'){
   session.state.checked=d.evidence.map((v,i)=>v[2]?i:-1).filter(i=>i>=0);
   interaction('check-evidence','check');
   assert(session.state.done);
  }else{
   if(r.mode.id==='cases'){
    assert.equal(d.choices.length,hard?4:3);assert.equal(d.vitals.length,5);
    assert(app.innerHTML.includes('patient-chart'));
   }
   assert.equal(d.reasons.length,d.choices.length-1);
   for(let i=1;i<d.choices.length;i++){
    interaction('priority-choice','p'+i);
    assert(session.state.status.includes(d.reasons[i-1]));
    assert(missed.has(r.key));
   }
   interaction('priority-choice','p0');
   assert.equal(session.clean,0);
   assert(app.innerHTML.includes(esc(d.why)));
   start('review');assert(session.queue.includes(r));
   startRound(r.key);interaction('priority-choice','p0');
   assert.equal(session.clean,1);assert(!missed.has(r.key));
  }
  assert(!app.innerHTML.includes('undefined'),r.key);
 }
}
console.log(counts);
`)
