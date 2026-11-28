(function () {
  'use strict';
  const K = window.ElectionSeats, Art = window.ElectionChamber, D = window.LabDraw;
  const T = (zh, en) => LabSettings.t(zh, en);
  const $ = id => document.getElementById(id);
  const slug = 'election-seats', names = ['甲', '乙', '丙', '丁', '戊'];
  const label = i => T(names[i] + '黨', 'Party ' + Art.letter(i));
  const methods = { district: ['單一選區', 'District plurality'], hare: ['最大餘數', 'Hare'],
    dhondt: ['頓特', 'D’Hondt'], sainte: ['聖拉古', 'Sainte-Laguë'] };
  const methodName = k => T(...methods[k]);
  const scenarios = {
    start: K.initial(),
    edge: { votes: [405, 320, 175, 51, 49], house: 34, threshold: 5, spread: 65 },
    small: { votes: [556, 333, 111, 0, 0], house: 7, threshold: 0, spread: 50 },
    close: { votes: [277, 257, 226, 154, 86], house: 19, threshold: 5, spread: 85 }
  };
  let s = K.initial(), m = K.analyze(s), selected = 0, partner = 1, method = 'hare', round = s.house;
  let three = null, view = 'plan', viewToken = 0, drawing = 0, patterns = [], picked = null;
  let syncing = false, sound = false, gapOpen = false, auditMode = '', lastEvent = null;
  const done = [false, false, false, false, false], ctx = $('cv').getContext('2d');
  const pct = n => n.toFixed(1) + '%';
  const signed = n => (n > .049 ? '+' : n < -.049 ? '−' : '') + Math.abs(n).toFixed(1);
  const el = (tag, value, cls) => {
    const node = document.createElement(tag);
    if (value != null) node.textContent = value;
    if (cls) node.className = cls;
    return node;
  };
  const choices = (select, entries, chosen) => {
    select.replaceChildren(...entries.map(([key, value]) => new Option(value, String(key))));
    select.value = String(chosen);
  };
  function table(id, headings, rows, emphasize) {
    const head = document.createElement('thead'), hr = head.insertRow();
    headings.forEach(h => { const th = el('th', h); th.scope = 'col'; hr.append(th); });
    const body = document.createElement('tbody');
    rows.forEach((cells, i) => {
      const tr = body.insertRow(); if (i === emphasize) tr.className = 'opt-row';
      cells.forEach((c, j) => {
        const cell = el(j ? 'td' : 'th', c); if (!j) cell.scope = 'row'; tr.append(cell);
      });
    });
    $(id).replaceChildren(head, body);
  }
  function setRange(id, value, suffix = '', max) {
    const input = $(id);
    if (max != null) input.max = max;
    if (LabNum.value(input) !== value) { LabNum.clear(input); input.value = value; }
    const out = input.closest('.slider').querySelector('output');
    if (!out.dataset.editing) out.textContent = (id === 'share' || id === 'threshold' ? value.toFixed(1) : value) + suffix;
  }
  function makeTickets() {
    names.forEach((_, i) => {
      const btn = el('button', null, 'ticket'); btn.type = 'button'; btn.dataset.party = i;
      const top = el('span', null, 'ticket-top');
      top.append(el('i', null, 'swatch party-' + Art.letter(i).toLowerCase()), el('span', T(names[i] + ' ' + Art.letter(i), Art.letter(i))));
      btn.append(top, el('b')); $('tickets').append(btn);
      btn.addEventListener('click', e => { if (e.detail === 0 || !dragged) chooseParty(i); });
    });
  }
  function updateTickets() {
    [...$('tickets').children].forEach((b, i) => {
      b.lastChild.textContent = pct(s.votes[i] / 10); b.setAttribute('aria-pressed', String(i === selected));
      b.setAttribute('aria-label', label(i) + ' ' + pct(s.votes[i] / 10));
    });
  }
  function buildBars() {
    ['votes', ...K.METHODS].forEach(k => {
      const isVote = k === 'votes', row = el(isVote ? 'div' : 'button', null, 'bar-row' + (isVote ? ' bar-ref' : ''));
      if (!isVote) { row.type = 'button'; row.addEventListener('click', () => chooseMethod(k)); }
      row.dataset.rule = k;
      const stack = el('span', null, 'stack');
      stack.setAttribute('aria-hidden', 'true');
      names.forEach((_, i) => stack.append(el('i', null, 'party-' + Art.letter(i).toLowerCase())));
      row.append(el('span', isVote ? T('全國得票', 'National votes') : methodName(k), 'bar-name'), stack, el('span', '', 'bar-value'));
      $('bars').append(row);
    });
  }
  function bars() {
    for (const row of $('bars').children) {
      const k = row.dataset.rule, isVote = k === 'votes', counts = isVote ? s.votes : m[k].seats;
      const total = K.sum(counts);
      Array.from(row.children[1].children).forEach((seg, i) => { seg.style.width = (100 * counts[i] / total) + '%'; });
      row.lastChild.textContent = isVote ? '100%' : m[k].index.toFixed(2);
      if (!isVote) {
        row.setAttribute('aria-pressed', String(k === method));
        row.setAttribute('aria-label', methodName(k) + ' · Gallagher ' + m[k].index.toFixed(2) + ' · A–E ' + counts.join(', '));
      }
    }
    table('matrix', [T('制度', 'Rule'), ...names.map((_, i) => Art.letter(i))],
      K.METHODS.map(k => [methodName(k), ...m[k].seats]), K.METHODS.indexOf(method));
    table('gapMatrix', [T('制度', 'Rule'), ...names.map((_, i) => Art.letter(i))],
      K.METHODS.map(k => [methodName(k), ...m[k].seats.map((n, i) => signed(100 * n / s.house - s.votes[i] / 10))]),
      K.METHODS.indexOf(method));
  }
  const selectedSeats = () => m[method].seats[selected];
  const delta = () => 100 * selectedSeats() / s.house - s.votes[selected] / 10;
  function updateReadings() {
    $('seatTitle').textContent = methodName(method) + ' · ' + s.house + T(' 席', ' seats');
    $('vRead').textContent = pct(s.votes[selected] / 10);
    $('sRead').textContent = selectedSeats() + ' / ' + s.house;
    $('gRead').textContent = signed(delta());
    $('gapNote').hidden = !gapOpen;
    if (gapOpen) $('gapNote').textContent = label(selected) + ' · ' + methodName(method) + ' · ' +
      pct(100 * selectedSeats() / s.house) + ' − ' + pct(s.votes[selected] / 10) + ' = ' + signed(delta()) + T(' 個百分點', ' pp');
    $('soundBtn').textContent = sound ? T('音效開', 'Sound on') : T('音效關', 'Sound off');
    $('soundBtn').setAttribute('aria-pressed', String(sound));
    $('cv').setAttribute('aria-label', $('seatTitle').textContent + ' · A–E ' + m[method].seats.join(', '));
  }
  function ledger() {
    const h = m.hare, district = m.district.districts[round - 1], isHare = method === 'hare';
    const head = [T('黨', 'Party')], rows = [], no = '—';
    $('roundField').hidden = isHare; $('expand').hidden = !isHare;
    $('roundLabel').textContent = method === 'district' ? T('選區編號', 'District number') : T('分配第幾席', 'Seat round');
    setRange('round', round, '', s.house);
    if (isHare) {
      head.push(T('理想席', 'Quota'), T('整數', 'Whole'), T('餘數席', 'Extra'), T('席數', 'Seats'));
      names.forEach((_, i) => rows.push([Art.letter(i), m.eligible[i] ? (s.votes[i] * s.house / h.denominator).toFixed(3) : no,
        m.eligible[i] ? h.base[i] : no, m.eligible[i] ? h.seats[i] - h.base[i] : no, h.seats[i]]));
      $('ledgerNote').textContent = T('合格票', 'Qualifying votes') + ' ' + h.denominator + ' / 1000 · ' +
        T('待分餘數席', 'Remainder seats') + ' ' + (s.house - K.sum(h.base)) + T('。破折號表示未參與分席。', '. A dash marks a list outside the allocation.');
    } else if (method === 'district') {
      head.push(T('全國', 'National'), T('本區', 'District'), T('本區席數', 'Seats here'));
      names.forEach((_, i) => rows.push([Art.letter(i), pct(s.votes[i] / 10), district.shares[i].toFixed(2) + '%', +(i === district.winner)]));
      $('ledgerNote').textContent = T('第 ', 'District ') + round + T(' 區當選：', ' winner: ') + label(district.winner) +
        T('。領先第二名 ', '. Lead over runner-up: ') + district.margin.toFixed(2) + T(' 個百分點。', ' pp.') +
        (district.tied.filter(Boolean).length > 1 ? T(' 同票依字母順序。', ' Tied votes use letter order.') : '');
    } else {
      const r = m[method].rounds[round - 1];
      head.push(T('票數', 'Votes'), T('除數', 'Divisor'), T('商數', 'Quotient'));
      names.forEach((_, i) => rows.push([Art.letter(i), s.votes[i], m.eligible[i] ? r.divisors[i] : no,
        m.eligible[i] ? (s.votes[i] / r.divisors[i]).toFixed(2) : no]));
      $('ledgerNote').textContent = T('第 ', 'Seat ') + round + T(' 席給', ' goes to ') + label(r.winner) + ' · ' +
        s.votes[r.winner] + ' ÷ ' + r.divisors[r.winner] + ' = ' + (s.votes[r.winner] / r.divisors[r.winner]).toFixed(2) +
        (r.tied.filter(Boolean).length > 1 ? T('。商數相同，按字母順序。', '. Tied quotients use letter order.') : '');
    }
    table('ledger', head, rows, selected);
    $('auditNote').hidden = !auditMode;
    if (auditMode === 'expand') {
      const larger = K.lists(s.votes, s.house + 1, s.threshold).hare;
      const changes = larger.seats.map((x, i) => Art.letter(i) + ' ' + h.seats[i] + '→' + x).join(' · ');
      $('auditNote').textContent = T('固定選票與門檻，', 'Same votes and threshold, ') + s.house + '→' + (s.house + 1) + T(' 席。', ' seats. ') + changes;
    } else if (auditMode === 'verify') {
      let text;
      if (isHare) text = !m.eligible[selected] ? T('未參與分配', 'outside the allocation') :
        T('整數席＋餘數席', 'whole + remainder seats') + ' = ' + h.base[selected] + ' + ' + (h.seats[selected] - h.base[selected]) + ' = ' + h.seats[selected];
      else if (method === 'district') text = district.shares[selected].toFixed(2) + '% · ' +
        (district.winner === selected ? T('取得本區一席', 'wins this district') : T('本區零席', 'no seat here'));
      else {
        const r = m[method].rounds[round - 1];
        text = !m.eligible[selected] ? T('未參與分配', 'outside the allocation') :
          s.votes[selected] + ' ÷ ' + r.divisors[selected] + ' · ' + (r.winner === selected ? T('取得本席', 'wins this seat') : T('本輪未獲席', 'no seat this round'));
      }
      $('auditNote').textContent = label(selected) + ' · ' + text;
    }
  }
  function sync() {
    syncing = true;
    $('party').value = selected;
    choices($('partner'), names.flatMap((_, i) => i === selected ? [] : [[i, label(i)]]), partner);
    $('method').value = method;
    setRange('share', s.votes[selected] / 10, '%', (s.votes[selected] + s.votes[partner]) / 10);
    setRange('house', s.house); setRange('threshold', s.threshold, '%'); setRange('spread', s.spread);
    updateTickets(); updateReadings(); bars(); ledger();
    if (three) three.set(m[method].seats, selected);
    requestDraw(); syncing = false;
  }
  function clearObservations() { gapOpen = false; auditMode = ''; }
  function mark(i) {
    if (window.LabShare?.restoring) return;
    done[i] = true;
    LabStepGuide.update(done.indexOf(false), { key: slug, auto: true });
  }
  function play(freq) { if (sound) LabSound.tone({ freq, dur: .10, gain: .12, type: 'sine' }); }
  function updateModel(custom = true) {
    m = K.analyze(s); clearObservations();
    if (custom) $('example').value = 'custom';
    round = Math.max(1, Math.min(s.house, round));
    sync();
  }
  function chooseParty(i) {
    if (i === selected) return;
    const previous = selected; selected = i;
    if (partner === selected) partner = previous;
    clearObservations(); sync(); emit('select');
  }
  function chooseMethod(key) {
    if (method === key) return;
    method = key; round = key === 'district' ? 1 : s.house;
    mark(1); clearObservations(); sync(); emit('select');
  }
  function emit(act) {
    if (window.LabShare?.restoring) return;
    const d = { s: { ...s, votes: s.votes.slice() }, m, method, act, p: selected, round,
      next: act === 'expand' ? K.lists(s.votes, s.house + 1, s.threshold) : null };
    lastEvent = d; window.LabMission?.emit('election', d);
  }
  function observe(act) {
    if (act === 'inspect') { gapOpen = true; mark(2); updateReadings(); }
    else { auditMode = act; mark(3); ledger(); }
    emit(act);
  }
  // Draw a stepped half chamber. The arcs are continuous galleries; only the
  // individual upholstered seats count toward the elected assembly.
  function draw() {
    drawing = 0; if (view !== 'plan' || document.hidden) return;
    const cv = $('cv'), w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    D.backdrop(ctx, w, h);
    if (!patterns.length) patterns = names.map((_, i) => ctx.createPattern(Art.fabric(i, 10, false), 'repeat'));
    const dark = D.dark, ink = dark ? '#ede4d9' : '#423a3d';
    const R = Math.min(w * .47, (h - 34) / .78), cx = w / 2, k = .72;
    const cy = (h + R * k) / 2 - 6, points = K.layout(s.house), owners = K.owners(m[method].seats);
    const rows = [...new Set(points.map(p => p.radius))].sort((a,b) => a-b);
    function arc(radius, color, width, start = Math.PI, end = 2 * Math.PI, offset = 0) {
      ctx.beginPath(); ctx.ellipse(cx, cy + offset, R * radius, R * radius * k, 0, start, end);
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
    }
    ctx.lineCap = 'butt';
    arc(.72, dark ? '#252328' : '#d1c6bc', R * .56, Math.PI, 2*Math.PI, 4);
    const wash = ctx.createLinearGradient(0, cy - R*k, 0, cy);
    wash.addColorStop(0, dark ? '#716368' : '#d7c7b8'); wash.addColorStop(1, dark ? '#50454b' : '#eee1ce');
    arc(.72, wash, R * .54);
    for (const r of [.385, .395, 1.005, 1.016]) arc(r, dark ? '#988989' : '#b6a08c', 1.1);
    for (let t = 0; t < 49; t++) {
      const a = Math.PI + Math.PI * t / 48;
      ctx.beginPath(); ctx.moveTo(cx + R * 1.035 * Math.cos(a), cy + k * R * 1.035 * Math.sin(a));
      const edge = t % 6 === 0 ? 1.059 : 1.044;
      ctx.lineTo(cx + R * edge * Math.cos(a), cy + k * R * edge * Math.sin(a));
      ctx.strokeStyle = D.alpha(ink, .36); ctx.lineWidth = 1; ctx.stroke();
    }
    rows.forEach(r => { arc(r, dark ? '#493d43' : '#b29a86', Math.max(4, R * .048)); arc(r + .013, dark ? '#938183' : '#f2e4d0', 1.2); });
    const countByRing = new Map(); points.forEach(p => countByRing.set(p.row, (countByRing.get(p.row) || 0) + 1));
    points.forEach((p, i) => {
      const size = Math.min(R * .145, .76 * Math.PI * p.radius * R / countByRing.get(p.row),
        rows.length > 1 ? R * .70 / rows.length : R * .21);
      const x = cx + R * p.x, y = cy - R * p.z * k, f = owners[i];
      ctx.save(); ctx.translate(x, y);
      ctx.rotate((p.angle - Math.PI / 2) * .60);
      D.roundRect(ctx, -size*.53, -size*.40 + 2, size*1.06, size*.90, size*.18);
      ctx.fillStyle = dark ? '#322d31' : '#86786e'; ctx.fill();
      D.roundRect(ctx, -size*.5, -size*.48, size, size*.87, size*.17);
      ctx.fillStyle = patterns[f]; ctx.fill(); ctx.lineWidth = f === selected ? 2 : 1;
      ctx.strokeStyle = f === selected ? ink : '#655b5c'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-size*.32, -size*.32); ctx.lineTo(size*.32, -size*.32);
      ctx.strokeStyle = '#e4d7cf'; ctx.lineWidth = 1; ctx.stroke();
      if (size >= 20 * (LabSettings.get('fs') || 1)) {
        ctx.font = 'bold ' + (w < 500 ? 13 : 14) + 'px system-ui';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 2.7; ctx.strokeStyle = '#393039'; ctx.fillStyle = '#f5eee5';
        ctx.strokeText(Art.letter(f), 0, 0); ctx.fillText(Art.letter(f), 0, 0);
      }
      ctx.restore();
    });
    const radius = Math.min(35, R * .17);
    ctx.fillStyle = dark ? '#81716a' : '#a18a76';
    D.roundRect(ctx, cx-radius, cy-2, 2*radius, 10, 4); ctx.fill();
    ctx.fillStyle = dark ? '#ad9a87' : '#cfb59b';
    D.roundRect(ctx, cx-radius, cy-5, 2*radius, 9, 4); ctx.fill();
    ctx.fillStyle = ink; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.font = '600 ' + (w < 500 ? 13 : 14) + 'px system-ui';
    ctx.fillText(T('主席臺', 'Dais'), cx, cy + 18);
    cv.dataset.seats = m[method].seats.join(',');
  }
  function requestDraw() { if (!drawing) drawing = requestAnimationFrame(draw); }
  async function chooseView(next, manual = true) {
    if (next === view) return;
    view = next; const ticket = ++viewToken;
    $('planBtn').setAttribute('aria-pressed', String(view === 'plan'));
    $('volumeBtn').setAttribute('aria-pressed', String(view === 'volume'));
    $('cv').hidden = view !== 'plan'; $('volume').hidden = view !== 'volume';
    if (view === 'plan') { three?.dispose(); three = null; requestDraw(); return; }
    $('volumeMsg').hidden = false; $('volumeMsg').textContent = T('正在排設議場…', 'Preparing the chamber…');
    try {
      const chamber = await Art.create($('volume'), T, () => view === 'volume' && ticket === viewToken);
      if (!chamber) return;
      if (ticket !== viewToken) { chamber.dispose(); return; }
      three = chamber; three.set(m[method].seats, selected); $('volumeMsg').hidden = true;
      if (manual) mark(4);
    } catch (error) {
      if (ticket === viewToken) $('volumeMsg').textContent = T('此裝置無法開啟 3D。請選 2D 平面查看相同席次。', '3D is unavailable on this device. Open the 2D plan for the same seats.');
    }
  }
  let dragged = false;
  $('tickets').addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-party]'); if (!b || (e.button !== 0 && e.pointerType === 'mouse')) return;
    dragged = false; picked = { b, id: e.pointerId, x: e.clientX, y: e.clientY };
    b.setPointerCapture(e.pointerId);
  });
  const atPointer = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('#tickets [data-party]');
  $('tickets').addEventListener('pointermove', e => {
    if (!picked || e.pointerId !== picked.id || Math.hypot(e.clientX-picked.x,e.clientY-picked.y)<6 && !dragged) return;
    dragged = true; picked.b.classList.add('grab');
    const target = atPointer(e);
    for (const b of $('tickets').children) b.classList.toggle('drop', b === target && b !== picked.b);
  });
  function release(e) {
    if (!picked || e.pointerId !== picked.id) return;
    const from = +picked.b.dataset.party, target = atPointer(e);
    if (e.type === 'pointerup' && dragged && target && +target.dataset.party !== from && s.votes[from]) {
      const old = m.eligible.join(',');
      s = { ...s, votes: K.transfer(s.votes, from, +target.dataset.party, 10) }; mark(0); updateModel(); emit('edit');
      if (old !== m.eligible.join(',')) play(523);
    }
    for (const b of $('tickets').children) b.classList.remove('grab','drop');
    picked = null;
  }
  $('tickets').addEventListener('pointerup', release); $('tickets').addEventListener('pointercancel', release);
  const rangeActions = {
    share(value) {
      const diff = Math.round(value * 10) - s.votes[selected];
      s = { ...s, votes: K.transfer(s.votes, diff > 0 ? partner : selected, diff > 0 ? selected : partner, Math.abs(diff)) };
      mark(0); updateModel();
    },
    house(value) { s = { ...s, house: Math.round(value) }; round = method === 'district' ? Math.min(round,s.house) : s.house; updateModel(); },
    threshold(value) { s = { ...s, threshold: Math.round(value * 10) / 10 }; updateModel(); },
    spread(value) { s = { ...s, spread: Math.round(value) }; updateModel(); },
    round(value) { round = Math.round(value); clearObservations(); sync(); }
  };
  for (const [id, action] of Object.entries(rangeActions)) {
    let changed = false, before = '';
    const read = () => {
      if (syncing) return;
      const input = $(id), value = Math.min(+input.max, Math.max(+input.min, LabNum.value(input)));
      const current = id === 'round' ? round : id === 'share' ? s.votes[selected]/10 : s[id];
      if (!Number.isFinite(value) || value === current) return;
      if (!changed) before = m.eligible.join(',');
      changed = true; action(value);
    };
    $(id).addEventListener('input', read);
    $(id).addEventListener('change', () => {
      if (syncing) return;
      read(); if (!changed) return;
      changed = false; if (before !== m.eligible.join(',')) play(523); emit('edit');
    });
  }
  function preset(key) {
    s = { ...scenarios[key], votes: scenarios[key].votes.slice() }; round = s.house;
    $('example').value = key; updateModel(false); emit('edit');
  }
  $('party').addEventListener('change', () => chooseParty(+$('party').value));
  $('partner').addEventListener('change', () => { partner = +$('partner').value; sync(); });
  $('method').addEventListener('change', () => chooseMethod($('method').value));
  $('example').addEventListener('change', () => { if (scenarios[$('example').value]) preset($('example').value); });
  $('inspect').addEventListener('click', () => observe('inspect'));
  $('verify').addEventListener('click', () => observe('verify'));
  $('expand').addEventListener('click', () => { observe('expand'); if (lastEvent.next.hare.seats[selected] !== selectedSeats()) play(392); });
  $('planBtn').addEventListener('click', () => chooseView('plan')); $('volumeBtn').addEventListener('click', () => chooseView('volume'));
  $('cameraHome').addEventListener('click', () => three?.fit());
  $('soundBtn').addEventListener('click', () => { sound = !sound; LabSettings.set('sound', sound); updateReadings(); });
  $('reset').addEventListener('click', () => {
    chooseView('plan'); method = 'hare'; selected = 0; partner = 1; done.fill(false);
    LabStepGuide.update(0, { key: slug, auto: true }); preset('start');
  });

  const steps = [
    ['share', '在「選票」調整所選黨得票率，或直接把一張票卡拖給另一黨。', 'Adjust the vote share in Ballots, or drag a ballot card to another party.', '完成一次移票。', 'Transfer some votes.'],
    ['method', '點比較圖的一列，或在「驗算」換一種制度，觀察議場。', 'Tap a comparison row or change the rule under Audit. Watch the chamber.', '換一種分席制度。', 'Change the electoral rule.'],
    ['inspect', '在「選票」核對所選黨的票席差，讀出相差幾個百分點。', 'In Ballots, check the seat gap for the selected party and read it in percentage points.', '按「核對票席差」。', 'Press Check seat gap.'],
    ['verify', '在「驗算」查一個選區、餘數或商數，按「核對分席」。', 'In Audit, inspect a district, remainder or quotient and press Check allocation.', '核對一次分配結果。', 'Check one allocation.'],
    ['volumeBtn', '打開 3D 議場，用旋轉、平移或縮放觀察各黨的席位。', 'Open the 3D chamber and orbit, pan or zoom to inspect the seats.', '開啟 3D 議場。', 'Open the 3D chamber.']
  ];
  LabStepGuide.define(steps.map(([id, zh, en]) => ({ target: () => $(id), hint: [zh,en], action: () => id === 'share' ? 'drag' : 'tap' })), { key: slug });
  LabStepGuide.update(0, { key: slug, auto: true });
  LabSide.mount({ module: slug, steps: () => steps.map(([id, zh, en, nz, ne], i) =>
    ({ html: T(zh,en), done: done[i], current: done.indexOf(false) === i, target: $(id), need: [[done[i],nz,ne]] })),
    guide(i) { LabDeck.reveal($(steps[i][0])); LabStepGuide.show(i, { key: slug }); } });
  makeTickets(); buildBars();
  choices($('party'), names.map((_, i) => [i,label(i)]), selected);
  choices($('method'), K.METHODS.map(k => [k,methodName(k)]), method);
  sync();
  (window.LAB_SHARE_EXTRAS = window.LAB_SHARE_EXTRAS || []).push({
    get: () => ({ ...s, votes: s.votes.slice(), selected, partner, method, round, view }),
    set(data) {
      const within = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;
      if (!data || !Array.isArray(data.votes) || data.votes.length !== 5 ||
          !data.votes.every(v => within(v, 0, 1000)) || K.sum(data.votes) !== 1000 ||
          !within(data.house, 1, 80) || !within(data.threshold * 10, 0, 100) || !within(data.spread, 0, 100) ||
          !within(data.selected, 0, 4) || !within(data.partner, 0, 4) || data.partner === data.selected ||
          !K.METHODS.includes(data.method) || !within(data.round, 1, data.house)) return;
      s = { votes: data.votes.slice(), house: data.house, threshold: data.threshold, spread: data.spread };
      selected = data.selected; partner = data.partner; method = data.method; round = data.round;
      const example = Object.keys(scenarios).find(k => {
        const a = scenarios[k]; return a.house === s.house && a.threshold === s.threshold && a.spread === s.spread &&
          a.votes.every((v, i) => v === s.votes[i]);
      });
      $('example').value = example || 'custom';
      updateModel(false); chooseView(data.view === 'volume' ? 'volume' : 'plan', false);
    }
  });
  addEventListener('lab:themechange', () => { D.refresh(); patterns = []; three?.theme(); requestDraw(); });
  addEventListener('lab:settingschange', e => { if (e.detail?.name === 'sound') sound = !!e.detail.value; updateReadings(); requestDraw(); });
  document.addEventListener('visibilitychange', requestDraw);
  addEventListener('pagehide', () => { three?.dispose(); three = null; ++viewToken; });
  addEventListener('pageshow', e => { if (e.persisted && view === 'volume') { view = 'plan'; chooseView('volume'); } });
  new ResizeObserver(requestDraw).observe($('scene'));
})();
