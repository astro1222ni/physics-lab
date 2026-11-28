'use strict';
const assert = require('node:assert/strict');
const K = require('../js/english-word-formation-core');
const S = require('../js/data/english-word-formation-sources');
let total = 0;
function test(name, fn) { fn(); total++; console.log('✓ '+name); }
test('三類詞素各 15 至 30，每一塊有雙語義、來源語、條目和實際搭配', () => {
  for (const r of K.roles) {
    const parts=Object.values(K.parts[r]); assert.ok(parts.length>=15 && parts.length<=30);
    for (const p of parts) {
      assert.ok(p.zh && p.en && K.data.origins[p.origin] && S.revisions[p.ref]);
      assert.ok(K.words.some(w=>w[r]===p.id),p.id);
    }
  }
});
test('窮舉全部三格組合：只有詞庫明列的搭配得到真字，沒有重複或漏項', () => {
  const found=[];
  for (const prefix of ['',...Object.keys(K.parts.prefix)])
    for (const root of ['',...Object.keys(K.parts.root)])
      for (const suffix of ['',...Object.keys(K.parts.suffix)]) {
        const w=K.find({prefix,root,suffix});
        if(w) found.push(w.word);
      }
  assert.deepEqual(found.sort(),K.words.map(w=>w.word).sort());
  assert.equal(new Set(found).size,107);
  assert.equal(K.find({prefix:'un',root:'cle',suffix:''}),null);
  assert.equal(K.find({root:'scope',prefix:'',suffix:''}),null);
});
test('每個已收錄詞形都能用編輯後的三塊字母逐字重建', () => {
  for (const w of K.words) {
    const s=K.spelling(w);
    assert.equal(s.word,w.word);assert.equal(s.edited.join(''),w.word);
    assert.deepEqual(s.original,[w.prefix,w.root,w.suffix]);
    assert.ok(w.kk && !/[:ː\u0300-\u036f]/u.test(w.kk));
    assert.equal(K.pathway(w).at(-1)[1],w.pos);
  }
});
test('去 e 與保留 e、雙寫與不雙寫、y 改 i 與保留 y 的對照', () => {
  for (const [word,rule] of Object.entries({writer:'drop',usable:'drop',mover:'drop',agreeable:'join',careful:'join',movement:'join',runner:'double',running:'double',planner:'double',planning:'double',player:'join',reader:'join',happily:'y',happiness:'y'}))
    assert.equal(K.spelling(K.byWord[word]).rule,rule,word);
});
test('同一否定字首的三種同化保留一個詞素身分；多字尾搭配也可還原', () => {
  for (const [word,prefix] of [['impossible','im'],['illegal','il'],['irregular','ir'],['illegally','il'],['irregularly','ir']]) {
    const w=K.byWord[word];assert.equal(w.prefix,'in');assert.equal(K.spelling(w).edited[0],prefix);
  }
});
test('名詞的 -tion 線索、詞性改變以及後接組合形式', () => {
  assert.equal(K.byWord.action.suffix,'ion');assert.equal(K.byWord.formation.suffix,'ation');
  assert.deepEqual(K.pathway(K.byWord.unbreakable),[['break','v'],['breakable','adj'],['unbreakable','adj']]);
  assert.deepEqual(K.pathway(K.byWord.legalize),[['legal','adj'],['legalize','v']]);
  assert.deepEqual(K.pathway(K.byWord.telescope),[['-scope',null],['telescope','n']]);
    assert.deepEqual(K.pathway(K.byWord.preview),[['view','n'],['preview','n']]);
  assert.equal(K.pathway(K.byWord.useful)[0][1],'n');assert.equal(K.byWord.use.kk,'juz');
});
test('各字族沒有外來基底；每題三個不同選項，詞性一致，正解唯一', () => {
  for (const w of K.words) {
    assert.ok(K.family(w.root).includes(w));const options=K.choices(w);
    assert.equal(options.length,3);assert.equal(new Set(options.map(x=>x.en)).size,3);
    assert.equal(new Set(options.map(x=>x.zh)).size,3);assert.ok(options.every(o=>o.pos===w.pos));
    assert.equal(options.filter(o=>o===w).length,1);
  }
});
test('大考中心獨立、括號合列與表外有別；條目版本、KK 及頁碼可追溯', () => {
  assert.deepEqual(S.listed.agreement,[1,54,'agree(ment)']);
  assert.equal(S.listed.happiness,undefined);
  assert.match(S.ceecPage('agreement'),/#page=66$/);
  for (const id of new Set([...K.words.map(w=>w.word), ...Object.keys(K.probes),'nice'])) {
    assert.ok(S.revisions[id]>0);assert.ok(S.wiki(id).includes('oldid='+S.revisions[id]));
    assert.ok(S.kk(id).endsWith('='+id));
  }
});
test('假朋友判斷分清字母和詞素，nice 有獨立的歷史詞義', () => {
  assert.equal(K.probes.uncle.real,false);assert.equal(K.probes.under.real,false);
  assert.equal(K.probes.understate.real,true);assert.equal(K.probes.unhappy.real,true);
  assert.ok(K.data.history[5].includes('nescius'));
});
test('看到答案後無法累加預測；重複操作、無效事件、猜錯與回溯不污染舊記錄', () => {
  const start=K.newBook(), bad=K.choices(K.byWord.runner).find(w=>w.word!=='runner').word;
  assert.equal(K.observe(start,{type:'trace',word:'runner'}),null);
  assert.equal(K.observe(start,{type:'guess',word:'runner',choice:'invented'}),null);
  const miss=K.observe(start,{type:'guess',word:'runner',choice:bad});
  assert.ok(!miss.correct);assert.deepEqual(start.seen,[]);
  assert.equal(K.observe(miss.book,{type:'guess',word:'runner',choice:'runner'}),null);
  const replay=K.observe(miss.book,{type:'trace',word:'runner'});
  assert.deepEqual(replay.book.traced,['runner']);assert.deepEqual(miss.book.traced,[]);
  assert.equal(K.metrics(replay.book).rules,1);
  assert.deepEqual(K.observe(replay.book,{type:'trace',word:'runner'}).book.traced,['runner']);
  assert.ok(!K.observe(start,{type:'probe',word:'uncle',answer:true}).correct);
  assert.equal(K.observe(start,{type:'probe',word:'uncle',answer:0}),null);
  assert.equal(K.evidence(null),null);
});
console.log(total+' 組構詞核心測試通過。');
