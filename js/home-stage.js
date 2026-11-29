/* Astro Ni Lab 首頁立體光學舞台與現場即時物理模擬（零後顧正規式） */
(function () {
  'use strict';

  var root = document.documentElement;
  var body = document.body;
  if (!body || !body.classList.contains('home-page')) return;

  var reducedMq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var isReduced = !!reducedMq.matches;
  var pagePaused = false;

  function langMode() {
    var l = root.lang || 'zh-Hant';
    return l === 'en' ? 'en' : (l === 'zh-Hans' ? 'hans' : 'hant');
  }
  function tr(hant, hans, en) {
    var m = langMode();
    return m === 'en' ? en : (m === 'hans' ? hans : hant);
  }

  var themeBtn = document.getElementById('home-theme-btn');
  function isLightTheme() { return root.getAttribute('data-theme') === 'light'; }
  function syncThemeBtnText() {
    if (!themeBtn) return;
    var light = isLightTheme();
    var compact = window.innerWidth <= 640;
    themeBtn.textContent = light
      ? (compact ? tr('🌙 深色', '🌙 深色', '🌙 Dark') : tr('🌙 切換深色', '🌙 切换深色', '🌙 Dark'))
      : (compact ? tr('☀ 淺色', '☀ 浅色', '☀ Light') : tr('☀ 切換淺色', '☀ 切换浅色', '☀ Light'));
    themeBtn.setAttribute('aria-label', light
      ? tr('切換為深色旗艦模式', '切换为深色旗舰模式', 'Switch to dark mode')
      : tr('切換為淺色模式', '切换为浅色模式', 'Switch to light mode'));
  }
  function toggleHomeTheme() {
    var next = isLightTheme() ? 'dark' : 'light';
    if (window.LabSettings && LabSettings.set) {
      LabSettings.set('theme', next); // 正式設定流程會發 lab:themechange，按鈕文字與減動重畫由監聽處理
    } else {
      root.setAttribute('data-theme', next);
      if (window.LabSyncColorScheme) LabSyncColorScheme();
      try { var cur = JSON.parse(localStorage.getItem('lab-settings') || '{}'); cur.theme = next; localStorage.setItem('lab-settings', JSON.stringify(cur)); } catch (e) {}
      window.dispatchEvent(new Event('lab:themechange'));
    }
  }
  if (themeBtn) themeBtn.addEventListener('click', toggleHomeTheme);
  window.addEventListener('lab:themechange', syncThemeBtnText);
  syncThemeBtnText();

  function syncNavReserve() {
    var navIn = document.querySelector('.home-nav-in');
    if (!navIn) return;
    var acc = document.querySelector('.lab-account');
    var gear = document.querySelector('.lab-gear');
    var minLeft = window.innerWidth;
    if (acc && acc.getClientRects().length) minLeft = Math.min(minLeft, acc.getBoundingClientRect().left);
    if (gear && gear.getClientRects().length) minLeft = Math.min(minLeft, gear.getBoundingClientRect().left);
    var reserve = minLeft < window.innerWidth ? Math.max(0, Math.ceil(window.innerWidth - minLeft + 10)) : 164;
    root.style.setProperty('--home-nav-reserve', reserve + 'px');
  }
  syncNavReserve();
  document.addEventListener('DOMContentLoaded', function () { syncNavReserve(); setTimeout(syncNavReserve, 120); });
  window.addEventListener('load', syncNavReserve);
  window.addEventListener('lab:account', function () { setTimeout(syncNavReserve, 20); });
  if ('MutationObserver' in window) {
    var navMo = new MutationObserver(function () {
      if (document.querySelector('.lab-account')) { syncNavReserve(); navMo.disconnect(); }
    });
    navMo.observe(body, { childList: true });
  }

  // 3D 景深傾斜
  var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (finePointer && !isReduced) {
    var tiltCards = document.querySelectorAll('.tilt');
    for (var ti = 0; ti < tiltCards.length; ti++) {
      (function (card) {
        card.addEventListener('pointermove', function (e) {
          var r = card.getBoundingClientRect();
          if (!r.width || !r.height) return;
          var px = (e.clientX - r.left) / r.width;
          var py = (e.clientY - r.top) / r.height;
          var rx = (0.5 - py) * 8.5;
          var ry = (px - 0.5) * 10.5;
          card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
          card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
          card.style.transform = 'perspective(1050px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-3px)';
        });
        card.addEventListener('pointerleave', function () {
          card.style.transform = '';
        });
      })(tiltCards[ti]);
    }
  }

  // 星塵背景
  var bgC = document.getElementById('bg-canvas');
  var bgX = bgC ? bgC.getContext('2d') : null;
  var bw = 0, bh = 0;
  var mouse = { x: -999, y: -999, active: false };
  var starCount = window.innerWidth < 640 ? 38 : 66;
  var stars = [];
  for (var si = 0; si < starCount; si++) {
    var rSeed = ((si * 9301 + 49297) % 233280) / 233280;
    var rSeed2 = ((si * 433 + 19937) % 233280) / 233280;
    stars.push({
      x: rSeed,
      y: rSeed2,
      vx: (((si * 17) % 100) / 100 - 0.5) * 0.00034,
      vy: (((si * 31) % 100) / 100 - 0.5) * 0.00034,
      r: 1.1 + ((si * 13) % 20) * 0.1,
      hue: si % 10 < 7 ? 166 : (si % 2 === 0 ? 43 : 204)
    });
  }

  function resizeBg() {
    if (!bgC || !bgX) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    bw = window.innerWidth || 1280;
    bh = window.innerHeight || 800;
    bgC.width = Math.round(bw * dpr);
    bgC.height = Math.round(bh * dpr);
    bgX.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('pointermove', function (e) {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.active = true;
  }, { passive: true });

  // 即時模擬儀器
  var simC = document.getElementById('sim-canvas');
  var simX = simC ? simC.getContext('2d') : null;
  var sl1 = document.getElementById('sl1');
  var sl2 = document.getElementById('sl2');
  var autoBtn = document.getElementById('auto-show-btn');
  var pauseBtn = document.getElementById('home-pause-btn');
  var switchBtn = document.getElementById('sim-switch-btn');
  var fullBtn = document.getElementById('sim-full-btn');
  var openLink = document.getElementById('sim-open-link');

  var sw = 0, sh = 0;
  var simMode = 'slit';
  var autoShow = !isReduced;
  var autoPhase = 0.25;
  var simT = 0;
  var keplerM = 0.55;
  var trail = [];
  var sectorMarks = [];

  // 核心以條紋間距為座標單位，同一種子的短點列是長點列的前綴。
  var photonPts = window.ExamPhysics.electrons(256, 7);
  var exposure = 0;
  var lastSlit = '';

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
    if (nm < 435) return tr('紫光', '紫光', 'Violet');
    if (nm < 485) return tr('藍光', '蓝光', 'Blue');
    if (nm < 508) return tr('青光', '青光', 'Cyan');
    if (nm < 565) return tr('綠光', '绿光', 'Green');
    if (nm < 592) return tr('黃光', '黄光', 'Yellow');
    if (nm < 625) return tr('橙光', '橙光', 'Orange');
    return tr('紅光', '红光', 'Red');
  }

  function syncAutoBtnText() {
    if (!autoBtn) return;
    autoBtn.setAttribute('aria-pressed', autoShow ? 'true' : 'false');
    body.classList.toggle('home-auto-off', !autoShow);
    if (autoShow) {
      autoBtn.textContent = tr('✨ 自動演繹：開', '✨ 自动演绎：开', '✨ Auto: ON');
    } else {
      autoBtn.textContent = tr('✨ 自動演繹：關（手動中）', '✨ 自动演绎：关（手动）', '✨ Auto: Manual');
    }
  }
  function syncPauseBtnText() {
    if (!pauseBtn) return;
    pauseBtn.setAttribute('aria-pressed', pagePaused ? 'true' : 'false');
    pauseBtn.textContent = pagePaused
      ? tr('▶ 恢復動畫', '▶ 恢复动画', '▶ Resume')
      : tr('⏸ 暫停全頁', '⏸ 暂停全页', '⏸ Pause');
    pauseBtn.setAttribute('aria-label', pagePaused
      ? tr('恢復全頁背景與模擬動畫', '恢复全页背景与模拟动画', 'Resume all page animations')
      : tr('暫停全頁背景與模擬動畫', '暂停全页背景与模拟动画', 'Pause all page animations'));
  }

  function updateSliders() {
    if (!sl1 || !sl2) return;
    var p1 = ((Number(sl1.value) - Number(sl1.min)) / (Number(sl1.max) - Number(sl1.min))) * 100;
    var p2 = ((Number(sl2.value) - Number(sl2.min)) / (Number(sl2.max) - Number(sl2.min))) * 100;
    sl1.style.setProperty('--pct', p1.toFixed(1) + '%');
    sl2.style.setProperty('--pct', p2.toFixed(1) + '%');

    var v1El = document.getElementById('sl1-val');
    var v2El = document.getElementById('sl2-val');
    var h1El = document.getElementById('hud-1');
    var h2El = document.getElementById('hud-2');

    if (simMode === 'slit') {
      var nm = Number(sl1.value);
      var d = (Number(sl2.value) / 100).toFixed(2);
      var rgb = wlToRGB(nm);
      var col = 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
      var glow = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',0.32)';
      root.style.setProperty('--sim-accent', col);
      root.style.setProperty('--sim-glow', glow);
      var cname = wlName(nm);
      if (v1El) v1El.textContent = nm + ' nm (' + cname + ')';
      if (v2El) v2El.textContent = d + ' mm';
      if (h1El) h1El.textContent = 'λ = ' + nm + ' nm（' + cname + '）';
      if (h2El) h2El.textContent = 'd = ' + d + ' mm · Δy ∝ λ/d';
    } else {
      var e = (Number(sl1.value) / 100).toFixed(2);
      var sp = (Number(sl2.value) / 10).toFixed(1);
      root.style.setProperty('--sim-accent', '#3fe3bc');
      root.style.setProperty('--sim-glow', 'rgba(63,227,188,0.28)');
      if (v1El) v1El.textContent = 'e = ' + e;
      if (v2El) v2El.textContent = sp + '×';
      if (h1El) h1El.textContent = tr('離心率 e = ', '离心率 e = ', 'Eccentricity e = ') + e;
      if (h2El) h2El.textContent = tr('等時間掃面積 dA/dt = 定值', '等时间扫面积 dA/dt = 定值', 'Equal area dA/dt = const');
    }
  }

  function applySimTexts() {
    var titleEl = document.getElementById('sim-title');
    var n1El = document.getElementById('sl1-name');
    var n2El = document.getElementById('sl2-name');
    var tipEl = document.getElementById('sim-tip-text');
    var badgeEl = document.getElementById('hud-badge');
    if (badgeEl) badgeEl.textContent = tr('模擬', '模拟', 'Sim');

    if (simMode === 'slit') {
      if (titleEl) titleEl.textContent = tr('現場即時模擬：雙狹縫雷射干涉', '现场即时模拟：双狭缝激光干涉', 'Live Sim: Double-Slit Laser Interference');
      if (switchBtn) switchBtn.textContent = tr('切換：克卜勒軌道 ↻', '切换：开普勒轨道 ↻', 'Switch: Kepler ↻');
      if (fullBtn) {
        fullBtn.textContent = tr('進完整版 ↗', '进完整版 ↗', 'Full Lab ↗');
        fullBtn.setAttribute('href', 'slit-interference.html');
      }
      if (n1El) n1El.textContent = tr('雷射波長 λ（即時變色！）', '激光波长 λ（即时变色！）', 'Laser Wavelength λ (live color)');
      if (n2El) n2El.textContent = tr('雙狹縫間距 d', '双狭缝间距 d', 'Slit Separation d');
      if (tipEl) tipEl.textContent = tr('💡 小提示：往左拉到 420 nm 變藍紫光，看看干涉亮紋間距怎麼縮緊！', '💡 小提示：往左拉到 420 nm 变蓝紫光，看看干涉亮纹间距怎么缩紧！', '💡 Tip: Drag to 420 nm violet and watch the interference fringes tighten!');
      if (openLink) {
        openLink.textContent = tr('看 114-25 詳解 →', '看 114-25 详解 →', 'GSAT Q25 →');
        openLink.setAttribute('href', 'exam-114.html?q=25');
      }
    } else {
      if (titleEl) titleEl.textContent = tr('現場即時模擬：克卜勒行星軌道與面積律', '现场即时模拟：开普勒行星轨道与面积律', 'Live Sim: Kepler Orbit & Equal Areas');
      if (switchBtn) switchBtn.textContent = tr('切換：雙狹縫干涉 ↻', '切换：双狭缝干涉 ↻', 'Switch: Double-Slit ↻');
      if (fullBtn) {
        fullBtn.textContent = tr('進完整版 ↗', '进完整版 ↗', 'Full Lab ↗');
        fullBtn.setAttribute('href', 'kepler.html');
      }
      if (n1El) n1El.textContent = tr('軌道離心率 e', '轨道离心率 e', 'Orbital Eccentricity e');
      if (n2El) n2El.textContent = tr('時間流速', '时间流速', 'Time Speed');
      if (tipEl) tipEl.textContent = tr('💡 小提示：把離心率拉高，看行星經過近日點時怎麼瞬間加速衝過！', '💡 小提示：把离心率拉高，看行星经过近日点时怎么瞬间加速冲过！', '💡 Tip: Raise eccentricity e to watch the planet whip past perihelion!');
      if (openLink) {
        openLink.textContent = tr('進克卜勒實驗 →', '进开普勒实验 →', 'Open Kepler →');
        openLink.setAttribute('href', 'kepler.html');
      }
    }
    syncAutoBtnText();
    syncPauseBtnText();
    updateSliders();
  }

  function setSim(mode) {
    simMode = mode === 'kepler' ? 'kepler' : 'slit';
    lastSlit = '';
    exposure = 0;
    trail.length = 0;
    sectorMarks.length = 0;
    if (sl1 && sl2) {
      if (simMode === 'slit') {
        sl1.min = '380'; sl1.max = '700'; sl1.value = '532';
        sl2.min = '12'; sl2.max = '50'; sl2.value = '26';
      } else {
        sl1.min = '0'; sl1.max = '74'; sl1.value = '54';
        sl2.min = '4'; sl2.max = '26'; sl2.value = '13';
      }
    }
    applySimTexts();
    if (!rafRunning) drawOnce();
  }

  function stopAutoOnUser() {
    if (autoShow) {
      autoShow = false;
      syncAutoBtnText();
    }
  }

  if (autoBtn) {
    autoBtn.addEventListener('click', function () {
      autoShow = !autoShow;
      if (autoShow && pagePaused) {
        pagePaused = false;
        body.classList.remove('home-paused');
        syncPauseBtnText();
      }
      syncAutoBtnText();
      if (!autoShow) {
        exposure = photonPts.length;
        stopLoop();
        drawOnce();
      } else {
        ensureLoop();
      }
    });
  }
  if (pauseBtn) {
    pauseBtn.addEventListener('click', function () {
      pagePaused = !pagePaused;
      body.classList.toggle('home-paused', pagePaused);
      syncPauseBtnText();
      if (pagePaused) {
        stopLoop();
        drawOnce();
      } else {
        ensureLoop();
      }
    });
  }
  if (switchBtn) {
    switchBtn.addEventListener('click', function () {
      setSim(simMode === 'slit' ? 'kepler' : 'slit');
      ensureLoop();
    });
  }
  if (sl1 && sl2) {
    sl1.addEventListener('pointerdown', stopAutoOnUser);
    sl2.addEventListener('pointerdown', stopAutoOnUser);
    sl1.addEventListener('input', function () { stopAutoOnUser(); updateSliders(); if (!rafRunning) drawOnce(); ensureLoop(); });
    sl2.addEventListener('input', function () { stopAutoOnUser(); updateSliders(); if (!rafRunning) drawOnce(); ensureLoop(); });
  }

  // 畫布直接拖曳互動（左右調主參數、上下調副參數，手感極度靈動！）
  if (simC && sl1 && sl2) {
    var draggingCanvas = false;
    var applyCanvasDrag = function (e) {
      var r = simC.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var ux = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      var uy = Math.max(0, Math.min(1, 1 - (e.clientY - r.top) / r.height));
      sl1.value = String(Math.round(Number(sl1.min) + ux * (Number(sl1.max) - Number(sl1.min))));
      sl2.value = String(Math.round(Number(sl2.min) + uy * (Number(sl2.max) - Number(sl2.min))));
      updateSliders();
      if (!rafRunning) drawOnce();
      ensureLoop();
    };
    simC.addEventListener('pointerdown', function (e) {
      draggingCanvas = true;
      stopAutoOnUser();
      if (simC.setPointerCapture) { try { simC.setPointerCapture(e.pointerId); } catch (err) {} }
      applyCanvasDrag(e);
    });
    simC.addEventListener('pointermove', function (e) {
      if (!draggingCanvas) return;
      applyCanvasDrag(e);
    });
    var endDrag = function () { draggingCanvas = false; };
    simC.addEventListener('pointerup', endDrag);
    simC.addEventListener('pointercancel', endDrag);
  }

  // 搜尋框旁 #雙狹縫 / #克卜勒 快捷切換鈕
  var picks = document.querySelectorAll('[data-sim-pick]');
  for (var pi = 0; pi < picks.length; pi++) {
    picks[pi].addEventListener('click', function (e) {
      var m = e.currentTarget.getAttribute('data-sim-pick');
      stopAutoOnUser();
      setSim(m);
      var inst = document.getElementById('live-instrument');
      if (inst && window.innerWidth < 960) {
        inst.scrollIntoView({ behavior: isReduced ? 'auto' : 'smooth', block: 'nearest' });
      }
    });
  }

  function resizeSim() {
    if (!simC || !simX) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var rect = simC.getBoundingClientRect();
    sw = Math.max(260, Math.round(rect.width || simC.clientWidth || 560));
    sh = Math.max(170, Math.round(rect.height || simC.clientHeight || 320));
    simC.width = Math.round(sw * dpr);
    simC.height = Math.round(sh * dpr);
    simX.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawBgLayer() {
    if (!bgX || !bw || !bh) return;
    var light = isLightTheme();
    bgX.clearRect(0, 0, bw, bh);
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var px = s.x * bw, py = s.y * bh;
      if (!isReduced) {
        if (mouse.active) {
          var dx = mouse.x - px, dy = mouse.y - py;
          var dist2 = dx * dx + dy * dy + 2200;
          if (dist2 < 65000) {
            s.vx += (dx / dist2) * 0.042;
            s.vy += (dy / dist2) * 0.042;
          }
        }
        s.vx *= 0.992; s.vy *= 0.992;
        s.x += s.vx; s.y += s.vy;
        if (s.x < 0) s.x += 1; if (s.x > 1) s.x -= 1;
        if (s.y < 0) s.y += 1; if (s.y > 1) s.y -= 1;
        px = s.x * bw; py = s.y * bh;
      }
      for (var j = i + 1; j < stars.length; j++) {
        var o = stars[j];
        var ox = o.x * bw, oy = o.y * bh;
        var dd = (px - ox) * (px - ox) + (py - oy) * (py - oy);
        if (dd < 18500) {
          var a = (1 - dd / 18500) * (light ? 0.15 : 0.22);
          bgX.strokeStyle = light ? 'rgba(15,139,111,' + a.toFixed(3) + ')' : 'rgba(82,225,194,' + a.toFixed(3) + ')';
          bgX.lineWidth = 0.9;
          bgX.beginPath(); bgX.moveTo(px, py); bgX.lineTo(ox, oy); bgX.stroke();
        }
      }
      bgX.fillStyle = light
        ? 'hsla(' + s.hue + ',68%,35%,0.52)'
        : 'hsla(' + s.hue + ',92%,73%,0.78)';
      bgX.beginPath(); bgX.arc(px, py, s.r, 0, Math.PI * 2); bgX.fill();
    }
  }

  function drawSimLayer(advance, dt) {
    if (!simX || !sw || !sh || !sl1 || !sl2) return;
    if (advance) {
      simT += 2.76 * dt;
      if (autoShow) {
        autoPhase += 0.75 * dt;
        if (simMode === 'slit') {
          sl1.value = String(Math.round(540 + Math.sin(autoPhase) * 145));
          sl2.value = String(Math.round(28 + Math.cos(autoPhase * 0.7) * 11));
          updateSliders();
        } else {
          sl1.value = String(Math.round(40 + Math.sin(autoPhase * 0.85) * 28));
          updateSliders();
        }
      }
    }

    simX.clearRect(0, 0, sw, sh);
    // 精密光學暗格線
    simX.strokeStyle = 'rgba(255,255,255,0.048)';
    simX.lineWidth = 1;
    for (var gx = 38; gx < sw; gx += 46) { simX.beginPath(); simX.moveTo(gx, 0); simX.lineTo(gx, sh); simX.stroke(); }
    for (var gy = 34; gy < sh; gy += 46) { simX.beginPath(); simX.moveTo(0, gy); simX.lineTo(sw, gy); simX.stroke(); }

    if (simMode === 'slit') {
      var nm = Number(sl1.value), dVal = Number(sl2.value);
      var rgb = wlToRGB(nm);
      var r = rgb[0], g = rgb[1], b = rgb[2];
      var slitX = sw * 0.265, scrX = sw * 0.765, cy = sh * 0.53;
      var sep = dVal * (sh / 255);
      var wlPx = Math.max(10, (nm / 520) * 25);

      // 背景雷射光束霧化錐
      var beamGrad = simX.createLinearGradient(0, cy, scrX, cy);
      beamGrad.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',0.11)');
      beamGrad.addColorStop(0.27, 'rgba(' + r + ',' + g + ',' + b + ',0.06)');
      beamGrad.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0.02)');
      simX.fillStyle = beamGrad;
      simX.fillRect(0, cy - sh * 0.38, scrX, sh * 0.76);

      // 1. 入射平行光波前
      var phase = (((simT * 18) % wlPx) + wlPx) % wlPx;
      for (var x = phase; x < slitX - 6; x += wlPx) {
        simX.strokeStyle = 'rgba(' + r + ',' + g + ',' + b + ',0.46)';
        simX.lineWidth = 2;
        simX.beginPath();
        simX.moveTo(x, cy - sh * 0.36);
        simX.lineTo(x, cy + sh * 0.36);
        simX.stroke();
      }

      // 2. 擋板右側球面繞射波（嚴格裁切於 slitX 與 scrX 之間）
      var s1y = cy - sep, s2y = cy + sep;
      simX.save();
      simX.beginPath();
      simX.rect(slitX + 4, 12, Math.max(10, scrX - slitX - 9), sh - 24);
      simX.clip();
      var maxR = scrX - slitX + 120;
      for (var rad = phase; rad < maxR; rad += wlPx) {
        if (rad <= 0.6) continue;
        var alpha = Math.max(0.06, 0.60 * (1 - rad / maxR));
        simX.strokeStyle = 'rgba(' + r + ',' + g + ',' + b + ',' + alpha.toFixed(3) + ')';
        simX.lineWidth = 1.65;
        simX.beginPath(); simX.arc(slitX + 4, s1y, rad, -Math.PI * 0.48, Math.PI * 0.48); simX.stroke();
        simX.beginPath(); simX.arc(slitX + 4, s2y, rad, -Math.PI * 0.48, Math.PI * 0.48); simX.stroke();
      }
      simX.restore();

      // 3. 雙狹縫金屬擋板＋狹縫口雷射繞射亮斑
      simX.fillStyle = '#58747e';
      simX.fillRect(slitX - 4, 14, 8, Math.max(6, s1y - 21));
      simX.fillRect(slitX - 4, s1y + 6, 8, Math.max(5, (s2y - s1y) - 12));
      simX.fillRect(slitX - 4, s2y + 6, 8, Math.max(6, sh - s2y - 20));
      var pGlow = function (gy0) {
        var pg = simX.createRadialGradient(slitX + 2, gy0, 1, slitX + 2, gy0, 15);
        pg.addColorStop(0, '#ffffff');
        pg.addColorStop(0.35, 'rgba(' + r + ',' + g + ',' + b + ',0.85)');
        pg.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)');
        simX.fillStyle = pg;
        simX.beginPath(); simX.arc(slitX + 2, gy0, 15, 0, Math.PI * 2); simX.fill();
      };
      pGlow(s1y); pGlow(s2y);

      // 4. 探測屏幕干涉條紋、光子累積點與發光強度包絡線 I(y)
      simX.fillStyle = '#091318';
      simX.fillRect(scrX - 6, 16, 14, sh - 32);
      var kScale = (dVal / 25) * (520 / nm) * 0.095;
      simX.beginPath();
      for (var y = 20; y <= sh - 20; y += 2) {
        var dy = y - cy;
        var I = window.ExamPhysics.slit(dy * kScale / Math.PI);
        simX.fillStyle = 'rgba(' + r + ',' + g + ',' + b + ',' + (I * 0.96).toFixed(3) + ')';
        simX.fillRect(scrX - 5, y - 1, 12, 2.5);
        var gxCurve = scrX + 16 + I * (sw * 0.165);
        if (y === 20) simX.moveTo(gxCurve, y); else simX.lineTo(gxCurve, y);
      }
      simX.strokeStyle = '#f6c44f';
      simX.lineWidth = 2.5;
      simX.shadowColor = '#f6c44f';
      simX.shadowBlur = 11;
      simX.stroke();
      simX.shadowBlur = 0;

      // 用同一條紋間距將核心的 u 投影到螢幕，第二個亂數決定橫向位置。
      var slitKey = nm + '/' + dVal;
      if (!autoShow && lastSlit !== slitKey) exposure = 0;
      lastSlit = slitKey;
      if (advance) exposure += dt * 24;
      var photonCount = (isReduced || pagePaused) ? photonPts.length : Math.min(photonPts.length, 1 + Math.floor(exposure));
      simX.save();
      simX.beginPath();
      simX.rect(scrX - 6, 16, 14, sh - 32);
      simX.clip();
      simX.fillStyle = 'rgba(255,255,255,0.84)';
      for (var i = 0; i < photonCount; i++) {
        var pt = photonPts[i];
        simX.beginPath();
        simX.arc(scrX - 4 + pt[1] * 10, cy + pt[0] * Math.PI / kScale, 1.35, 0, Math.PI * 2);
        simX.fill();
      }
      simX.restore();
    } else {
      // 克卜勒真實開普勒方程求解（M = E - e sin E）＋ 等面積扇形對比
      var eVal = Number(sl1.value) / 100;
      var spd = Number(sl2.value) / 10;
      if (advance) {
        var prevM = keplerM;
        keplerM = (keplerM + 0.96 * dt * spd) % (Math.PI * 2);
        if (Math.floor(keplerM / (Math.PI * 0.5)) !== Math.floor(prevM / (Math.PI * 0.5))) {
          var boundary = Math.floor(keplerM / (Math.PI * 0.5)) * Math.PI * 0.5;
          sectorMarks.push({ m0: boundary - 0.28, m1: boundary });
          if (sectorMarks.length > 3) sectorMarks.shift();
        }
      }
      var solveE = function (M) {
        var E = M;
        for (var k = 0; k < 6; k++) E = E - (E - eVal * Math.sin(E) - M) / (1 - eVal * Math.cos(E));
        return E;
      };
      var Ecur = solveE(keplerM);
      var a = Math.min(sw * 0.35, sh * 0.40);
      var bAx = a * Math.sqrt(1 - eVal * eVal);
      var c = a * eVal;
      var ox = sw * 0.53, oy = sh * 0.53;
      var sunX = ox + c, sunY = oy;
      var px = ox + a * Math.cos(Ecur), py = oy + bAx * Math.sin(Ecur);

      // 軌道橢圓
      simX.strokeStyle = 'rgba(63,227,188,0.44)';
      simX.lineWidth = 1.85;
      simX.beginPath(); simX.ellipse(ox, oy, a, bAx, 0, 0, Math.PI * 2); simX.stroke();

      // 歷史等時間扇形殘影＋當前即時等面積扇形
      var drawSector = function (mStart, mEnd, fillAlpha) {
        var e0 = solveE(mStart), e1 = solveE(mEnd);
        simX.fillStyle = 'rgba(63,227,188,' + fillAlpha + ')';
        simX.beginPath();
        simX.moveTo(sunX, sunY);
        for (var st = 0; st <= 14; st++) {
          var ee = e0 + (e1 - e0) * (st / 14);
          simX.lineTo(ox + a * Math.cos(ee), oy + bAx * Math.sin(ee));
        }
        simX.closePath();
        simX.fill();
      };
      for (var sm = 0; sm < sectorMarks.length; sm++) {
        drawSector(sectorMarks[sm].m0, sectorMarks[sm].m1, '0.09');
      }
      drawSector(keplerM - 0.28, keplerM, '0.24');

      // 太陽雙層日冕光暈
      var sg = simX.createRadialGradient(sunX, sunY, 2, sunX, sunY, 40);
      sg.addColorStop(0, '#fff9db');
      sg.addColorStop(0.32, '#f6c44f');
      sg.addColorStop(1, 'rgba(246,196,79,0)');
      simX.fillStyle = sg;
      simX.beginPath(); simX.arc(sunX, sunY, 40, 0, Math.PI * 2); simX.fill();

      // 行星流光軌跡與本體
      if (advance) {
        trail.push({ x: px, y: py });
        if (trail.length > 28) trail.shift();
      }
      for (var ti2 = 1; ti2 < trail.length; ti2++) {
        simX.strokeStyle = 'rgba(94,242,205,' + ((ti2 / trail.length) * 0.72).toFixed(2) + ')';
        simX.lineWidth = (ti2 / trail.length) * 4.2;
        simX.beginPath();
        simX.moveTo(trail[ti2 - 1].x, trail[ti2 - 1].y);
        simX.lineTo(trail[ti2].x, trail[ti2].y);
        simX.stroke();
      }
      simX.fillStyle = '#86ffe2';
      simX.shadowColor = '#3fe3bc';
      simX.shadowBlur = 18;
      simX.beginPath(); simX.arc(px, py, 7.8, 0, Math.PI * 2); simX.fill();
      simX.shadowBlur = 0;
    }
  }

  function drawOnce() {
    if (heroVisible) drawBgLayer();
    if (inView) drawSimLayer(false);
  }

  // -------------------- 6. 離屏自動停幀省電（IntersectionObserver + visibilitychange） --------------------
  var heroEl = document.getElementById('home-hero-root') || simC;
  var heroVisible = false;
  var inView = false;
  var lastTick = 0;
  var scrollTimer = 0;
  var rafId = 0;
  var rafRunning = false;

  function shouldAnimate() {
    return !pagePaused && !isReduced && (autoShow || (simMode === 'slit' && inView && exposure < photonPts.length - 1));
  }

  function tick(now) {
    if (!heroVisible || document.visibilityState !== 'visible' || !shouldAnimate()) {
      rafRunning = false;
      rafId = 0;
      return;
    }
    if (autoShow) drawBgLayer();
    if (inView) drawSimLayer(true, lastTick ? Math.min((now - lastTick) / 1000, 1 / 30) : 1 / 60);
    lastTick = now;
    if (!shouldAnimate()) {
      rafRunning = false;
      rafId = 0;
      return;
    }
    rafId = window.requestAnimationFrame(tick);
  }
  function ensureLoop() {
    if (scrollTimer || !heroVisible || document.visibilityState !== 'visible') return;
    if (!shouldAnimate()) {
      stopLoop();
      drawOnce();
      return;
    }
    if (!rafRunning && heroVisible && document.visibilityState === 'visible') {
      rafRunning = true;
      rafId = window.requestAnimationFrame(tick);
    }
  }
  function stopLoop() {
    lastTick = 0;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    rafRunning = false;
  }

  var onReducedChange = function (e) {
    isReduced = !!(e ? e.matches : reducedMq.matches);
    if (isReduced) {
      autoShow = false;
      syncAutoBtnText();
      stopLoop();
      drawOnce();
    } else {
      ensureLoop();
    }
  };
  if (reducedMq.addEventListener) reducedMq.addEventListener('change', onReducedChange);
  else if (reducedMq.addListener) reducedMq.addListener(onReducedChange);

  function syncVisibility() {
    body.classList.toggle('home-offscreen', !heroVisible);
    if (heroVisible) ensureLoop(); else stopLoop();
  }
  if ('IntersectionObserver' in window && heroEl) {
    var stageObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var visible = entry.isIntersecting && entry.intersectionRect.height > 0 && entry.intersectionRect.width > 0;
        if (entry.target === simC) inView = visible;
        if (entry.target === heroEl) heroVisible = visible;
      });
      syncVisibility();
    }, { threshold: [0, 0.000001] });
    stageObserver.observe(heroEl);
    if (simC && simC !== heroEl) stageObserver.observe(simC);
  } else {
    var visible = function (el) {
      if (!el) return false;
      var rect = el.getBoundingClientRect();
      return rect.bottom > 0 && rect.top < window.innerHeight;
    };
    var checkView = function () {
      inView = visible(simC);
      heroVisible = visible(heroEl);
      syncVisibility();
    };
    checkView();
    window.addEventListener('scroll', checkView, { passive: true });
    window.addEventListener('resize', checkView);
  }
  function pauseDuringScroll() {
    if (!scrollTimer) {
      stopLoop();
      body.classList.add('home-scrolling');
    }
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(function () {
      scrollTimer = 0;
      body.classList.remove('home-scrolling');
      ensureLoop();
    }, 150);
  }
  window.addEventListener('scroll', pauseDuringScroll, { passive: true });
  window.addEventListener('wheel', pauseDuringScroll, { passive: true });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') ensureLoop(); else stopLoop();
  });
  window.addEventListener('resize', function () {
    resizeBg();
    resizeSim();
    syncThemeBtnText();
    syncNavReserve();
    if (!rafRunning) drawOnce();
  });

  // -------------------- 7. 遙測膠囊與 Keynote 累計操作數同步 --------------------
  var telLive = document.getElementById('tel-live-text');
  var knOps = document.getElementById('kn-ops-val');
  var totalsEl = document.getElementById('site-totals');

  function syncTelemetry() {
    if (!totalsEl) return;
    var online = totalsEl.querySelector('[data-k="online"]');
    var ops = totalsEl.querySelector('[data-k="ops"]');
    var n = online && Number(online.dataset.count);
    telLive.textContent = n > 0 ? tr('此刻 ' + n + ' 個分頁開著實驗室',
      '此刻 ' + n + ' 个分页开着实验室', n + (n === 1 ? ' tab' : ' tabs') + ' open right now') : '';
    telLive.hidden = telLive.previousElementSibling.hidden = telLive.nextElementSibling.hidden = !n;
    knOps.textContent = ops && !ops.closest('[hidden]') ? ops.textContent : '—';
  }
  if (totalsEl && 'MutationObserver' in window) {
    new MutationObserver(syncTelemetry).observe(totalsEl, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'data-count'] });
  }
  syncTelemetry();

  // Keynote 數據亮點磚單次輕快數字跳錶（520ms，絕不設 opacity:0 藏內容！）
  function registryCount(rows, filter) {
    return Array.isArray(rows) ? (filter ? rows.filter(filter) : rows).length : 0;
  }
  var labs = registryCount(window.LAB_LIVE_MODULES);
  var subjects = registryCount(window.LAB_SUBJECTS);
  var exams = registryCount(window.LAB_LEARN_UNITS, function (unit) { return /^exam-\d+-\d+$/.test(unit.id); });
  function metric(id, n) {
    var el = document.getElementById(id);
    if (n) {
      el.dataset.count = String(n);
      el.textContent = String(n);
    }
  }
  metric('kn-labs-val', labs);
  metric('kn-subjects-val', subjects);
  metric('kn-exams-val', exams);
  var meta = document.getElementById('tel-labs-meta');
  if (labs && subjects) meta.textContent = tr(subjects + ' 科 · ' + labs + ' 個互動模擬',
    subjects + ' 科 · ' + labs + ' 个互动模拟', subjects + ' subjects · ' + labs + ' interactive sims');
  var examMeta = document.getElementById('tel-exams-meta');
  if (exams) examMeta.textContent = tr(exams + ' 題學測動畫詳解', exams + ' 题学测动画详解', exams + ' animated GSAT solutions');
  examMeta.previousElementSibling.hidden = !(labs && subjects && exams);
  var counted = false;
  function runCountUp() {
    if (counted || isReduced) return;
    counted = true;
    var nums = document.querySelectorAll('.kn-stat .big-n[data-count]');
    var t0 = performance.now();
    var dur = 520;
    function step(now) {
      var p = Math.min(1, (now - t0) / dur);
      var ease = 1 - Math.pow(1 - p, 3);
      for (var i = 0; i < nums.length; i++) {
        var target = Number(nums[i].getAttribute('data-count')) || 0;
        var suffix = nums[i].getAttribute('data-suffix') || '';
        nums[i].textContent = Math.round(target * ease) + suffix;
      }
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var knWrap = document.querySelector('.kn-metrics');
  if (knWrap && 'IntersectionObserver' in window) {
    var knIo = new IntersectionObserver(function (en) {
      if (en[0] && en[0].isIntersecting) { runCountUp(); knIo.disconnect(); }
    }, { threshold: 0.15 });
    knIo.observe(knWrap);
  } else {
    runCountUp();
  }

  // 近兩日上架實驗自動標註「剛出爐」（避開已有 .learn-badge 的大考題解卡）
  function markFreshCards() {
    var cards = document.querySelectorAll('#latest-labs .entry-card');
    var today = Math.floor((Date.now() + 8 * 3600000) / 86400000);
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      if (c.classList.contains('entry-learn')) continue;
      var note = c.querySelector('[data-listed]');
      var age = note ? today - Date.parse(note.dataset.listed) / 86400000 : NaN;
      var pill = c.querySelector('.fresh-pill');
      if (age >= 0 && age < 2) {
        if (!pill) {
          pill = document.createElement('span');
          pill.className = 'fresh-pill';
          c.appendChild(pill);
        }
        pill.textContent = tr('剛出爐', '刚出炉', 'NEW');
      } else if (pill) pill.remove();
    }
  }
  function refreshFreshCards() {
    markFreshCards();
    setTimeout(refreshFreshCards, 86400000 - (Date.now() + 8 * 3600000) % 86400000);
  }
  refreshFreshCards();
  window.addEventListener('pageshow', markFreshCards);

  // 語言或主題變更時即時同步所有動態字串與畫布
  window.addEventListener('lab:themechange', function () {
    syncThemeBtnText();
    applySimTexts();
    syncTelemetry();
    syncNavReserve();
    if (!rafRunning) drawOnce();
  });

  // 啟動初始化
  resizeBg();
  resizeSim();
  setSim('slit');
  drawOnce();
  ensureLoop();

  // 暴露測試診斷介面
  window.__homeStageState = function () {
    return {
      running: rafRunning,
      inView: inView,
      reduced: isReduced,
      mode: simMode,
      auto: autoShow
    };
  };
})();
