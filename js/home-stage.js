/* home-stage.js — 首頁發表會即時舞台、3D 傾斜光斑、遙測對接與投影片進場（零外連、嚴格省電） */
(function () {
  'use strict';
  var T = function (zh, en) { return window.LabSettings ? window.LabSettings.t(zh, en) : zh; };
  var stage = document.getElementById('hero-stage');
  if (!stage) return;

  var canvas = document.getElementById('stage-canvas');
  var ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
  var refl = document.getElementById('stage-refl');
  var rctx = refl && refl.getContext ? refl.getContext('2d') : null;
  var mqReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var mqFine = window.matchMedia ? window.matchMedia('(pointer: fine)') : null;
  var reduced = !!(mqReduce && mqReduce.matches);
  var finePointer = !!(mqFine && mqFine.matches);

  // 與 js/exam/114-core.js 完全一致的 114 學測第 25 題電子雙狹縫種子演算法（n=48, seed=7）
  function slitI(u) {
    var s = Math.PI * u * 0.2;
    var env = s ? Math.sin(s) / s : 1;
    var c = Math.cos(Math.PI * u);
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
      if (r() < slitI(u)) out.push([u, r(), 0.35 + r() * 0.65]);
    }
    return out;
  })();

  // 舞台四件真實展品
  var SLIDES = [
    {
      kind: 'slit',
      href: 'exam-114.html?q=25',
      kickerZh: '114 學測第 25 題・模擬',
      kickerEn: '2025 GSAT Q25 · Simulation',
      nowZh: '正在看：114 學測第 25 題 →',
      nowEn: 'Viewing: 2025 GSAT Q25 →',
      tagZh: '電子雙狹縫干涉',
      tagEn: 'Electron Double-Slit',
      badgeZh: '模擬',
      badgeEn: 'Simulation'
    },
    {
      kind: 'kepler',
      href: 'kepler.html',
      kickerZh: '克卜勒第二定律・即時計算',
      kickerEn: 'Kepler’s 2nd Law · Live Physics',
      nowZh: '正在看：克卜勒行星運動 →',
      nowEn: 'Viewing: Kepler’s Laws →',
      tagZh: '等時間掃過等面積',
      tagEn: 'Equal Areas in Equal Times',
      badgeZh: '即時引擎',
      badgeEn: 'Live Engine'
    },
    {
      kind: 'thumb',
      thumb: 'election-seats',
      href: 'election-seats.html',
      kickerZh: '公民與社會・剛上架',
      kickerEn: 'Civics · Just Added',
      nowZh: '正在看：選票怎麼變成席次 →',
      nowEn: 'Viewing: From Votes to Seats →',
      tagZh: '選票怎麼變成席次',
      tagEn: 'From Votes to Seats',
      badgeZh: '實拍縮圖',
      badgeEn: 'Live Preview'
    },
    {
      kind: 'thumb',
      thumb: 'sexagenary-cycle',
      href: 'sexagenary-cycle.html',
      kickerZh: '歷史・跨科機械聯動',
      kickerEn: 'History · Interlocking Gears',
      nowZh: '正在看：干支紀年的齒輪 →',
      nowEn: 'Viewing: Sexagenary Cycle →',
      tagZh: '天干地支六十甲子',
      tagEn: 'Gears of the 60-Year Cycle',
      badgeZh: '實拍縮圖',
      badgeEn: 'Live Preview'
    }
  ];

  var slideIdx = 0;
  var slideStart = performance.now();
  var SLIDE_MS = 6200;
  var pausedByUser = false;
  var manualUntil = 0;
  var inView = true;
  var running = false;
  var rafId = 0;
  var lastFrame = 0;
  var cw = 640, ch = 360, dpr = 1;
  var ptr = { active: false, nx: 0.5, ny: 0.5, tx: 0.5, ty: 0.5 };

  var nowLink = document.getElementById('stage-now-link');
  var kickerEl = document.getElementById('stage-kicker');
  var badgeEl = document.getElementById('stage-sim-badge');
  var thumbLayer = document.getElementById('stage-thumb-layer');
  var thumbImgs = thumbLayer ? Array.prototype.slice.call(thumbLayer.querySelectorAll('img[data-slide]')) : [];
  var reflImgs = Array.prototype.slice.call(document.querySelectorAll('.stage-refl-img[data-slide]'));
  var dots = Array.prototype.slice.call(document.querySelectorAll('.stage-tab[data-slide]'));
  var pauseBtn = document.getElementById('stage-pause');
  var progBar = document.getElementById('stage-progress');

  function updateSlideUI() {
    var s = SLIDES[slideIdx];
    if (nowLink) {
      nowLink.href = s.href;
      nowLink.textContent = T(s.nowZh, s.nowEn);
    }
    if (kickerEl) {
      kickerEl.textContent = T(s.kickerZh, s.kickerEn);
      kickerEl.classList.remove('is-pop');
      void kickerEl.offsetWidth;
      kickerEl.classList.add('is-pop');
    }
    if (badgeEl) {
      badgeEl.textContent = T(s.badgeZh, s.badgeEn);
      badgeEl.hidden = false;
    }
    var isThumb = s.kind === 'thumb';
    stage.classList.toggle('is-thumb-slide', isThumb);
    thumbImgs.forEach(function (img) {
      var active = Number(img.getAttribute('data-slide')) === slideIdx;
      img.classList.toggle('is-active', active);
      if (active) {
        img.classList.remove('kb-run');
        void img.offsetWidth;
        if (!reduced) img.classList.add('kb-run');
      }
    });
    reflImgs.forEach(function (img) {
      img.classList.toggle('is-active', Number(img.getAttribute('data-slide')) === slideIdx);
    });
    dots.forEach(function (b) {
      var active = Number(b.getAttribute('data-slide')) === slideIdx;
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
      b.classList.toggle('is-active', active);
    });
    if (progBar) {
      progBar.style.transform = 'scaleX(0)';
    }
    if (reduced) drawFrame(slideStart + 4200);
  }

  function goSlide(idx, byUser) {
    slideIdx = (idx + SLIDES.length) % SLIDES.length;
    slideStart = performance.now();
    if (byUser) manualUntil = slideStart + 12000;
    updateSlideUI();
    if (byUser && !running && inView && !document.hidden && !reduced) startLoop();
  }

  dots.forEach(function (b) {
    b.addEventListener('click', function () {
      goSlide(Number(b.getAttribute('data-slide')) || 0, true);
    });
  });

  if (pauseBtn) {
    var syncPause = function () {
      pauseBtn.setAttribute('aria-pressed', pausedByUser ? 'true' : 'false');
      pauseBtn.setAttribute('aria-label', pausedByUser ? T('繼續自動播放展示', 'Resume showcase autoplay') : T('暫停自動播放展示', 'Pause showcase autoplay'));
      pauseBtn.textContent = pausedByUser ? '▶' : '❚❚';
    };
    syncPause();
    pauseBtn.addEventListener('click', function () {
      pausedByUser = !pausedByUser;
      manualUntil = 0;
      slideStart = performance.now();
      syncPause();
    });
  }

  function resize() {
    if (!canvas) return;
    var rect = stage.getBoundingClientRect();
    cw = Math.max(260, Math.round(rect.width || 640));
    ch = Math.max(160, Math.round(rect.height || 320));
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    if (refl) {
      refl.width = Math.round(cw * Math.min(dpr, 1));
      refl.height = Math.max(40, Math.round(ch * 0.28 * Math.min(dpr, 1)));
    }
    drawFrame(performance.now());
  }

  // 展品 0：114 學測第 25 題電子雙狹縫（物理嚴謹：波紋限縮於擋板右側，落點依同種子累積）
  function drawSlit(c, w, h, elapsed) {
    // 深邃光學黑箱背景與頂部聚光燈
    var bg = c.createRadialGradient(w * 0.52, h * 0.08, 12, w * 0.5, h * 0.52, Math.max(w, h) * 0.85);
    bg.addColorStop(0, '#10272c');
    bg.addColorStop(0.55, '#081218');
    bg.addColorStop(1, '#04080d');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // 細緻光學座標微格
    c.strokeStyle = 'rgba(82,209,178,0.06)';
    c.lineWidth = 1;
    var step = Math.max(28, Math.round(w / 18));
    c.beginPath();
    for (var gx = step; gx < w; gx += step) { c.moveTo(gx, 0); c.lineTo(gx, h); }
    for (var gy = step; gy < h; gy += step) { c.moveTo(0, gy); c.lineTo(w, gy); }
    c.stroke();

    var srcX = w * 0.085;
    var wallX = w * 0.34;
    var scrX = w * 0.815;
    var midY = h * 0.5;
    var gapOffset = h * (0.095 + (ptr.ny - 0.5) * 0.045);
    var s1y = midY - gapOffset;
    var s2y = midY + gapOffset;
    var hueShift = (ptr.nx - 0.5) * 44; // 滑鼠微調電子物質波色調微光
    var waveCol = 'hsla(' + Math.round(166 + hueShift) + ', 78%, 62%, ';

    // 左側入射電子束（僅在擋板左側）
    var beamGrad = c.createLinearGradient(srcX, midY, wallX, midY);
    beamGrad.addColorStop(0, waveCol + '0.45)');
    beamGrad.addColorStop(1, waveCol + '0.07)');
    c.fillStyle = beamGrad;
    c.beginPath();
    c.moveTo(srcX, midY - 2);
    c.lineTo(wallX, midY - gapOffset * 1.55);
    c.lineTo(wallX, midY + gapOffset * 1.55);
    c.lineTo(srcX, midY + 2);
    c.closePath();
    c.fill();

    // 左側電子槍源點
    var srcGlow = c.createRadialGradient(srcX, midY, 1, srcX, midY, 22);
    srcGlow.addColorStop(0, '#cafff2');
    srcGlow.addColorStop(0.35, waveCol + '0.6)');
    srcGlow.addColorStop(1, waveCol + '0)');
    c.fillStyle = srcGlow;
    c.beginPath();
    c.arc(srcX, midY, 22, 0, Math.PI * 2);
    c.fill();

    // 嚴格裁切於擋板右側與屏幕之間，絕不穿回左側
    c.save();
    c.beginPath();
    c.rect(wallX + 2, 0, scrX - wallX - 2, h);
    c.clip();

    var safeElapsed = Math.max(0, elapsed);
    var waveSpeed = reduced ? 8 : (((safeElapsed * 0.045) % 24) + 24) % 24;
    var maxR = Math.hypot(scrX - wallX, h * 0.65);
    for (var r = waveSpeed; r < maxR; r += 24) {
      if (r <= 0.5) continue;
      var alpha = Math.max(0.03, 0.28 * (1 - r / maxR));
      c.strokeStyle = waveCol + alpha.toFixed(3) + ')';
      c.lineWidth = 1.35;
      c.beginPath();
      c.arc(wallX, s1y, r, -Math.PI * 0.48, Math.PI * 0.48);
      c.stroke();
      c.beginPath();
      c.arc(wallX, s2y, r, -Math.PI * 0.48, Math.PI * 0.48);
      c.stroke();
    }

    // 中央相長干涉光軸與次級亮紋光扇
    var orderScale = 1 + (ptr.nx - 0.5) * 0.25;
    for (var m = -2; m <= 2; m++) {
      var ty = midY + m * h * 0.145 * orderScale;
      var strength = Math.max(0.08, 0.22 - Math.abs(m) * 0.055);
      var ray = c.createLinearGradient(wallX, midY, scrX, ty);
      ray.addColorStop(0, waveCol + '0)');
      ray.addColorStop(0.35, waveCol + (strength * 0.55).toFixed(3) + ')');
      ray.addColorStop(1, 'rgba(240,190,79,' + strength.toFixed(3) + ')');
      c.strokeStyle = ray;
      c.lineWidth = m === 0 ? 12 : 7;
      c.beginPath();
      c.moveTo(wallX, midY);
      c.lineTo(scrX, ty);
      c.stroke();
    }
    c.restore();

    // 精密金屬雙狹縫擋板
    var slitHalf = Math.max(4, h * 0.022);
    c.fillStyle = '#1f2e37';
    c.strokeStyle = 'rgba(255,255,255,0.28)';
    c.lineWidth = 1;
    var segs = [
      [12, s1y - slitHalf],
      [s1y + slitHalf, s2y - slitHalf],
      [s2y + slitHalf, h - 12]
    ];
    for (var i = 0; i < segs.length; i++) {
      var y0 = segs[i][0], y1 = segs[i][1];
      if (y1 > y0) {
        c.fillRect(wallX - 3, y0, 6, y1 - y0);
        c.strokeRect(wallX - 3, y0, 6, y1 - y0);
      }
    }

    // 探測屏底板
    c.fillStyle = 'rgba(255,255,255,0.06)';
    c.fillRect(scrX, 16, 18, h - 32);
    c.strokeStyle = 'rgba(255,255,255,0.24)';
    c.beginPath();
    c.moveTo(scrX, 16);
    c.lineTo(scrX, h - 16);
    c.stroke();

    // 依時間逐顆累積 48 顆同種子電子落點
    var count = reduced ? ELECTRONS.length : Math.min(ELECTRONS.length, Math.max(8, Math.floor((elapsed / 4600) * ELECTRONS.length) + 6));
    var spanY = h * 0.41;
    for (var j = 0; j < count; j++) {
      var e = ELECTRONS[j];
      var py = midY + (e[0] / 4.6) * spanY * orderScale;
      var px = scrX + 3 + e[1] * 12;
      var isFresh = !reduced && j >= count - 2;
      c.fillStyle = isFresh ? '#fff6d1' : (j % 3 === 0 ? '#f0be4f' : '#6ff2d1');
      c.beginPath();
      c.arc(px, py, isFresh ? 3.2 : 2.1, 0, Math.PI * 2);
      c.fill();
      if (isFresh) {
        c.fillStyle = 'rgba(240,190,79,0.28)';
        c.beginPath();
        c.arc(px, py, 9, 0, Math.PI * 2);
        c.fill();
      }
    }

    // 右側理論強度包絡曲線 I(u) = cos^2(pi u) * sinc^2(0.2 pi u)
    var curveBase = scrX + 24;
    var curveW = Math.max(26, w - curveBase - 14);
    c.beginPath();
    c.moveTo(curveBase, midY - spanY);
    for (var s = 0; s <= 90; s++) {
      var u = -4.6 + (9.2 * s) / 90;
      var val = slitI(u);
      var cy = midY + (u / 4.6) * spanY * orderScale;
      var cx = curveBase + val * curveW;
      c.lineTo(cx, cy);
    }
    c.lineTo(curveBase, midY + spanY);
    c.closePath();
    var envFill = c.createLinearGradient(curveBase, 0, curveBase + curveW, 0);
    envFill.addColorStop(0, 'rgba(82,209,178,0.06)');
    envFill.addColorStop(1, 'rgba(240,190,79,0.42)');
    c.fillStyle = envFill;
    c.fill();

    c.beginPath();
    for (var k = 0; k <= 90; k++) {
      var uk = -4.6 + (9.2 * k) / 90;
      var vk = slitI(uk);
      var yk = midY + (uk / 4.6) * spanY * orderScale;
      var xk = curveBase + vk * curveW;
      if (k === 0) c.moveTo(xk, yk); else c.lineTo(xk, yk);
    }
    c.strokeStyle = '#f6ce6e';
    c.lineWidth = 1.8;
    c.stroke();

    // 精準低調的計數讀數（置於擋板左側下方，永不與右下「正在看」連結重疊）
    c.fillStyle = 'rgba(230,242,240,0.82)';
    c.font = '600 12px ui-monospace, Consolas, monospace';
    c.fillText('e\u207b ' + count + ' / 48', 14, h - 14);
  }

  // 展品 1：克卜勒第二定律（嚴謹解開普勒方程 M = E - e sin E，近日快、遠日慢）
  function solveKepler(M, ecc) {
    var E = M;
    for (var i = 0; i < 5; i++) E = E - (E - ecc * Math.sin(E) - M) / (1 - ecc * Math.cos(E));
    return E;
  }
  function drawKepler(c, w, h, elapsed) {
    var bg = c.createRadialGradient(w * 0.62, h * 0.5, 10, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    bg.addColorStop(0, '#1e1b10');
    bg.addColorStop(0.5, '#091119');
    bg.addColorStop(1, '#04070d');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // 靜態微星點
    c.fillStyle = 'rgba(220,238,245,0.35)';
    for (var st = 0; st < 26; st++) {
      var sx = ((st * 137.5) % 100) * 0.01 * w;
      var sy = ((st * 73.1 + 19) % 100) * 0.01 * h;
      c.fillRect(sx, sy, st % 3 === 0 ? 2 : 1.2, st % 3 === 0 ? 2 : 1.2);
    }

    var ecc = Math.max(0.24, Math.min(0.64, 0.50 + (ptr.nx - 0.5) * 0.24));
    var a = Math.min(w * 0.37, h * 0.42 / Math.sqrt(1 - ecc * ecc));
    var b = a * Math.sqrt(1 - ecc * ecc);
    var cx = w * 0.48;
    var cy = h * 0.52;
    var fDist = a * ecc;
    var sunX = cx + fDist;
    var sunY = cy;

    function posAtM(M) {
      var E = solveKepler(M, ecc);
      return { x: cx + a * Math.cos(E), y: cy + b * Math.sin(E), E: E };
    }

    // 繪製兩個等時間間隔（ΔM 相同 ⇒ 面積嚴格相等）的掃描扇形
    function drawSector(M0, dM, fillCol, strokeCol) {
      c.beginPath();
      c.moveTo(sunX, sunY);
      var steps = 20;
      for (var i = 0; i <= steps; i++) {
        var p = posAtM(M0 + (dM * i) / steps);
        c.lineTo(p.x, p.y);
      }
      c.closePath();
      c.fillStyle = fillCol;
      c.fill();
      c.strokeStyle = strokeCol;
      c.lineWidth = 1.2;
      c.stroke();
    }
    var dM = 0.42;
    drawSector(-dM * 0.5, dM, 'rgba(82,209,178,0.28)', 'rgba(110,240,208,0.65)');
    drawSector(Math.PI - dM * 0.5, dM, 'rgba(240,190,79,0.24)', 'rgba(245,204,104,0.62)');

    // 橢圓軌道與半長軸虛線
    c.strokeStyle = 'rgba(255,255,255,0.22)';
    c.lineWidth = 1.4;
    c.beginPath();
    c.ellipse(cx, cy, a, b, 0, 0, Math.PI * 2);
    c.stroke();

    c.setLineDash([4, 4]);
    c.strokeStyle = 'rgba(255,255,255,0.14)';
    c.beginPath();
    c.moveTo(cx - a, cy);
    c.lineTo(cx + a, cy);
    c.stroke();
    c.setLineDash([]);

    // 恆星發光焦點
    var sunGlow = c.createRadialGradient(sunX, sunY, 2, sunX, sunY, 34);
    sunGlow.addColorStop(0, '#fff9d9');
    sunGlow.addColorStop(0.28, '#f5c04a');
    sunGlow.addColorStop(0.65, 'rgba(240,165,45,0.22)');
    sunGlow.addColorStop(1, 'rgba(240,165,45,0)');
    c.fillStyle = sunGlow;
    c.beginPath();
    c.arc(sunX, sunY, 34, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#fff5c4';
    c.beginPath();
    c.arc(sunX, sunY, 8.5, 0, Math.PI * 2);
    c.fill();

    // 行星當前位置與動感發光尾跡
    var Mnow = reduced ? 0.55 : (elapsed * 0.00125) % (Math.PI * 2);
    var pNow = posAtM(Mnow);

    for (var tr = 12; tr >= 1; tr--) {
      var pt = posAtM(Mnow - tr * 0.055);
      c.fillStyle = 'rgba(110,242,210,' + ((1 - tr / 13) * 0.42).toFixed(3) + ')';
      c.beginPath();
      c.arc(pt.x, pt.y, Math.max(1.4, 5.2 * (1 - tr / 14)), 0, Math.PI * 2);
      c.fill();
    }

    // 向徑線
    c.strokeStyle = 'rgba(255,255,255,0.45)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(sunX, sunY);
    c.lineTo(pNow.x, pNow.y);
    c.stroke();

    // 切線速度箭頭（與瞬時速率成比例）
    var pNext = posAtM(Mnow + 0.03);
    var vx = pNext.x - pNow.x, vy = pNext.y - pNow.y;
    var vScale = 2.6;
    c.strokeStyle = '#6cf0d0';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(pNow.x, pNow.y);
    c.lineTo(pNow.x + vx * vScale, pNow.y + vy * vScale);
    c.stroke();

    // 行星本體
    var pGlow = c.createRadialGradient(pNow.x, pNow.y, 1, pNow.x, pNow.y, 15);
    pGlow.addColorStop(0, '#dffff8');
    pGlow.addColorStop(0.45, '#52d1b2');
    pGlow.addColorStop(1, 'rgba(82,209,178,0)');
    c.fillStyle = pGlow;
    c.beginPath();
    c.arc(pNow.x, pNow.y, 15, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#e7fff9';
    c.beginPath();
    c.arc(pNow.x, pNow.y, 5, 0, Math.PI * 2);
    c.fill();

    // 嚴謹數學標記
    c.fillStyle = 'rgba(235,244,242,0.86)';
    c.font = '600 12px ui-monospace, Consolas, monospace';
    c.fillText('dA / dt = const   e = ' + ecc.toFixed(2), 14, h - 14);
  }

  function drawFrame(now) {
    if (!ctx) return;
    var s = SLIDES[slideIdx];
    var elapsed = now - slideStart;
    if (s.kind !== 'thumb') {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (s.kind === 'slit') drawSlit(ctx, cw, ch, elapsed);
      else drawKepler(ctx, cw, ch, elapsed);
      ctx.restore();
      // 同步繪製下方鏡面地面倒影（取舞台底部 28% 垂直翻轉淡出）
      if (rctx && refl && refl.width > 0 && refl.height > 0) {
        rctx.save();
        rctx.clearRect(0, 0, refl.width, refl.height);
        rctx.translate(0, refl.height);
        rctx.scale(1, -1);
        rctx.drawImage(canvas, 0, canvas.height * 0.72, canvas.width, canvas.height * 0.28, 0, 0, refl.width, refl.height);
        rctx.restore();
      }
    }
  }

  function tick(now) {
    if (!inView || document.hidden || reduced) {
      running = false;
      rafId = 0;
      return;
    }
    var minInterval = finePointer && window.innerWidth >= 720 ? 16 : 33; // 手機省電 30fps
    if (now - lastFrame >= minInterval) {
      lastFrame = now;
      // 平滑跟隨滑鼠微擾
      ptr.nx += (ptr.tx - ptr.nx) * 0.1;
      ptr.ny += (ptr.ty - ptr.ny) * 0.1;
      var elapsed = now - slideStart;
      if (!pausedByUser && now >= manualUntil) {
        if (progBar) progBar.style.transform = 'scaleX(' + Math.min(1, elapsed / SLIDE_MS).toFixed(3) + ')';
        if (elapsed >= SLIDE_MS) {
          goSlide(slideIdx + 1, false);
        }
      }
      drawFrame(now);
    }
    rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (running || reduced || !inView || document.hidden) return;
    running = true;
    lastFrame = 0;
    rafId = requestAnimationFrame(tick);
  }
  function stopLoop() {
    running = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  }

  // 捲離視窗立即停幀，切到背景立刻停幀
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      inView = !!(entries[0] && entries[0].isIntersecting);
      if (inView) startLoop(); else stopLoop();
    }, { threshold: 0.02 }).observe(stage);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopLoop(); else if (inView) startLoop();
  });

  // 桌機滑鼠互動微擾畫布（手機觸控完全不攔截捲動）
  if (finePointer && !reduced) {
    stage.addEventListener('pointermove', function (e) {
      var r = stage.getBoundingClientRect();
      if (!r.width || !r.height) return;
      ptr.active = true;
      ptr.tx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      ptr.ty = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
      stage.style.setProperty('--mx', (ptr.tx * 100).toFixed(1) + '%');
      stage.style.setProperty('--my', (ptr.ty * 100).toFixed(1) + '%');
    });
    stage.addEventListener('pointerleave', function () {
      ptr.active = false;
      ptr.tx = 0.5;
      ptr.ty = 0.5;
    });
  }

  // 桌機 3D 透視傾斜與鏡面跟隨光斑（±3.5° 克制精密）
  if (finePointer && !reduced) {
    var tilts = document.querySelectorAll('[data-tilt]');
    tilts.forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var px = (e.clientX - r.left) / r.width;
        var py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        card.style.setProperty('--rx', ((0.5 - py) * 6.5).toFixed(2) + 'deg');
        card.style.setProperty('--ry', ((px - 0.5) * 7.5).toFixed(2) + 'deg');
      });
      card.addEventListener('pointerleave', function () {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });
  }

  // 遙測條與大數字動態資料對接（不寫死數字，在線口徑嚴守「分頁開著實驗室」或「全天候開放」）
  function syncDynamicCounts() {
    var labN = (window.LAB_LIVE_MODULES && window.LAB_LIVE_MODULES.length) || 192;
    var subN = (window.LAB_SUBJECTS && window.LAB_SUBJECTS.length) || 17;
    var examN = 40;
    if (window.LAB_LEARN_UNITS && window.LAB_LEARN_UNITS.length) {
      var ex = window.LAB_LEARN_UNITS.filter(function (u) { return u && u.file && u.file.indexOf('exam-') === 0; }).length;
      if (ex > 0) examN = ex;
    }
    var telLabs = document.getElementById('tel-labs-meta');
    if (telLabs) {
      telLabs.textContent = T(subN + ' 科・' + labN + ' 個實驗', subN + ' subjects · ' + labN + ' labs');
    }
    var telExams = document.getElementById('tel-exams-meta');
    if (telExams) {
      telExams.textContent = T(examN + ' 題學測動畫詳解', examN + ' animated GSAT solutions');
    }
    document.querySelectorAll('[data-count-key]').forEach(function (el) {
      var k = el.getAttribute('data-count-key');
      var target = k === 'labs' ? labN : k === 'subjects' ? subN : examN;
      el.setAttribute('data-count', String(target));
      if (reduced || el.getAttribute('data-counted') === '1') el.textContent = String(target);
    });
  }

  // 監看 #site-totals 裡由 stats.js 寫入的在線數（不修改 stats.js，只同步口徑）
  var telLive = document.getElementById('tel-live-text');
  function syncOnlineText() {
    if (!telLive) return;
    var totals = document.getElementById('site-totals');
    var onlineItem = totals && totals.querySelector('.stat-online:not([hidden]) [data-k="online"]');
    var raw = onlineItem ? onlineItem.textContent : '';
    var m = raw && raw.match(/\d[\d,]*/);
    var n = m ? parseInt(m[0].replace(/,/g, ''), 10) : 0;
    if (n > 0) {
      telLive.textContent = T('此刻 ' + n + ' 個分頁開著實驗室', n + (n === 1 ? ' tab open right now' : ' tabs open right now'));
      telLive.parentElement && telLive.parentElement.classList.add('is-live');
    } else {
      telLive.textContent = T('全天候開放・免安裝', 'Always open · No install');
      telLive.parentElement && telLive.parentElement.classList.remove('is-live');
    }
  }
  var siteTotals = document.getElementById('site-totals');
  if (siteTotals && 'MutationObserver' in window) {
    new MutationObserver(syncOnlineText).observe(siteTotals, { childList: true, subtree: true, characterData: true, attributes: true });
  }

  // Keynote 投影片單次入場動畫與數字 count-up（≤ 600ms，不劫持捲動）
  function animateCount(el) {
    var target = parseInt(el.getAttribute('data-count') || el.textContent, 10);
    if (!isFinite(target) || el.getAttribute('data-counted') === '1') return;
    el.setAttribute('data-counted', '1');
    if (reduced) { el.textContent = String(target); return; }
    var t0 = performance.now(), dur = 560;
    function step(now) {
      var p = Math.min(1, (now - t0) / dur);
      var ease = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * ease));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  var reveals = Array.prototype.slice.call(document.querySelectorAll('.kn-reveal'));
  if (reduced || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
    document.querySelectorAll('[data-count]').forEach(animateCount);
  } else {
    var revObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        entry.target.querySelectorAll('[data-count]').forEach(animateCount);
        revObs.unobserve(entry.target);
      });
    }, { threshold: 0.14 });
    reveals.forEach(function (el) { revObs.observe(el); });
  }

  // 最新上架：為近 7 天內上架的卡片加上「剛出爐」徽章
  function markFreshCards() {
    var meta = document.querySelector('meta[name="lab-updated"]');
    var refStr = meta ? meta.getAttribute('content') : '';
    var refDate = refStr ? new Date(refStr.replace(' ', 'T')) : new Date();
    if (isNaN(refDate.getTime())) refDate = new Date();
    var refYear = refDate.getFullYear();
    document.querySelectorAll('#latest-labs .entry-card').forEach(function (card) {
      if (card.querySelector('.fresh-badge')) return;
      var note = card.querySelector('.entry-note');
      if (!note) return;
      var m = note.textContent.match(/(\d{1,2})\/(\d{1,2})/);
      if (!m) return;
      var d = new Date(refYear, parseInt(m[1], 10) - 1, parseInt(m[2], 10));
      if (d - refDate > 30 * 86400000) d.setFullYear(refYear - 1);
      var diffDays = (refDate - d) / 86400000;
      if (diffDays >= -1 && diffDays <= 2.5) {
        var b = document.createElement('span');
        b.className = 'fresh-badge';
        b.textContent = T('剛出爐', 'Fresh');
        card.appendChild(b);
      }
    });
  }

  // 動態對齊頂列右側保留寬度：確保 QR 鍵永遠貼齊 .lab-account 左側 10px，任何語系／會員暱稱／字級零重疊
  var homeTop = document.querySelector('.home-top');
  var navIn = document.querySelector('.home-nav-in');
  function syncNavReserve() {
    if (!homeTop || !navIn) return;
    var acct = document.querySelector('.lab-account');
    var gear = document.querySelector('.lab-gear');
    var navRect = navIn.getBoundingClientRect();
    var padR = parseFloat(getComputedStyle(navIn).paddingRight) || 12;
    var contentRight = navRect.right - padR;
    var leftMost = contentRight;
    if (gear && gear.getClientRects().length) leftMost = Math.min(leftMost, gear.getBoundingClientRect().left);
    if (acct && acct.getClientRects().length) leftMost = Math.min(leftMost, acct.getBoundingClientRect().left);
    var reserve = Math.max(56, Math.ceil(contentRight - leftMost) + 10);
    homeTop.style.setProperty('--home-nav-reserve', reserve + 'px');
  }
  if ('MutationObserver' in window) {
    var wrapEl = document.querySelector('.wrap') || document.body;
    new MutationObserver(function () { requestAnimationFrame(syncNavReserve); })
      .observe(wrapEl, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
  }
  window.addEventListener('lab:account', function () { setTimeout(syncNavReserve, 30); });
  window.addEventListener('resize', syncNavReserve);
  setTimeout(syncNavReserve, 60);
  setTimeout(syncNavReserve, 400);

  // 頂列快捷搜尋鈕：平滑捲到搜尋框並聚焦
  var navSearchBtn = document.getElementById('nav-search-jump');
  var qInput = document.getElementById('q');
  if (navSearchBtn && qInput) {
    navSearchBtn.addEventListener('click', function () {
      qInput.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
      setTimeout(function () { qInput.focus(); }, reduced ? 0 : 180);
    });
  }

  // 暴露唯讀狀態供驗收與自動化檢查核實省電停幀
  window.__homeStageState = function () {
    return { running: running, inView: inView, reduced: reduced, slide: slideIdx, paused: pausedByUser };
  };

  function syncReflImages() {
    reflImgs.forEach(function (rImg) {
      var idx = rImg.getAttribute('data-slide');
      var srcImg = thumbLayer && thumbLayer.querySelector('img[data-slide="' + idx + '"]');
      if (srcImg && srcImg.getAttribute('src') && rImg.getAttribute('src') !== srcImg.getAttribute('src')) {
        rImg.setAttribute('src', srcImg.getAttribute('src'));
      }
    });
  }

  syncDynamicCounts();
  syncOnlineText();
  markFreshCards();
  updateSlideUI();
  syncReflImages();
  resize();
  startLoop();

  window.addEventListener('resize', resize);
  window.addEventListener('lab:themechange', function () {
    setTimeout(syncReflImages, 0);
    drawFrame(performance.now());
  });
})();
