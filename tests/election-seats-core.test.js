'use strict';
const assert = require('node:assert/strict');
const K = require('../js/election-seats-core.js');
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('✓', name); }
function close(a, b, eps = 1e-9) { assert.ok(Math.abs(a - b) < eps, a + ' ≠ ' + b); }
test('Single-member plurality counts each district once, with no majority requirement', () => {
  const m = K.plurality([[41, 39, 20], [30, 34, 36], [46, 44, 10]]);
  assert.deepEqual(m.seats, [2, 0, 1]);
  assert.deepEqual(m.districts.map(r => r.winner), [0, 2, 0]);
  assert.equal(m.districts[0].margin, 2);
});
test('Hare quotas 4.5, 3.1, 2.4 yield one extra seat to A', () => {
  const h = K.lists([45, 31, 24], 10, 0).hare;
  assert.deepEqual(h.base, [4, 3, 2]);
  assert.deepEqual(h.remainder, [50, 10, 40]);
  assert.deepEqual(h.seats, [5, 3, 2]);
});
test('European Parliament research briefing, table 1, eight D’Hondt seats', () => {
  const m = K.lists([10000, 6000, 1500], 8, 0);
  assert.deepEqual(m.dhondt.seats, [5, 3, 0]);
  assert.deepEqual(m.dhondt.rounds.map(r => r.winner), [0, 1, 0, 0, 1, 0, 0, 1]);
});
test('Standard Sainte-Laguë uses odd divisors from one, not a modified first divisor', () => {
  const m = K.lists([53, 32, 15], 5, 0);
  assert.deepEqual(m.sainte.rounds.map(r => r.winner), [0, 1, 0, 2, 1]);
  assert.deepEqual(m.sainte.seats, [2, 2, 1]);
  assert.deepEqual(m.dhondt.seats, [3, 2, 0]);
  assert.deepEqual(m.sainte.rounds[4].divisors, [5, 3, 3]);
});
test('Alabama paradox without ties, votes 5:3:1 at four and five seats', () => {
  const before = K.lists([5, 3, 1], 4, 0), after = K.lists([5, 3, 1], 5, 0);
  assert.deepEqual(before.hare.seats, [2, 1, 1]);
  assert.deepEqual(after.hare.seats, [3, 2, 0]);
  for (const m of ['dhondt', 'sainte']) assert.ok(after[m].seats.every((s, i) => s >= before[m].seats[i]));
  // Young, Fairness in Apportionment, Table 2 and the 22-seat comparison.
  const published = [7270000, 1230000, 2220000];
  assert.deepEqual(K.lists(published, 21, 0).hare.seats, [14, 3, 4]);
  assert.deepEqual(K.lists(published, 22, 0).hare.seats, [15, 2, 5]);
});
test('Exactly 5% qualifies, 4.9% does not, and the eligible denominator is recomputed', () => {
  const v = [800, 51, 50, 50, 49], m = K.lists(v, 34, 5);
  assert.deepEqual(m.eligible, [true, true, true, true, false]);
  assert.equal(m.hare.denominator, 951);
  assert.equal(K.lists(v, 34, 4.9).hare.denominator, 1000);
  for (const k of K.LIST) assert.equal(m[k].seats[4], 0);
  assert.deepEqual(K.lists([200, 200, 200, 200, 200], 1, 10).eligible, Array(5).fill(true));
});
test('Gallagher uses all votes, including excluded votes, in percentage points', () => {
  close(K.gallagher([60, 40], [3, 2]), 0);
  close(K.gallagher([50, 50], [3, 1]), 25);
  close(K.gallagher([950, 50], [10, 0]), 5);
});
test('Equal district turnout preserves national vote shares at every seat count', () => {
  for (const house of [1, 2, 3, 9, 34, 79, 80]) for (const spread of [0, 35, 100]) {
    const v = [321, 289, 254, 136, 0], m = K.geography(v, house, spread);
    assert.equal(K.sum(m.seats), house);
    for (const d of m.districts) { close(K.sum(d.shares), 100); assert.ok(d.shares.every(x => x >= 0)); }
    v.forEach((x, i) => close(K.sum(m.districts.map(d => d.shares[i])) / house, x / 10));
    if (!spread || house === 1) assert.deepEqual(m.seats, [house, 0, 0, 0, 0]);
  }
});
test('Model ties use A–E consistently, zero votes get no list seats, one-party limit', () => {
  assert.deepEqual(K.plurality([[40, 40, 20]]).districts[0].tied, [true, true, false]);
  assert.equal(K.plurality([[40, 40, 20]]).districts[0].winner, 0);
  for (const m of K.LIST) {
    assert.deepEqual(K.lists([1, 1, 0], 1, 0)[m].seats, [1, 0, 0]);
    assert.deepEqual(K.lists([0, 1000, 0], 80, 10)[m].seats, [0, 80, 0]);
  }
});
test('Changing only the threshold leaves every district unchanged', () => {
  const s = K.initial();
  assert.deepEqual(K.analyze({ ...s, threshold: 0 }).district, K.analyze({ ...s, threshold: 10 }).district);
});
test('Seat totals, Hare quota and divisor house monotonicity on a vote grid', () => {
  for (const a of [0, 3, 12, 24, 57, 99]) for (const n of [1, 2, 7, 21, 53, 80]) {
    const v = [a, 100 - a, 67, 14, 5], m = K.lists(v, n, 5), next = K.lists(v, n + 1, 5);
    for (const k of K.LIST) {
      assert.equal(K.sum(m[k].seats), n);
      assert.ok(m[k].seats.every(Number.isInteger));
    }
    for (const k of ['dhondt', 'sainte']) assert.ok(next[k].seats.every((x, i) => x >= m[k].seats[i]));
    m.hare.seats.forEach((s, i) => { const q = (m.eligible[i] ? v[i] : 0) * n / m.hare.denominator;
      assert.ok(s >= Math.floor(q) && s <= Math.ceil(q)); });
  }
});
test('Seat coordinates, party ownership and vote transfers conserve their quantities', () => {
  for (let n = 1; n <= 81; n++) {
    const xy = K.layout(n);
    assert.equal(xy.length, n);
    assert.equal(new Set(xy.map(p => [p.x, p.z].join(','))).size, n);
    assert.ok(xy.every((p, i) => p.z >= 0 && (!i || p.angle >= xy[i - 1].angle)));
  }
  const v = [200, 300, 100, 350, 50];
  assert.deepEqual(K.transfer(v, 4, 0, 60), [250, 300, 100, 350, 0]);
  assert.deepEqual(K.transfer(v, 1, 2, 1), [200, 299, 101, 350, 50]);
  assert.deepEqual(v, [200, 300, 100, 350, 50]);
  assert.deepEqual(K.owners([2, 0, 1]), [0, 0, 2]);
});
test('Reject nonsensical inputs instead of assigning fictional seats', () => {
  for (const args of [[[0, 0], 4, 5], [[-1, 2], 4, 0], [[1, 2], 0, 0], [[1, 2], 2, 11]]) {
    assert.throws(() => K.lists(...args), RangeError);
  }
  assert.throws(() => K.analyze({ ...K.initial(), spread: 101 }), RangeError);
});
console.log(passed + ' core test groups passed');
