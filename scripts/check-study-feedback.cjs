const vm=require("vm"),fs=require("fs"),assert=require('node:assert/strict')
const html=fs.readFileSync('assets/arcade.html','utf8')
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1]
// Exercise the actual embedded game logic with a minimal DOM and in-memory progress.
const hub=fs.readFileSync("Nursing_Study_Hub_Layout_Revised.html","utf8")
const cards=JSON.parse(hub.match(/id="flashcard-data">([\s\S]*?)<\/script>/)[1])
const recall=JSON.parse(html.match(/const games=(.*);/)[1]).recall
const deck=cards.filter(c=>c.deck==="N1 Comprehensive Final")
assert.equal(deck.length,recall.length)
for(const c of cards)assert(c.question.trim()&&c.answer.trim())
for(const r of recall){
 const card=deck.find(c=>(c.reviewQuestion??c.question)===r.title)
 assert(card?.explanation,r.title)
 assert.equal(card.reviewAnswer??card.answer,r.answerText)
}
console.log(cards.length,"cards checked,",deck.length,"recall answers matched")
let click
const el=()=>({classList:{toggle(){}},dataset:{},setAttribute(){},querySelectorAll:()=>[],querySelector:()=>null,append(){},addEventListener(){},select(){},focus(){},getBoundingClientRect:()=>({width:0,height:0})})
const document={querySelector:()=>el(),createElement:el,querySelectorAll:()=>[],body:el(),addEventListener:(name,cb)=>{if(name==='click')click=cb}}
const memory=new Map()
const press=dataset=>click({target:{closest:()=>({dataset,hasAttribute:()=>false})}})
vm.runInNewContext(script+String.raw`
let all=0;
for(const h of [false,true]){
 hardMode=h;selections.unit=-1;
 for(const r of everyRound.filter(fits)){
  all++;startRound(r.key);
  const st=session.state,d=r.data,m=r.mode.id;
  assert(d.guide.every(p=>guidePages[p]),r.key);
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
   const paired=r.key.replace('symptoms-','cases-');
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
`,{assert,document,window:{addEventListener(){},scrollTo(){},top:1,self:2},location:{hash:'#essential-games'},localStorage:{getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)},console,press,setTimeout:()=>{}},{filename:'arcade.js',displayErrors:false})
