/* Astro Ni Lab 設計系統 v2 輕量環境星塵層（js/optical-v2.js）— 離屏與背景自動停幀省電 */
(function () {
  'use strict';
  var body = document.body;
  if (!body) return;
  var motion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduced = motion && motion.matches;

  // 建立輕量背景微星塵畫布（不干擾任何 DOM 結構與點擊事件）
  var c = document.createElement('canvas');
  c.id = 'ov2-star-canvas';
  c.setAttribute('aria-hidden', 'true');
  body.prepend(c);
  var ctx = c.getContext('2d');
  if (!ctx) return;

  var w = 0, h = 0;
  var count = window.innerWidth < 640 ? 28 : 48;
  var pts = [];
  for (var i = 0; i < count; i++) {
    pts.push({
      x: ((i * 9301 + 49297) % 233280) / 233280,
      y: ((i * 433 + 19937) % 233280) / 233280,
      vx: (((i * 17) % 100) / 100 - 0.5) * 0.00024,
      vy: (((i * 31) % 100) / 100 - 0.5) * 0.00024,
      r: 0.9 + ((i * 13) % 16) * 0.09,
      hue: i % 3 === 0 ? 43 : 166
    });
  }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = Math.max(120, c.clientWidth || (window.innerWidth - 38));
    h = window.innerHeight || 800;
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();

  function draw(move) {
    var light = document.documentElement.getAttribute('data-theme') === 'light';
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      if (move) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x += 1; if (p.x > 1) p.x -= 1;
        if (p.y < 0) p.y += 1; if (p.y > 1) p.y -= 1;
      }
      var px = p.x * w, py = p.y * h;
      for (var j = i + 1; j < pts.length; j++) {
        var o = pts[j], ox = o.x * w, oy = o.y * h;
        var dd = (px - ox) * (px - ox) + (py - oy) * (py - oy);
        if (dd < 16000) {
          var a = (1 - dd / 16000) * (light ? 0.11 : 0.16);
          ctx.strokeStyle = light ? 'rgba(13,133,106,' + a.toFixed(3) + ')' : 'rgba(63,227,188,' + a.toFixed(3) + ')';
          ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(ox, oy); ctx.stroke();
        }
      }
      ctx.fillStyle = light ? 'hsla(' + p.hue + ',65%,36%,0.42)' : 'hsla(' + p.hue + ',90%,72%,0.65)';
      ctx.beginPath(); ctx.arc(px, py, p.r, 0, Math.PI * 2); ctx.fill();
    }
  }

  var raf = 0;
  function loop() {
    if (document.visibilityState !== 'visible' || reduced) { raf = 0; return; }
    draw(true);
    raf = requestAnimationFrame(loop);
  }
  draw(false);
  function syncFrames() {
    reduced = motion && motion.matches;
    if (reduced || document.hidden) {
      cancelAnimationFrame(raf); raf = 0;
    } else if (!raf) raf = requestAnimationFrame(loop);
  }
  if (motion && motion.addEventListener) motion.addEventListener('change', syncFrames);
  else if (motion && motion.addListener) motion.addListener(syncFrames);
  document.addEventListener('visibilitychange', syncFrames);
  syncFrames();
  window.addEventListener('resize', function () { resize(); if (!raf) draw(false); });
  window.addEventListener('lab:themechange', function () { if (!raf) draw(false); });

  // --- 頂列一鍵「☀ 淺色／🌙 深色」主題切換鈕（與 LabSettings 齒輪選單 100% 雙向同步） ---
  function getLang() {
    if (window.LabSettings && LabSettings.lang) return LabSettings.lang;
    return document.documentElement.getAttribute('lang') || 'zh-Hant';
  }
  function isLight() {
    return document.documentElement.getAttribute('data-theme') === 'light';
  }
  function syncThemeBtn(btn) {
    if (!btn) return;
    var light = isLight(), lang = getLang();
    var icon = light ? '🌙' : '☀';
    var txt = lang === 'en' ? (light ? 'Dark' : 'Light') : lang === 'zh-Hans' ? (light ? '深色' : '浅色') : (light ? '深色' : '淺色');
    var tip = lang === 'en' ? (light ? 'Switch to dark mode' : 'Switch to light mode')
      : lang === 'zh-Hans' ? (light ? '切换深色模式' : '切换浅色模式')
      : (light ? '切換深色模式' : '切換淺色模式');
    btn.innerHTML = '<span class="mb-i" aria-hidden="true">' + icon + '</span><span class="mb-t" data-no-convert>' + txt + '</span>';
    btn.title = tip;
    btn.setAttribute('aria-label', tip);
  }
  function mountThemeBtn() {
    if (document.getElementById('ov2-theme-btn')) return;
    var host = body.classList.contains('exam-page')
      ? document.querySelector('.learn-mast .mast-tools')
      : body.classList.contains('learn-lobby-page')
        ? document.querySelector('.site-top')
        : null;
    if (!host) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'ov2-theme-btn';
    btn.className = body.classList.contains('learn-lobby-page') ? 'mast-btn ov2-lobby-theme' : 'mast-btn';
    syncThemeBtn(btn);
    btn.addEventListener('click', function () {
      var next = isLight() ? 'dark' : 'light';
      if (window.LabSettings && typeof LabSettings.set === 'function') {
        LabSettings.set('theme', next);
      } else {
        document.documentElement.setAttribute('data-theme', next);
        if (window.LabSyncColorScheme) LabSyncColorScheme();
      }
      syncThemeBtn(btn);
    });
    host.appendChild(btn);
    window.addEventListener('lab:themechange', function () { syncThemeBtn(btn); });
    window.addEventListener('lab:settingschange', function () { syncThemeBtn(btn); });
    window.dispatchEvent(new Event('resize'));
  }

  // --- 逐句解題（#workpad）換句光學聚光浮現動效 ---
  function mountCaptionFlash() {
    if (reduced || !body.classList.contains('exam-page')) return;
    var cap = document.getElementById('caption');
    if (!cap || typeof MutationObserver === 'undefined') return;
    var lastText = '';
    var obs = new MutationObserver(function () {
      var cur = cap.textContent || '';
      if (!cur || cur === lastText) return;
      lastText = cur;
      var card = cap.closest('.caption-card'), board = document.getElementById('board');
      [card, board].forEach(function (el) {
        if (!el) return;
        el.classList.remove('ov2-step-flash');
        void el.offsetWidth;
        el.classList.add('ov2-step-flash');
      });
    });
    obs.observe(cap, { childList: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { mountThemeBtn(); mountCaptionFlash(); });
  } else {
    mountThemeBtn();
    mountCaptionFlash();
  }
})();
