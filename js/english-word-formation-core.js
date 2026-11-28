/* Attested recipes, spelling contrasts and the student's observation notebook. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./data/english-word-formation-lexicon'));
  else root.WordFormationCore = factory(root.WordFormationLexicon);
})(typeof globalThis === 'object' ? globalThis : this, function (data) {
  'use strict';
  const roles = ['prefix', 'root', 'suffix'];
  const parts = {};
  for (const [key, rows] of [['prefix', data.prefixes], ['root', data.roots], ['suffix', data.suffixes]]) {
    parts[key] = Object.fromEntries(rows.map(([id, label, zh, en, origin, ref]) =>
      [id, { id, label, zh, en, origin, ref }]));
  }
  const words = Object.entries(data.groups).flatMap(([base, rows]) => {
    return rows.map(([word, prefix, suffix, pos, kk, zh, en]) => ({ word, prefix, root: base, suffix, pos, kk, zh, en }));
  });
  const byWord = Object.fromEntries(words.map(w => [w.word, w]));
  const key = s => [s.prefix, s.root, s.suffix].join('|');
  const byRecipe = new Map(words.map(w => [key(w), w]));
  const family = base => words.filter(w => w.root === base);
  const find = s => byRecipe.get(key(s)) || null;
  const posNames = { n:['名詞','noun'], v:['動詞','verb'], adj:['形容詞','adjective'], adv:['副詞','adverb'], prep:['介系詞','preposition'] };
  const ruleNames = {
    join:['直接接合','Join as written'], drop:['去掉字尾 e','Drop final e'],
    double:['雙寫末子音','Double the final consonant'], y:['把 y 改成 i','Change y to i'],
    assimilate:['否定字首同化','Assimilate the negative prefix']
  };
  const ruleNotes = {
    join:['這組保留所選詞素的字母。','These parts keep their letters.'],
    drop:['在這組字裡，不發音的字尾 e 遇到母音起頭的字尾時脫落。','Here the silent final e drops before a vowel-initial suffix.'],
    double:['這些單音節基底以一個短母音加一個子音字母收尾。接母音開頭的字尾時，末子音字母雙寫。','These one-syllable bases end in one short vowel and one consonant letter. The final letter doubles before a vowel-initial suffix.'],
    y:['這裡 y 前面是子音字母。接 -ness 或 -ly 時，y 改成 i。','Here a consonant letter precedes y. Before -ness or -ly, the y changes to i.'],
    assimilate:['源自拉丁語的否定字首 in- 在這些詞的 p 前寫 im-，在 l 前寫 il-，在 r 前寫 ir-。','In these words the Latin negative prefix in- appears as im- before p, il- before l, and ir- before r.']
  };
  function spelling(w) {
    const a = [w.prefix, w.root, w.suffix];
    const b = a.slice();
    let rule = 'join', slot = 1, before = '', after = '';
    if (w.prefix === 'in') {
      rule = 'assimilate'; slot = 0; before = 'n';
      after = {p:'m',l:'l',r:'r'}[w.root[0]];
    } else if (['run','plan'].includes(w.root) && ['er','ing'].includes(w.suffix)) {
      rule = 'double'; after = w.root.slice(-1);
    } else if (w.root === 'happy' && ['ness','ly'].includes(w.suffix)) {
      rule = 'y'; before = 'y'; after = 'i';
    } else if (['use','write','move'].includes(w.root) && ['er','able'].includes(w.suffix)) {
      rule = 'drop'; before = 'e';
    }
    if (rule !== 'join') {
      const source = a[slot];
      b[slot] = source.slice(0, source.length - before.length) + after;
    }
    return { rule, slot, before, after, original:a, edited:b, word:b.join('') };
  }
  // These suffixes select a noun sense of a multi-category base for the given reading.
  function basePos(w) {
    if (['port','phone','scope'].includes(w.root)) return null;
    if (w.suffix==='al') return 'n';
    if (['ful','less','ship','hood','ish'].includes(w.suffix)) return 'n';
    if (['er','or','ive','ion','ation'].includes(w.suffix)) return 'v';
    return byWord[w.root]?.pos || null;
  }
  function pathway(w) {
    if (!w) return [];
    const path = [[parts.root[w.root].label, basePos(w)]];
    if (!w.prefix && !w.suffix) return [[w.word,w.pos]];
    if (w.prefix && w.suffix) {
      const suffixFirst = ['unbreakable','unhelpful','unusable','international'].includes(w.word);
      const middle = find({root:w.root, prefix:suffixFirst ? '' : w.prefix, suffix:suffixFirst ? w.suffix : ''});
      if (middle) path.push([middle.word,middle.pos]);
    }
    path.push([w.word,w.pos]);
    return path;
  }
  function choices(w) {
    // Keep the same part of speech so that grammar alone cannot give away the meaning.
    const index = words.indexOf(w);
    const pool = words.filter(x => x.pos === w.pos && x.root !== w.root);
    const start = (index * 11 + 3) % pool.length;
    const options = [pool[start], pool[(start + Math.ceil(pool.length / 2)) % pool.length]];
    options.splice((index * 7 + 1) % 3, 0, w);
    return options;
  }
  const probes = Object.fromEntries(data.probes.map(([word, prefix, real, pos, kk, zh, en, whyZh, whyEn]) =>
    [word, {word,prefix,real,pos,kk,zh,en,whyZh,whyEn}]));
  function newBook() {
    return {seen:[], inferred:[], traced:[], probed:[], history:false};
  }
  const add = (list, id) => list.includes(id) ? list : [...list,id];
  function observe(book, event) {
    const w = byWord[event.word], probe = probes[event.word];
    let next = {...book};
    let correct = false;
    if (event.type === 'guess' && w && !book.seen.includes(w.word)) {
      if (!choices(w).some(option => option.word === event.choice)) return null;
      correct = event.choice === w.word;
      next.seen = add(book.seen,w.word);
      if (correct) next.inferred = add(book.inferred,w.word);
    } else if (event.type === 'lookup' && w) {
      next.seen = add(book.seen,w.word);
    } else if (event.type === 'trace' && w && book.seen.includes(w.word) && (w.prefix || w.suffix)) {
      next.traced = add(book.traced,w.word);
    } else if (event.type === 'probe' && probe && typeof event.answer === 'boolean') {
      correct = event.answer === probe.real;
      if (correct) next.probed = add(book.probed,probe.word);
    } else if (event.type === 'history' && event.word === 'nice') {
      next.history = true;
    } else return null;
    return {book:next, type:event.type, word:event.word, correct};
  }
  function metrics(book) {
    const seen = book.seen.map(w => byWord[w]), guessed = book.inferred.map(w => byWord[w]);
    const traced = book.traced.map(w => byWord[w]);
    const distinct = arr => new Set(arr).size;
    const countPos = arr => distinct(arr.map(w => w.pos));
    const counts = arr => Object.keys(parts.root).map(r => countPos(arr.filter(w => w.root === r)));
    const rules = traced.map(w => spelling(w).rule);
    const tracedBy = (rule, field) => distinct(traced.filter(w => spelling(w).rule === rule).map(w => w[field]));
    const both = (root, suffixes) => suffixes.every(s => traced.some(w => w.root === root && w.suffix === s));
    const unchanged = traced.filter(w => spelling(w).rule === 'join' && w.suffix);
    const contrast = traced.some(w => spelling(w).rule !== 'join' && unchanged.some(u => u.suffix === w.suffix && u.root !== w.root));
    return {
      built:seen.filter(w => w.prefix || w.suffix).length, guessed:guessed.filter(w => w.prefix || w.suffix).length,
      maxPos:Math.max(...counts(seen)), richFamilies:counts(guessed).filter(n => n >= 3).length,
      rules:distinct(rules.filter(r => r !== 'join')), contrast,
      dropRoots:tracedBy('drop','root'), formsIn:tracedBy('assimilate','root'),
      pairedDouble:['run','plan'].some(r => both(r,['er','ing'])), pairedY:both('happy',['ly','ness']),
      GreekBases:distinct(guessed.filter(w => ['scope','phone'].includes(w.root)).map(w => w.root)),
      GreekFronts:distinct(guessed.filter(w => ['scope','phone'].includes(w.root)).map(w => w.prefix)),
      traps:book.probed.filter(id => !probes[id].real).length, genuine:book.probed.filter(id => probes[id].real).length,
      genuineForms:distinct(book.probed.filter(id=>probes[id].real).map(id=>probes[id].prefix))
    };
  }
  function evidence(result) {
    if (!result) return null;
    const {book, type:act, word, correct} = result, w = byWord[word];
    const sameDouble = w && ['er','ing'].every(s => book.traced.some(id => byWord[id].root===w.root && byWord[id].suffix===s));
    return { ...metrics(book), act, word, correct, root:w?.root, rule:w && spelling(w).rule,
      sameDouble:!!sameDouble, real:probes[word]?.real, inferred:book.inferred, history:book.history };
  }
  return { data, roles, parts, posNames, ruleNames, ruleNotes, words, byWord, find, family, probes,
    spelling, pathway, choices, newBook, observe, metrics, evidence, defaultWord:'unbreakable' };
});
