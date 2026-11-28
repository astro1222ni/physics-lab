'use strict';
const assert = require('node:assert/strict');
const K = require('../../js/english-word-formation-core');
let missions;
global.window={LabMission:{register:(_slug,list)=>{missions=list;}}};
require('../../js/missions/english-word-formation');
delete global.window;
const event=data=>({type:'word-observation',data});
const secrets=missions.filter(m=>m.hidden);
const look=word=>({type:'lookup',word});
const guess=word=>({type:'guess',word,choice:word});
const trace=word=>[look(word),{type:'trace',word}];
const probe=word=>({type:'probe',word,answer:K.probes[word].real});
const history={type:'history',word:'nice'};
const witnesses=[
  [look('helpful')], [guess('portable')], ['break','breakable'].map(look),
  [...trace('writer'),...trace('runner')], ['unhappy','uncle'].map(probe),
  ['act','action','active'].map(look), ['microscope','telephone'].map(guess),
  [...trace('illegal'),...trace('impossible'),...trace('irregular')],
  [...trace('writer'),...trace('runner'),...trace('reader')],
  [...['act','active','action','form','formal','formation'].map(guess),...trace('writer'),...trace('runner'),...trace('happily'),...trace('illegal')],
  [...trace('writer'),...trace('mover')], [...trace('runner'),...trace('running')],
  [...trace('happiness'),...trace('happily')], [...trace('illegal'),...trace('impossible'),...trace('irregular')],
  ['telescope','microscope'].map(guess), ['telephone','microphone'].map(guess), ['actor','action','active'].map(guess),
  ['portable','transport','transportation'].map(guess), ['unhappy','understate','uncle','under'].map(probe),
  [history,guess('agreeable'),guess('oversee')]
];
function replay(actions) {
  let b=K.newBook(), last=null;
  for (const a of actions) {const r=K.observe(b,a);assert.ok(r,JSON.stringify(a));b=r.book;last=K.evidence(r);}
  return last;
}
let seed=0x574f5244;
const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
const pick=arr=>arr[Math.floor(rand()*arr.length)];
function checkProof(print=true) {
  seed=0x574f5244;
  assert.equal(missions.length,20);assert.equal(secrets.length,10);
  const witnessed=[], hit=Array(10).fill(0), examples=new Set();
  for (const [i,m] of missions.entries()) {
    assert.equal(m.check(event({})),false);assert.equal(m.check({type:'load', data:{}}),false);
    const actions=witnesses[i], final=replay(actions), near=replay(actions.slice(0,-1));
    assert.equal(m.check(event(final)),true,m.id+' witness');assert.equal(m.check(event(near || {})),false,m.id+' counterexample');
    if (m.hidden) assert.deepEqual(secrets.filter(s=>s.check(event(final))).map(s=>s.id),[m.id]);
    else {
      assert.ok(m.need({last:()=>null}).every(row=>row[0]===null));
      assert.ok(m.need({last:()=>final}).every(row=>row[0]===true));
    }
    witnessed.push({id:m.id,level:m.level,actions}); if (print) console.log('✓ '+m.id+' 見證與近失反例');
  }
  function exclusive(d) {const won=secrets.filter(m=>m.check(event(d)));assert.ok(won.length<=1);if(won.length) examples.add(won[0].id);return won;}
  // Maximal attainable histories expose any pair of overlapping positive predicates.
  const full=K.newBook();full.seen=full.inferred=full.traced=K.words.map(w=>w.word);full.probed=Object.keys(K.probes);full.history=true;
  for(const act of ['trace','guess','lookup','probe','history']) for(const word of [...full.seen,...full.probed,'nice'])
    exclusive(K.evidence({book:full,type:act,word,correct:true}));
  assert.equal(examples.size,10);
  // Random plausible notebook subsets plus a final check use the actual shared predicates.
  for (let i=0;i<24000;i++) {
    const b=K.newBook(), density=rand();
    for(const w of K.words) if(rand()<density) {b.seen.push(w.word);if(rand()<.65)b.inferred.push(w.word);if(rand()<.5 && (w.prefix||w.suffix))b.traced.push(w.word);}
    b.probed=Object.keys(K.probes).filter(()=>rand()<density);b.history=rand()<.5;
    const act=pick(['guess','trace','lookup','probe','history']), word=act==='probe'?pick(Object.keys(K.probes)):act==='history'?'nice':pick(K.words).word;
    exclusive(K.evidence({book:b,type:act,word,correct:rand()<.5}));
  }
  // A player chooses real family members (not normally invalid random triples),
  // makes guesses, checks entries, replays the current word and classifies prefixes.
  for(let trial=0;trial<150;trial++) {
    let book=K.newBook(), current=K.byWord[K.defaultWord];const got=new Set();
    for(let step=0;step<20;step++) {
      const kind=Math.floor(rand()*9);let a;
      if(kind<2) {current=kind===0?pick(K.words):pick(K.family(current.root));continue;}
      if(kind<4) a=look(current.word);
      else if(kind<6) a={...guess(current.word),choice:pick(K.choices(current)).word};
      else if(kind===6) a={type:'trace',word:current.word};
      else if(kind===7) a={type:'probe',word:pick(Object.keys(K.probes)),answer:rand()<.5};
      else a=history;
      const r=K.observe(book,a);if(!r)continue;book=r.book;
      for(const m of exclusive(K.evidence(r)))got.add(m.id);
    }
    secrets.forEach((m,i)=>{if(got.has(m.id)) hit[i]++;});
  }
  assert.ok(hit.every(n=>n/150<.02),JSON.stringify(hit));
  if(print) console.log('預設 0；24,000 組固定種子狀態最多 1 個隱藏任務；150 × 20 步逐項誤觸：'+hit.join(', '));
  return {witnessed,randomStates:24000,randomRuns:150,steps:20,seed:'0x574f5244',hit};
}
if (require.main===module) checkProof();
module.exports={checkProof,missions,witnesses};
