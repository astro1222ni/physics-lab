/* home-stage.js — 原味移植 live-prototype 60fps 引力星塵、流光變色雷射／克卜勒活體儀器台、3D 景深傾斜、遙測與省電停幀 */
(function () {
  'use strict';
  var T = function (zh, en) { return window.LabSettings ? window.LabSettings.t(zh, en) : zh; };
  var hero = document.getElementById('home-hero-root');
  var simC = document.getElementById('sim-canvas');
  var bgC = document.getElementById('bg-canvas');
  if (!hero || !simC) return;

  var simX = simC.getContext ? simC.getContext('2d') : null;
  var bgX = bgC && bgC.getContext ? bgC.getContext('2d') : null;
  var mqReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var mqFine = window.matchMedia ? window.matchMedia('(pointer: fine)') : null;
  var reduced = !!(mqReduce && mqReduce.matches);
  var finePointer = !!(mqFine && mqFine.matches);

  // 同 js/exam/114-core.js 種子演算法（114 學測第 25 題 n=48, seed=7）
  function slitI(u) {
    var s = Math.PI * u * 0.2, env = s ? Math.sin(s) / s : 1, c = Math.cos(Math.PI * u);
    return c * c * env * env;
  }
  function makeRng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var ELECTRONS = (function () {
    var r = makeRng(7), out = [];
    while (out.length < 48) {
      var u = (r() * 2 - 1) * 4.6;
      if (r() < slitI(u)) out.push([u, r()]);
    }
    return out;
  })();

  // 波長(nm) 轉真實可見光譜 RGB 與中英色名
  function wlToRGB(nm) {
    var r = 0, g = 0, b = 0;
    if (nm < 440) { r = -(nm - 440) / 60; b = 1; }
    else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
    else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
    else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
    else if (nm < 645) { r = 1; g = -(nm - 645) / 65; }
    else { r = 1; }
    return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
  }
  function wlName(nm) {
    if (nm < 435) return T('紫光', 'Violet');
    if (nm < 485) return T('藍光', 'Blue');
    if (nm < 508) return T('青光', 'Cyan');
    if (nm < 565) return T('綠光', 'Green');
    if (nm < 592) return T('黃光', 'Yellow');
    if (nm < 625) return T('橙光', 'Orange');
    return T('紅光', 'Red');
  }

  // DOM 參照
  var sl1 = document.getElementById('sl1');
  var sl2 = document.getElementById('sl2');
  var simTitle = document.getElementById('sim-title');
  var simSwitch = document.getElementById('sim-switch-btn');
  var autoBtn = document.getElementById('auto-show-btn');
  var sl1Name = document.getElementById('sl1-name');
  var sl2Name = document.getElementById('sl2-name');
  var sl1Val = document.getElementById('sl1-val');
  var sl2Val = document.getElementById('sl2-val');
  var hud1 = document.getElementById('hud-1');
  var hud2 = document.getElementById('hud-2');
  var hudBadge = document.getElementById('hud-badge');
  var simTip = document.getElementById('sim-tip-text');
  var simLink = document.getElementById('sim-open-link');

  var simMode = 'slit';
  var autoShow = !reduced;
  var autoPhase = 0;
  var simT = 0;
  var keplerM = 0.55;
  var trail = [];
  var sw = 560, sh = 320, bw = 1280, bh = 720, dpr = 1;
  var inView = true, running = false, rafId = 0, lastFrame = 0;
  var mouse = { x: -999, y: -999, active: false };

  // 宇宙引力星塵粒子（種子可重現，不跳閃）
  var starRng = makeRng(28);
  var stars = [];
  for (var si = 0; si < 64; si++) {
    var hPick = starRng();
    stars.push({
      x: starRng(), y: starRng(),
      vx: (starRng() - 0.5) * 0.00032, vy: (starRng() - 0.5) * 0.00032,
      r: 1.1 + starRng() * 2.0,
      hue: hPick < 0.68 ? 166 : (hPick < 0.88 ? 43 : 206)
    });
  }

  function updateAutoBtn() {
    if (!autoBtn) return;
    autoBtn.setAttribute('aria-pressed', autoShow ? 'true' : 'false');
    autoBtn.textContent = autoShow
      ? T('✨ 自動演繹：開', '✨ Auto: ON')
      : T('✨ 自動演繹：關', '✨ Auto: OFF');
  }

  function updateSliders() {
    if (!sl1 || !sl2) return;
    var p1 = ((sl1.value - sl1.min) / (sl1.max - sl1.min)) * 100;
    var p2 = ((sl2.value - sl2.min) / (sl2.max - sl2.min)) * 100;
    sl1.style.setProperty('--pct', p1.toFixed(1) + '%');
    sl2.style.setProperty('--pct', p2.toFixed(1) + '%');
    if (simMode === 'slit') {
      var nm = Number(sl1.value), d = (Number(sl2.value) / 100).toFixed(2);
      var rgb = wlToRGB(nm), col = 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
      document.documentElement.style.setProperty('--sim-accent', col);
      if (sl1Val) sl1Val.textContent = nm + ' nm (' + wlName(nm) + ')';
      if (sl2Val) sl2Val.textContent = d + ' mm';
      if (hud1) hud1.textContent = '\u03bb = ' + nm + ' nm (' + wlName(nm) + ')';
      if (hud2) hud2.textContent = 'd = ' + d + ' mm · \u0394y \u221d \u03bb/d';
    } else {
      var e = (Number(sl1.value) / 100).toFixed(2), sp = (Number(sl2.value) / 10).toFixed(1);
      document.documentElement.style.setProperty('--sim-accent', '#3fe3bc');
      if (sl1Val) sl1Val.textContent = 'e = ' + e;
      if (sl2Val) sl2Val.textContent = sp + '\u00d7';
      if (hud1) hud1.textContent = T('離心率 e = ', 'Eccentricity e = ') + e;
      if (hud2) hud2.textContent = 'dA/dt = ' + T('定值', 'const');
    }
    if (reduced) renderOnce();
  }

  function setSim(mode) {
    simMode = mode === 'kepler' ? 'kepler' : 'slit';
    trail = [];
    if (simMode === 'slit') {
      if (simTitle) simTitle.textContent = T('現場即時模擬：114 學測第 25 題雙狹縫', 'Live Sim: 2025 GSAT Q25 Double-Slit');
      if (simSwitch) simSwitch.textContent = T('切換：克卜勒軌道 ↻', 'Switch: Kepler Orbit ↻');
      if (sl1Name) sl1Name.textContent = T('雷射波長 λ（即時變色）', 'Wavelength λ (live spectrum)');
      if (sl2Name) sl2Name.textContent = T('雙狹縫間距 d', 'Slit separation d');
      if (hudBadge) hudBadge.textContent = T('模擬', 'Simulation');
      if (sl1) { sl1.min = 380; sl1.max = 700; sl1.value = 515; }
      if (sl2) { sl2.min = 12; sl2.max = 50; sl2.value = 25; }
      if (simTip) simTip.textContent = T('往左拉到 420 nm 變藍紫光，看干涉亮紋怎麼縮緊！', 'Slide toward 420 nm violet to watch fringes tighten!');
      if (simLink) { simLink.href = 'exam-114.html?q=25'; simLink.textContent = T('看 114-25 完整詳解 →', 'Open Q25 Solution →'); }
    } else {
      if (simTitle) simTitle.textContent = T('現場即時模擬：克卜勒行星軌道與面積律', 'Live Sim: Kepler’s 2nd Law');
      if (simSwitch) simSwitch.textContent = T('切換：雙狹縫干涉 ↻', 'Switch: Double-Slit ↻');
      if (sl1Name) sl1Name.textContent = T('軌道離心率 e', 'Eccentricity e');
      if (sl2Name) sl2Name.textContent = T('時間流速', 'Time speed');
      if (hudBadge) hudBadge.textContent = T('即時引擎', 'Live Physics');
      if (sl1) { sl1.min = 0; sl1.max = 72; sl1.value = 52; }
      if (sl2) { sl2.min = 4; sl2.max = 26; sl2.value = 12; }
      if (simTip) simTip.textContent = T('拉高離心率，看行星掠過近日點如何瞬間加速衝過！', 'Increase eccentricity to watch perihelion speedup!');
      if (simLink) { simLink.href = 'kepler.html'; simLink.textContent = T('開完整克卜勒實驗 →', 'Open Kepler Lab →'); }
    }
    updateSliders();
    renderOnce();
  }

  function stopAutoOnUser() {
    if (autoShow) { autoShow = false; updateAutoBtn(); }
  }
  if (simSwitch) simSwitch.addEventListener('click', function () { setSim(simMode === 'slit' ? 'kepler' : 'slit'); });
  if (autoBtn) autoBtn.addEventListener('click', function () {
    autoShow = !autoShow;
    updateAutoBtn();
    if (autoShow && !running && inView && !document.hidden && !reduced) startLoop();
  });
  if (sl1) { sl1.addEventListener('pointerdown', stopAutoOnUser); sl1.addEventListener('input', updateSliders); }
  if (sl2) { sl2.addEventListener('pointerdown', stopAutoOnUser); sl2.addEventListener('input', updateSliders); }

  document.querySelectorAll('[data-sim-pick]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      setSim(btn.getAttribute('data-sim-pick'));
      if (simC && window.innerWidth < 1024) simC.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    });
  });

  function isLightTheme() {
    var t = document.documentElement.getAttribute('data-theme');
    if (t) return t === 'light';
    return !(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function resizeAll() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (bgC && bgX) {
      bw = bgC.clientWidth || window.innerWidth;
      bh = bgC.clientHeight || window.innerHeight;
      bgC.width = Math.round(bw * dpr);
      bgC.height = Math.round(bh * dpr);
    }
    if (simC && simX) {
      var r = simC.getBoundingClientRect();
      sw = Math.max(240, Math.round(r.width || 560));
      sh = Math.max(150, Math.round(r.height || 320));
      simC.width = Math.round(sw * dpr);
      simC.height = Math.round(sh * dpr);
    }
    renderOnce();
  }

  function drawBg() {
    if (!bgX || !bw || !bh) return;
    var light = isLightTheme();
    bgX.save();
    bgX.setTransform(dpr, 0, 0, dpr, 0, 0);
    bgX.clearRect(0, 0, bw, bh);
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i], px = s.x * bw, py = s.y * bh;
      if (!reduced) {
        if (finePointer && mouse.active) {
          var dx = mouse.x - px, dy = mouse.y - py, dist2 = dx * dx + dy * dy + 2200;
          if (dist2 < 65000) { s.vx += (dx / dist2) * 0.04; s.vy += (dy / dist2) * 0.04; }
        }
        s.vx *= 0.992; s.vy *= 0.992;
        s.x += s.vx; s.y += s.vy;
        if (s.x < 0) s.x += 1; if (s.x > 1) s.x -= 1;
        if (s.y < 0) s.y += 1; if (s.y > 1) s.y -= 1;
        px = s.x * bw; py = s.y * bh;
      }
      for (var j = i + 1; j < stars.length; j++) {
        var o = stars[j], ox = o.x * bw, oy = o.y * bh;
        var dd = (px - ox) * (px - ox) + (py - oy) * (py - oy);
        if (dd < 18500) {
          var a = (1 - dd / 18500) * (light ? 0.14 : 0.22);
          bgX.strokeStyle = light ? 'rgba(15,139,111,' + a.toFixed(3) + ')' : 'rgba(82,225,194,' + a.toFixed(3) + ')';
          bgX.lineWidth = 0.9;
          bgX.beginPath(); bgX.moveTo(px, py); bgX.lineTo(ox, oy); bgX.stroke();
        }
      }
      bgX.fillStyle = light ? 'hsla(' + s.hue + ',65%,36%,0.52)' : 'hsla(' + s.hue + ',90%,72%,0.74)';
      bgX.beginPath(); bgX.arc(px, py, s.r, 0, Math.PI * 2); bgX.fill();
    }
    bgX.restore();
  }

  function drawSim() {
    if (!simX || !sw || !sh) return;
    simX.save();
    simX.setTransform(dpr, 0, 0, dpr, 0, 0);
    simX.clearRect(0, 0, sw, sh);

    // 細緻光學座標格
    simX.strokeStyle = 'rgba(255,255,255,0.045)';
    simX.lineWidth = 1;
    for (var gx = 40; gx < sw; gx += 46) { simX.beginPath(); simX.moveTo(gx, 0); simX.lineTo(gx, sh); simX.stroke(); }
    for (var gy = 40; gy < sh; gy += 46) { simX.beginPath(); simX.moveTo(0, gy); simX.lineTo(sw, gy); simX.stroke(); }

    if (simMode === 'slit') {
      var nm = sl1 ? Number(sl1.value) : 515;
      var dVal = sl2 ? Number(sl2.value) : 25;
      var rgb = wlToRGB(nm), r = rgb[0], g = rgb[1], b = rgb[2];
      var slitX = sw * 0.26, scrX = sw * 0.76, cy = sh * 0.54;
      var sep = dVal * (sh / 270);
      var wlPx = Math.max(12, (nm / 520) * 26);

      // 1. 左側入射平行光波前
      var phase = reduced ? wlPx * 0.5 : (((simT * 18) % wlPx) + wlPx) % wlPx;
      for (var x = phase; x < slitX - 8; x += wlPx) {
        simX.strokeStyle = 'rgba(' + r + ',' + g + ',' + b + ',0.44)';
        simX.lineWidth = 2;
        simX.beginPath(); simX.moveTo(x, cy - sh * 0.34); simX.lineTo(x, cy + sh * 0.34); simX.stroke();
      }
      // 2. 嚴格裁切於擋板右側與屏幕之間，絕不穿回左側
      simX.save();
      simX.beginPath();
      simX.rect(slitX + 4, 14, Math.max(10, scrX - slitX - 10), sh - 28);
      simX.clip();
      var s1y = cy - sep, s2y = cy + sep;
      var maxR = scrX - slitX + 120;
      for (var rad = phase; rad < maxR; rad += wlPx) {
        if (rad <= 0.5) continue;
        var alpha = Math.max(0.06, 0.58 * (1 - rad / maxR));
        simX.strokeStyle = 'rgba(' + r + ',' + g + ',' + b + ',' + alpha.toFixed(3) + ')';
        simX.lineWidth = 1.6;
        simX.beginPath(); simX.arc(slitX + 4, s1y, rad, -Math.PI * 0.48, Math.PI * 0.48); simX.stroke();
        simX.beginPath(); simX.arc(slitX + 4, s2y, rad, -Math.PI * 0.48, Math.PI * 0.48); simX.stroke();
      }
      simX.restore();

      // 3. 精密金屬雙狹縫擋板
      simX.fillStyle = '#55727c';
      simX.fillRect(slitX - 4, 16, 8, Math.max(8, s1y - 24));
      simX.fillRect(slitX - 4, s1y + 6, 8, Math.max(6, (s2y - s1y) - 12));
      simX.fillRect(slitX - 4, s2y + 6, 8, Math.max(8, sh - s2y - 22));

      // 4. 探測屏＋48 顆同種子電子落點累積＋真實理論強度曲線 I(y)
      simX.fillStyle = '#091217';
      simX.fillRect(scrX - 5, 18, 13, sh - 36);
      var kScale = (dVal / 25) * (520 / nm) * 0.095;
      simX.beginPath();
      for (var y = 22; y <= sh - 22; y += 2) {
        var dy = y - cy, beta = dy * kScale;
        var env = Math.abs(beta * 0.24) < 0.001 ? 1 : Math.pow(Math.sin(beta * 0.24) / (beta * 0.24), 2);
        var I = Math.pow(Math.cos(beta), 2) * env;
        simX.fillStyle = 'rgba(' + r + ',' + g + ',' + b + ',' + (I * 0.92).toFixed(3) + ')';
        simX.fillRect(scrX - 4, y - 1, 11, 2.5);
        var gx2 = scrX + 16 + I * (sw * 0.17);
        if (y === 22) simX.moveTo(gx2, y); else simX.lineTo(gx2, y);
      }
      simX.strokeStyle = '#f6c44f';
      simX.lineWidth = 2.4;
      simX.shadowColor = '#f6c44f';
      simX.shadowBlur = 10;
      simX.stroke();
      simX.shadowBlur = 0;

      // 114-25 同種子電子落點（標示物理累積）
      var eCount = reduced ? ELECTRONS.length : Math.min(ELECTRONS.length, Math.max(10, Math.floor((simT * 4.5) % (ELECTRONS.length + 12))));
      var spanY = sh * 0.39;
      for (var ei = 0; ei < Math.min(eCount, ELECTRONS.length); ei++) {
        var ep = ELECTRONS[ei];
        var epy = cy + (ep[0] / 4.6) * spanY;
        var epx = scrX - 3 + ep[1] * 9;
        simX.fillStyle = ei >= eCount - 2 ? '#fff8d4' : '#ffffff';
        simX.beginPath(); simX.arc(epx, epy, ei >= eCount - 2 ? 2.4 : 1.5, 0, Math.PI * 2); simX.fill();
      }
    } else {
      // 克卜勒第二定律：嚴謹牛頓法解 M = E - e sin E
      var e = sl1 ? Number(sl1.value) / 100 : 0.52;
      var spd = sl2 ? Number(sl2.value) / 10 : 1.2;
      if (!reduced) keplerM = (keplerM + 0.016 * spd) % (Math.PI * 2);
      var E = keplerM;
      for (var k = 0; k < 5; k++) E = E - (E - e * Math.sin(E) - keplerM) / (1 - e * Math.cos(E));
      var a = Math.min(sw * 0.36, sh * 0.40), b2 = a * Math.sqrt(1 - e * e), c = a * e;
      var ox = sw * 0.52, oy = sh * 0.54;
      var sunX = ox - c, sunY = oy;
      var ppx = ox + a * Math.cos(E), ppy = oy + b2 * Math.sin(E);

      simX.strokeStyle = 'rgba(63,227,188,0.44)';
      simX.lineWidth = 1.8;
      simX.beginPath(); simX.ellipse(ox, oy, a, b2, 0, 0, Math.PI * 2); simX.stroke();

      // 掃面積扇形
      var Eprev = E - 0.34;
      simX.fillStyle = 'rgba(63,227,188,0.20)';
      simX.beginPath(); simX.moveTo(sunX, sunY);
      for (var st = 0; st <= 14; st++) {
        var ee = Eprev + (E - Eprev) * (st / 14);
        simX.lineTo(ox + a * Math.cos(ee), oy + b2 * Math.sin(ee));
      }
      simX.closePath(); simX.fill();

      // 恆星光暈
      var sg = simX.createRadialGradient(sunX, sunY, 2, sunX, sunY, 38);
      sg.addColorStop(0, '#fff8d4'); sg.addColorStop(0.35, '#f6c44f'); sg.addColorStop(1, 'rgba(246,196,79,0)');
      simX.fillStyle = sg;
      simX.beginPath(); simX.arc(sunX, sunY, 38, 0, Math.PI * 2); simX.fill();

      // 行星光尾與本體
      if (!reduced) {
        trail.push({ x: ppx, y: ppy });
        if (trail.length > 26) trail.shift();
      }
      for (var ti = 1; ti < trail.length; ti++) {
        simX.strokeStyle = 'rgba(94,242,205,' + ((ti / trail.length) * 0.72).toFixed(3) + ')';
        simX.lineWidth = (ti / trail.length) * 4;
        simX.beginPath(); simX.moveTo(trail[ti - 1].x, trail[ti - 1].y); simX.lineTo(trail[ti].x, trail[ti].y); simX.stroke();
      }
      simX.fillStyle = '#80ffdf';
      simX.shadowColor = '#3fe3bc'; simX.shadowBlur = 18;
      simX.beginPath(); simX.arc(ppx, ppy, 7.5, 0, Math.PI * 2); simX.fill();
      simX.shadowBlur = 0;
    }
    simX.restore();
  }

  function renderOnce() {
    drawBg();
    drawSim();
  }

  function tick(now) {
    if (!inView || document.hidden || reduced) {
      running = false; rafId = 0; return;
    }
    var minGap = finePointer && window.innerWidth >= 720 ? 16 : 33;
    if (now - lastFrame >= minGap) {
      lastFrame = now;
      simT += 0.045;
      if (autoShow) {
        autoPhase += 0.011;
        if (simMode === 'slit' && sl1 && sl2) {
          sl1.value = Math.round(540 + Math.sin(autoPhase) * 145);
          sl2.value = Math.round(28 + Math.cos(autoPhase * 0.7) * 11);
          updateSliders();
        } else if (simMode === 'kepler' && sl1) {
          sl1.value = Math.round(38 + Math.sin(autoPhase * 0.9) * 28);
          updateSliders();
        }
      }
      renderOnce();
    }
    rafId = requestAnimationFrame(tick);
  }
  function startLoop() {
    if (running || reduced || !inView || document.hidden) return;
    running = true; lastFrame = 0; rafId = requestAnimationFrame(tick);
  }
  function stopLoop() {
    running = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  }

  // 嚴格省電：Hero 捲離視窗或分頁在背景就立即停幀
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      inView = !!(entries[0] && entries[0].isIntersecting);
      if (inView) startLoop(); else stopLoop();
    }, { threshold: 0.02 }).observe(hero);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopLoop(); else if (inView) startLoop();
  });

  // 桌機 3D 裸眼景深傾斜＋鏡面光斑追蹤（±9° 透視、內層 translateZ 浮出！）
  if (finePointer && !reduced) {
    window.addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; });
    document.querySelectorAll('.tilt').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        card.style.transform = 'perspective(1050px) rotateX(' + ((0.5 - py) * 8.5).toFixed(2) + 'deg) rotateY(' + ((px - 0.5) * 10.5).toFixed(2) + 'deg) translateY(-4px)';
      });
      card.addEventListener('pointerleave', function () { card.style.transform = ''; });
    });
  }

  // 動態數據與 #site-totals 在線數、累計操作次數對接（嚴守口徑，不寫死數字）
  function syncCounts() {
    var labN = (window.LAB_LIVE_MODULES && window.LAB_LIVE_MODULES.length) || 192;
    var subN = (window.LAB_SUBJECTS && window.LAB_SUBJECTS.length) || 17;
    var examN = 40;
    if (window.LAB_LEARN_UNITS && window.LAB_LEARN_UNITS.length) {
      var ex = window.LAB_LEARN_UNITS.filter(function (u) { return u && u.file && u.file.indexOf('exam-') === 0; }).length;
      if (ex > 0) examN = ex;
    }
    var telLabs = document.getElementById('tel-labs-meta');
    if (telLabs) telLabs.textContent = T(subN + ' 科 · ' + labN + ' 個實驗', subN + ' subjects · ' + labN + ' labs');
    var telEx = document.getElementById('tel-exams-meta');
    if (telEx) telEx.textContent = T(examN + ' 題學測動畫詳解', examN + ' animated GSAT solutions');
    document.querySelectorAll('[data-count-key]').forEach(function (el) {
      var k = el.getAttribute('data-count-key');
      var v = k === 'labs' ? labN : k === 'subjects' ? subN : examN;
      el.setAttribute('data-count', String(v));
      if (reduced || el.getAttribute('data-counted') === '1') el.textContent = String(v);
    });
  }

  var telLive = document.getElementById('tel-live-text');
  var opsMetric = document.getElementById('kn-ops-val');
  function syncTelemetry() {
    var totals = document.getElementById('site-totals');
    if (telLive) {
      var onlineEl = totals && totals.querySelector('.stat-online:not([hidden]) [data-k="online"]');
      var m = onlineEl && onlineEl.textContent.match(/\d[\d,]*/);
      var n = m ? parseInt(m[0].replace(/,/g, ''), 10) : 0;
      telLive.textContent = n > 0
        ? T('此刻 ' + n + ' 個分頁開著實驗室', n + (n === 1 ? ' tab open right now' : ' tabs open right now'))
        : T('全天候開放・免安裝', 'Always open · No install');
    }
    if (opsMetric && totals) {
      var opsEl = totals.querySelector('[data-k="ops"]');
      if (opsEl && opsEl.textContent && opsEl.textContent !== '—') opsMetric.textContent = opsEl.textContent;
    }
  }
  var siteTotals = document.getElementById('site-totals');
  if (siteTotals && 'MutationObserver' in window) {
    new MutationObserver(syncTelemetry).observe(siteTotals, { childList: true, subtree: true, characterData: true, attributes: true });
  }

  // Keynote 進場與數字 count-up（≤ 600ms）
  function runCount(el) {
    var target = parseInt(el.getAttribute('data-count') || el.textContent, 10);
    if (!isFinite(target) || el.getAttribute('data-counted') === '1') return;
    el.setAttribute('data-counted', '1');
    if (reduced) { el.textContent = String(target); return; }
    var t0 = performance.now();
    (function step(now) {
      var p = Math.min(1, (now - t0) / 560);
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.kn-reveal'));
  if (reduced || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
    document.querySelectorAll('[data-count]').forEach(runCount);
  } else {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        en.target.querySelectorAll('[data-count]').forEach(runCount);
        ro.unobserve(en.target);
      });
    }, { threshold: 0.1 });
    reveals.forEach(function (el) { ro.observe(el); });
  }

  // 最新上架：近 2 天剛出爐徽章
  (function markFresh() {
    var meta = document.querySelector('meta[name="lab-updated"]');
    var ref = meta ? new Date(meta.getAttribute('content').replace(' ', 'T')) : new Date();
    if (isNaN(ref.getTime())) ref = new Date();
    document.querySelectorAll('#latest-labs .entry-card').forEach(function (card) {
      if (card.querySelector('.fresh-badge') || card.classList.contains('entry-learn')) return;
      var note = card.querySelector('.entry-note'), m = note && note.textContent.match(/(\d{1,2})\/(\d{1,2})/);
      if (!m) return;
      var d = new Date(ref.getFullYear(), parseInt(m[1], 10) - 1, parseInt(m[2], 10));
      if (d - ref > 30 * 86400000) d.setFullYear(ref.getFullYear() - 1);
      var diff = (ref - d) / 86400000;
      if (diff >= -1 && diff <= 2.2) {
        var b = document.createElement('span');
        b.className = 'fresh-badge';
        b.textContent = T('剛出爐', 'Fresh');
        card.appendChild(b);
      }
    });
  })();

  // 頂列右側動態讓位給 .lab-account 與 .lab-gear（零重疊保證）
  var homeTop = document.querySelector('.home-top'), navIn = document.querySelector('.home-nav-in');
  function syncNavReserve() {
    if (!homeTop || !navIn) return;
    var acct = document.querySelector('.lab-account'), gear = document.querySelector('.lab-gear');
    var nr = navIn.getBoundingClientRect(), padR = parseFloat(getComputedStyle(navIn).paddingRight) || 12;
    var cRight = nr.right - padR, leftMost = cRight;
    if (gear && gear.getClientRects().length) leftMost = Math.min(leftMost, gear.getBoundingClientRect().left);
    if (acct && acct.getClientRects().length) leftMost = Math.min(leftMost, acct.getBoundingClientRect().left);
    homeTop.style.setProperty('--home-nav-reserve', Math.max(56, Math.ceil(cRight - leftMost) + 10) + 'px');
  }
  if ('MutationObserver' in window) {
    new MutationObserver(function () { requestAnimationFrame(syncNavReserve); })
      .observe(document.querySelector('.wrap') || document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
  }
  window.addEventListener('lab:account', function () { setTimeout(syncNavReserve, 30); });
  window.addEventListener('resize', function () { resizeAll(); syncNavReserve(); });
  window.addEventListener('lab:themechange', renderOnce);

  window.__homeStageState = function () {
    return { running: running, inView: inView, reduced: reduced, mode: simMode, auto: autoShow };
  };

  syncCounts();
  syncTelemetry();
  updateAutoBtn();
  setSim('slit');
  resizeAll();
  setTimeout(syncNavReserve, 50);
  setTimeout(syncNavReserve, 350);
  startLoop();
})();
