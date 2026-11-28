/* Votes are integer weights. The UI uses 1,000 ballot units (one unit = 0.1%).
 * No intermediate rounding in allocations. Model ties follow the party order. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ElectionSeats = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const METHODS = ['district', 'hare', 'dhondt', 'sainte'];
  const LIST = METHODS.slice(1);
  const sum = a => a.reduce((x, y) => x + y, 0);
  const initial = () => ({ votes: [392, 293, 172, 94, 49], house: 34, threshold: 5, spread: 65 });
  function validate(votes, house, threshold) {
    if (!Array.isArray(votes) || !votes.length || votes.some(v => !Number.isSafeInteger(v) || v < 0) ||
        !sum(votes) || !Number.isInteger(house) || house < 1 || !Number.isFinite(threshold) ||
        threshold < 0 || threshold > 10 || !Number.isSafeInteger(sum(votes) * Math.max(1000, 2 * house + 1))) {
      throw new RangeError('Invalid ballot weights, house size or list threshold');
    }
  }
  function qualify(votes, threshold) {
    const total = sum(votes);
    // The threshold control is in tenths of a percentage point, inclusive.
    const tenths = Math.round(threshold * 10);
    return votes.map(v => v > 0 && v * 1000 >= total * tenths);
  }
  function hare(votes, house, eligible) {
    const weights = votes.map((v, i) => eligible[i] ? v : 0);
    const denominator = sum(weights);
    const base = weights.map(v => Math.floor(v * house / denominator));
    const remainder = weights.map(v => v * house % denominator);
    const order = votes.map((_, i) => i).filter(i => eligible[i])
      .sort((a, b) => remainder[b] - remainder[a] || a - b);
    const seats = base.slice();
    for (const i of order.slice(0, house - sum(base))) seats[i]++;
    return { seats, base, remainder, denominator, order };
  }
  function highest(votes, house, eligible, odd) {
    const seats = votes.map(() => 0), rounds = [];
    for (let r = 0; r < house; r++) {
      const divisors = seats.map(s => 1 + s * (odd ? 2 : 1));
      let winner = -1;
      for (let i = 0; i < votes.length; i++) {
        if (eligible[i] && (winner < 0 || votes[i] * divisors[winner] > votes[winner] * divisors[i])) winner = i;
      }
      const tied = votes.map((v, i) => eligible[i] && v * divisors[winner] === votes[winner] * divisors[i]);
      seats[winner]++;
      rounds.push({ winner, divisors, tied });
    }
    return { seats, rounds };
  }
  function plurality(rows) {
    const seats = rows[0].map(() => 0);
    const districts = rows.map(shares => {
      const top = Math.max(...shares);
      const tied = shares.map(s => top - s < 1e-10);
      const winner = tied.indexOf(true);
      const ordered = shares.slice().sort((a, b) => b - a);
      seats[winner]++;
      return { shares, winner, tied, margin: top - (ordered[1] ?? top) };
    });
    return { seats, districts };
  }
  function geography(votes, house, spread) {
    const total = sum(votes), p = votes.map(v => v / total), rows = [];
    // Equally spaced districts have mean wave zero. Centering within a district
    // also preserves its turnout. Since |wave - center| <= 2, every share is nonnegative.
    for (let d = 0; d < house; d++) {
      const wave = p.map((_, i) => house === 1 ? 0 :
        Math.cos(2 * Math.PI * ((d + 0.5) / house - i / p.length)));
      const center = sum(wave.map((u, i) => p[i] * u));
      rows.push(p.map((v, i) => 100 * v * (1 + spread / 200 * (wave[i] - center))));
    }
    return plurality(rows);
  }
  function gallagher(votes, seats) {
    const total = sum(votes), house = sum(seats);
    return Math.sqrt(sum(seats.map((s, i) => (100 * s / house - 100 * votes[i] / total) ** 2)) / 2);
  }
  function lists(votes, house, threshold) {
    validate(votes, house, threshold);
    const eligible = qualify(votes, threshold);
    if (!eligible.some(Boolean)) throw new RangeError('No qualifying list');
    return { eligible, hare: hare(votes, house, eligible), dhondt: highest(votes, house, eligible, false),
      sainte: highest(votes, house, eligible, true) };
  }
  function analyze(settings) {
    const { votes, house, threshold, spread } = settings;
    if (!Number.isFinite(spread) || spread < 0 || spread > 100) throw new RangeError('Invalid regional variation');
    const result = lists(votes, house, threshold);
    result.district = geography(votes, house, spread);
    for (const key of METHODS) result[key].index = gallagher(votes, result[key].seats);
    return result;
  }
  function transfer(votes, from, to, units) {
    const copy = votes.slice();
    if (from !== to) {
      const n = Math.max(0, Math.min(votes[from], Math.round(units)));
      copy[from] -= n;
      copy[to] += n;
    }
    return copy;
  }
  function isChanged(s) {
    const start = initial();
    return s.house !== start.house || s.threshold !== start.threshold || s.spread !== start.spread ||
      s.votes.some((v, i) => v !== start.votes[i]);
  }
  function distinctLists(model) {
    return new Set(LIST.map(m => model[m].seats.join(','))).size;
  }
  // Seat coordinates shared by the plan and the 3D model. Allocate ring capacity
  // by arc length, then sort by azimuth so parties occupy contiguous wedges.
  function layout(n) {
    const rings = Math.max(1, Math.min(5, Math.round(Math.sqrt(n / 3))));
    const weights = Array.from({ length: rings }, (_, r) => 7 + r * 2);
    const counts = hare(weights, n, weights.map(() => true)).seats, points = [];
    for (let row = 0; row < rings; row++) {
      const radius = rings === 1 ? .72 : .46 + .48 * row / (rings - 1);
      for (let j = 0; j < counts[row]; j++) {
        const angle = Math.PI * (j + .5) / counts[row];
        points.push({ x: -radius * Math.cos(angle), z: radius * Math.sin(angle), radius, angle, row });
      }
    }
    return points.sort((a, b) => a.angle - b.angle || a.row - b.row);
  }
  const owners = seats => seats.flatMap((count, i) => Array(count).fill(i));
  return { METHODS, LIST, initial, sum, qualify, lists, plurality, geography, gallagher, analyze,
    transfer, isChanged, distinctLists, layout, owners };
});
