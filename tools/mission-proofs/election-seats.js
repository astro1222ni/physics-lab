'use strict';
const assert = require('node:assert/strict');
const K = require('../../js/election-seats-core.js');
let tasks;
global.window = { ElectionSeats: K, LabMission: { register(slug, list) { tasks = list; } } };
require('../../js/missions/election-seats.js');
const seed = 11202026;
function generator(start) {
  let state = start >>> 0;
  return n => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return Math.floor(state / 4294967296 * n); };
}
function randomSettings(r) {
  const cuts = [0, r(1001), r(1001), r(1001), r(1001), 1000].sort((a, b) => a - b);
  return { votes: cuts.slice(1).map((c, i) => c - cuts[i]), house: 1 + r(80), threshold: r(101) / 10, spread: r(101) };
}
const payload = (s, m, method, act, p, round, next) => ({ s, m, method, act, p, round, next });
const event = d => ({ type: 'election', data: d });
const solutions = new Map(), hidden = tasks.filter(t => t.hidden), ordinary = tasks.filter(t => !t.hidden);
function collect(d) {
  const e = event(d);
  const hits = hidden.filter(t => t.check(e));
  assert.ok(hits.length <= 1, 'Two hidden missions at once: ' + hits.map(t => t.id));
  for (const t of [...ordinary.filter(t => t.check(e)), ...hits]) {
    if (!solutions.has(t.id)) solutions.set(t.id, { ...d.s, method: d.method, act: d.act, p: d.p, round: d.round });
  }
  return hits;
}
function exhaustive(s) {
  const m = K.analyze(s), next = K.lists(s.votes, s.house + 1, s.threshold);
  for (const method of K.METHODS) for (const p of [0, 1, 2, 3, 4]) {
    for (const act of ['inspect', 'verify', 'expand']) {
      if (act === 'expand' && method !== 'hare') continue;
      for (const round of act === 'verify' && method === 'district' ?
          Array.from({ length: s.house }, (_, i) => i + 1) : [s.house]) {
        collect(payload(s, m, method, act, p, round, next));
      }
    }
  }
}
const baseline = K.initial();
for (const t of tasks) assert.equal(t.check({ type: 'mount' }), false);
exhaustive(baseline);
assert.equal(solutions.size, 0, 'Initial model can award a mission');
const fixtures = [
  [[400, 300, 200, 51, 49], 34, 5, 55],
  [[556, 333, 111, 0, 0], 4, 0, 65],
  [[250, 250, 200, 200, 100], 20, 5, 0],
  [[320, 300, 200, 100, 80], 20, 5, 0],
  [[400, 300, 150, 100, 50], 37, 5, 70],
  [[400, 300, 150, 100, 50], 5, 5, 70],
  [[400, 300, 200, 100, 0], 6, 5, 30]
];
for (const [votes, house, threshold, spread] of fixtures) exhaustive({ votes, house, threshold, spread });
const r = generator(seed);
for (let i = 0; i < 50000 && solutions.size < tasks.length; i++) {
  const s = randomSettings(r);
  if (i % 4 === 0) {
    const cuts = [0, r(51), r(51), r(51), r(51), 50].sort((a, b) => a - b);
    s.votes = cuts.slice(1).map((v, j) => (v - cuts[j]) * 20);
    s.spread = i % 8 === 0 ? 0 : 95;
  }
  exhaustive(s);
}
assert.deepEqual(tasks.filter(t => !solutions.has(t.id)).map(t => t.id), [], 'Missing witnesses');
const verified = [];
for (const t of tasks) {
  const w = solutions.get(t.id), { method, act, p, round, ...s } = w;
  const m = K.analyze(s), next = K.lists(s.votes, s.house + 1, s.threshold);
  const d = payload(s, m, method, act, p, round, next);
  assert.ok(t.check(event(d)));
  assert.ok(!t.check(event({ ...d, act: 'edit' }))); // same numbers, observation not made
  assert.ok(!t.check(event({ ...d, s: baseline, m: K.analyze(baseline) })));
  if (t.hidden) assert.deepEqual(hidden.filter(x => x.check(event(d))).map(x => x.id), [t.id]);
  else {
    assert.ok(t.need({ last: () => d }).every(c => c[0] === true && c[1] && c[2]));
    assert.ok(t.need({ last: () => null }).every(c => c[0] === null));
  }
  // Keep the same confirmation, party, rule and round. A different, nondefault
  // election must fail for a substantive reason as well as for a missing action.
  const negativeRng = generator(seed + verified.length);
  let counter;
  for (let i = 0; i < 200 && !counter; i++) {
    const other = { ...randomSettings(negativeRng), house: s.house };
    const otherModel = K.analyze(other), larger = K.lists(other.votes, other.house + 1, other.threshold);
    const alt = payload(other, otherModel, method, act, p, round, larger);
    if (!t.check(event(alt))) counter = { ...other, seats: otherModel[method].seats };
  }
  if (!counter) {
    const even = { votes:[200,200,200,200,200], house:5, threshold:0, spread:0 };
    const em = K.analyze(even);
    const alt = payload(even, em, method, act, p, Math.min(round,5), K.lists(even.votes,6,0));
    assert.equal(t.check(event(alt)),false);
    counter = { ...even, round:alt.round, seats:em[method].seats };
  }
  verified.push({ id: t.id, level: t.level, ...w, counter, seats: m[method].seats, index: +m[method].index.toFixed(4),
    nextHare: next.hare.seats, listSeats: K.LIST.map(k => m[k].seats) });
}
const sample = generator(seed + 1);
let maxHidden = 0;
for (let i = 0; i < 22000; i++) {
  const s = randomSettings(sample), m = K.analyze(s), method = K.METHODS[sample(4)];
  const act = ['inspect', 'verify', method === 'hare' ? 'expand' : 'verify'][sample(3)];
  const next = act === 'expand' ? K.lists(s.votes, s.house + 1, s.threshold) : null;
  const hits = collect(payload(s, m, method, act, sample(5), 1 + sample(s.house), next));
  maxHidden = Math.max(maxHidden, hits.length);
}
const presets = [
  { votes: [405, 320, 175, 51, 49], house: 34, threshold: 5, spread: 65 },
  { votes: [556, 333, 111, 0, 0], house: 7, threshold: 0, spread: 50 },
  { votes: [277, 257, 226, 154, 86], house: 19, threshold: 5, spread: 85 }
];
const walk = generator(seed + 2), counts = Object.fromEntries(hidden.map(t => [t.id, 0]));
for (let run = 0; run < 150; run++) {
  let s = K.initial(), p = 0, method = 'hare', round = s.house;
  const found = new Set();
  for (let step = 0; step < 20; step++) {
    let act = 'edit';
    switch (walk(12)) {
      case 0: case 1: { const from = walk(5), to = (from + 1 + walk(4)) % 5;
        s = { ...s, votes: K.transfer(s.votes, from, to, walk(s.votes[from] + 1)) }; break; }
      case 2: s = { ...s, house: 1 + walk(80) }; round = s.house; break;
      case 3: s = { ...s, threshold: walk(101) / 10 }; break;
      case 4: s = { ...s, spread: walk(101) }; break;
      case 5: method = K.METHODS[walk(4)]; round = s.house; break;
      case 6: p = walk(5); break;
      case 7: round = 1 + walk(s.house); break;
      case 8: act = 'inspect'; break;
      case 9: act = 'verify'; break;
      case 10: act = method === 'hare' ? 'expand' : 'inspect'; break;
      case 11: s = presets[walk(3)]; round = s.house; break;
    }
    const m = K.analyze(s), next = act === 'expand' ? K.lists(s.votes, s.house + 1, s.threshold) : null;
    for (const t of collect(payload(s, m, method, act, p, round, next))) found.add(t.id);
  }
  for (const id of found) counts[id]++;
}
assert.ok(Object.values(counts).every(n => n / 150 < .02), JSON.stringify(counts));
const report = { seed, witnesses: verified, counterexamples: 'Same inputs, edit only; baseline; wrong event at mount.',
  scanned: 22000, maxHidden, randomWalks: 150, steps: 20, accidentalRuns: counts };
if (process.argv.includes('--json')) console.log(JSON.stringify(report, null, 2));
else {
  verified.forEach(w => console.log(w.id, JSON.stringify([w.votes, w.house, w.threshold, w.spread, w.method, w.act, w.p, w.round])));
  console.log('All 20 witnesses and counterexamples passed; 22000 states; max hidden:', maxHidden, '; 150 × 20 runs:', JSON.stringify(counts));
}
