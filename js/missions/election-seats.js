/* Only an explicit inspection evaluates missions. The model itself is immutable during a check. */
(function () {
  'use strict';
  if (!window.LabMission) return;
  const K = window.ElectionSeats, slug = 'election-seats';
  const pair = (zh, en) => ({ zh, en });
  const changed = ['改動得票、席數、門檻或地域差異。', 'Change the votes, house size, threshold or regional variation.', d => K.isChanged(d.s)];
  const name = { district: ['單一選區', 'District plurality'], hare: ['最大餘數', 'Hare'], dhondt: ['頓特', 'D’Hondt'], sainte: ['聖拉古', 'Sainte-Laguë'] };
  const use = k => ['選「' + name[k][0] + '」。', 'Select ' + name[k][1] + '.', d => d.method === k];
  const inspect = ['按「核對票席差」。', 'Press Check seat gap.', d => d.act === 'inspect'];
  const verify = ['按「核對分席」。', 'Press Check allocation.', d => d.act === 'verify'];
  const expand = ['按「多一席試算」。', 'Press Try one more seat.', d => d.act === 'expand'];
  const vote = d => d.s.votes[d.p] / 10;
  const seats = d => d.m[d.method].seats[d.p];
  const gap = d => 100 * seats(d) / d.s.house - vote(d);
  const district = d => d.m.district.districts[d.round - 1];
  const last = d => d.m[d.method].rounds[d.round - 1];
  const remainderSeat = d => d.m.hare.seats[d.p] > d.m.hare.base[d.p];
  const cutoffPair = d => d.s.votes.some((v, i) => v > 0 && !d.m.eligible[i] && d.s.threshold - v / 10 <= .201) &&
    d.m.eligible[d.p] && vote(d) > d.s.threshold && vote(d) - d.s.threshold <= .201 && seats(d) > 0;
  const task = (id, level, title, desc, conditions) => {
    const rules = [changed, ...conditions];
    return { id: slug + '-' + id, level, title: pair(...title), desc: pair(...desc),
      check: e => e.type === 'election' && !!e.data && rules.every(c => c[2](e.data)),
      need(ctx) {
        const d = ctx.last('election');
        return rules.map(([zh, en, predicate]) => [d ? !!predicate(d) : null, zh, en]);
      } };
  };
  function secret(id, level, riddle, method, act, predicate) {
    return { id: slug + '-h' + id, level, hidden: true, riddle: pair(...riddle),
      check: e => e.type === 'election' && !!e.data && e.data.act === act && e.data.method === method &&
        K.isChanged(e.data.s) && predicate(e.data) };
  }
  const tasks = [
    task(1, 1, ['一票與一席', 'Votes and seats'], ['改一項設定，選一個黨核對票席差，找出至少 1 個百分點的落差。', 'Change a setting and check a party whose seat share differs from its vote share by at least one point.'],
      [inspect, ['票席差的絕對值至少 1 個百分點。', 'Find an absolute gap of at least one point.', d => Math.abs(gap(d)) >= 1]]),
    task(2, 2, ['小數也有一席', 'A seat from a fraction'], ['用最大餘數法找出靠餘數多分到一席的黨，核對分席。', 'Find a party that earns a remainder seat under Hare. Check its allocation.'],
      [use('hare'), verify, ['所選黨拿到餘數席。', 'Select a party awarded a remainder seat.', remainderSeat]]),
    task(3, 3, ['四成票能過半嗎？', 'A majority on four tenths'], ['讓一個得票 38% 至 42% 的黨贏過半選區，核對該黨票席差。', 'Give a party 38–42% of the votes and a majority of the districts. Check its seat gap.'],
      [use('district'), inspect, ['得票介於 38% 與 42%。', 'Vote share from 38% to 42%.', d => vote(d) >= 38 && vote(d) <= 42],
        ['取得過半席次。', 'Win more than half the seats.', d => 2 * seats(d) > d.s.house]]),
    task(4, 4, ['門檻的兩側', 'Either side of the cutoff'], ['兩黨分別在門檻上下 0.2 個百分點內，一黨出局、一黨有席。用最大餘數法核對剛過門檻那一黨的票席差。', 'Place two parties within 0.2 points on opposite sides of the threshold. Under Hare, check the gap for the one just above it after it earns a seat.'],
      [use('hare'), inspect, ['一黨差一點未達門檻，所選黨略高於門檻且有席。', 'One party narrowly misses the cutoff and the selected party just clears it and wins a seat.', d => d.method === 'hare' && cutoffPair(d)]]),
    task(5, 5, ['除數換了，席次呢？', 'A different divisor'], ['在頓特法下，找出票數居首、比最大餘數法多拿至少一席的黨，核對票席差。', 'Under D’Hondt, check a leading party that earns at least one more seat than under Hare.'],
      [use('dhondt'), inspect, ['票數居首，頓特席數高於最大餘數。', 'Lead the vote and win more seats under D’Hondt than under Hare.', d => d.s.votes[d.p] === Math.max(...d.s.votes) && d.m.dhondt.seats[d.p] > d.m.hare.seats[d.p]]]),
    task(6, 6, ['縮短全院落差', 'Narrow the chamber-wide gap'], ['讓聖拉古法的 Gallagher 指數比單一選區低至少 15 點，再核對票席差。', 'Make the Sainte-Laguë index at least 15 points lower than district plurality. Check a seat gap.'],
      [use('sainte'), inspect, ['兩個指數相差至少 15 點。', 'The indices differ by at least 15 points.', d => d.m.district.index - d.m.sainte.index >= 15]]),
    task(7, 7, ['地方的第一名', 'A local plurality'], ['選一個全國票數落後的黨，找出它在地方不到半數票卻獨勝的選區，核對分席。', 'Find a party behind the national leader that wins a district with less than half of the votes there. Check that district.'],
      [use('district'), verify, ['本區獨勝、未過半，全國有其他黨更多票。', 'Win the district with under 50% there, behind another party nationally.', d => {
        const r = district(d);
        return r.winner === d.p && r.margin > 1e-8 && r.shares[d.p] < 50 && d.s.votes[d.p] < Math.max(...d.s.votes);
      }]]),
    task(8, 8, ['每一黨都有席', 'A close fit for five'], ['讓五黨都分到席次，最大餘數法的 Gallagher 指數低於 1，再核對票席差。', 'Give all five parties a seat under Hare with an index below 1. Check a seat gap.'],
      [use('hare'), inspect, ['五黨都有席，指數低於 1。', 'All five parties have seats and the index is below 1.', d => d.m.hare.seats.every(v => v > 0) && d.m.hare.index < 1]]),
    task(9, 9, ['一份選票，三份名冊', 'Three different lists'], ['讓三種比例代表算法各有不同的席次向量。在任一比例代表列核對分席。', 'Find votes giving three pairwise different list allocations. Check allocation under any list method.'],
      [verify, ['所選制度是比例代表，三份結果兩兩不同。', 'Select a list method and make all three list allocations different.', d => d.method !== 'district' && K.distinctLists(d.m) === 3]]),
    task(10, 10, ['多一席的多數', 'A one-seat majority'], ['用最大餘數法，選一個得票和席次都未過半的黨；用「多一席試算」讓全院多一席後，它剛好過半。', 'Use Hare and select a party below 50% of the vote. Try one more seat and turn its non-majority into a majority.'],
      [use('hare'), expand, ['黨票未過半；原來未得席次多數，增席後過半。', 'Below 50% of votes, no current seat majority, then a majority in the larger house.', d =>
        !!d.next && vote(d) < 50 && 2 * d.m.hare.seats[d.p] <= d.s.house && 2 * d.next.hare.seats[d.p] > d.s.house + 1]])
  ];
  tasks.push(
    secret(1, 3, ['掌聲很響，走廊很長。', 'The applause echoes down an empty corridor.'], 'district', 'inspect',
      d => vote(d) >= 25 && seats(d) === 0 && d.s.house >= 10 && d.s.votes[d.p] < Math.max(...d.s.votes)),
    secret(2, 4, ['稀疏的墨，也能塗滿一頁。', 'A little ink can cover a page.'], 'district', 'inspect',
      d => vote(d) < 35 && seats(d) === d.s.house && d.s.house >= 10 &&
        d.s.votes.every((v, i) => i === d.p || v < d.s.votes[d.p])),
    secret(3, 4, ['兩個影子同時抵達門口。', 'Two shadows reach the door together.'], 'district', 'verify',
      d => d.s.house >= 5 && district(d).winner === d.p && district(d).tied.filter(Boolean).length > 1),
    secret(4, 6, ['小巷裡的終點線很細。', 'A fine finish line crosses the side street.'], 'district', 'verify',
      d => district(d).winner === d.p && district(d).margin > 1e-8 && district(d).margin < .15 &&
        d.s.votes.filter(v => v > d.s.votes[d.p]).length >= 2),
    secret(5, 6, ['門框剛好收下一封信。', 'One envelope fits the doorframe exactly.'], 'hare', 'inspect',
      d => vote(d) > 0 && vote(d) === d.s.threshold && seats(d) >= 2 && remainderSeat(d)),
    secret(6, 7, ['進了門，仍站著聽。', 'Inside the chamber, one listener stands.'], 'hare', 'inspect',
      d => d.m.eligible[d.p] && seats(d) === 0 && d.s.votes[d.p] * d.s.house > .5 * d.m.hare.denominator),
    secret(7, 7, ['兩道算式，在最後一格相遇。', 'Two calculations meet in the final square.'], 'dhondt', 'verify',
      d => d.round === d.s.house && last(d).winner === d.p && last(d).tied.filter(Boolean).length > 1 &&
        d.m.dhondt.seats.filter(Boolean).length >= 3),
    secret(8, 8, ['第三條岔路又分了一次。', 'The third road forks once more.'], 'sainte', 'verify',
      d => d.round === d.s.house && last(d).winner === d.p && last(d).divisors[d.p] >= 3 &&
        seats(d) > d.m.dhondt.seats[d.p] && K.distinctLists(d.m) === 3),
    secret(9, 9, ['廳堂擴建那天，有人搬了出去。', 'On opening day someone moves out.'], 'hare', 'expand',
      d => !!d.next && d.next.hare.seats[d.p] < seats(d)),
    secret(10, 10, ['三封邀請函，地址都不同。', 'Three invitations, three addresses.'], 'hare', 'expand', d => {
      if (!d.next) return false;
      const gains = K.LIST.map(k => d.next[k].seats.map((s, i) => s - d.m[k].seats[i]));
      return gains.every(a => a.every(v => v >= 0)) && gains[0][d.p] === 1 &&
        new Set(gains.map(a => a.indexOf(1))).size === 3;
    })
  );
  window.LabMission.register(slug, tasks);
})();
