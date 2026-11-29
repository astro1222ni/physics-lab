/* Astro Ni Lab 設計系統 v2 輕量環境星塵層（js/optical-v2.js）— 離屏與背景自動停幀省電 */
(function () {
  'use strict';
  var body = document.body;
  if (!body) return;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  if (!reduced) raf = requestAnimationFrame(loop);

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && !reduced && !raf) raf = requestAnimationFrame(loop);
  });
  window.addEventListener('resize', function () { resize(); if (!raf) draw(false); });
  window.addEventListener('lab:themechange', function () { if (!raf) draw(false); });
})();
