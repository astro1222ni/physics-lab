/**
 * LabView3DNav：3D 畫面的「旋轉｜平移」切換、朝游標縮放與選配「傾斜微視差」（站長 11/16、11/29）。
 *
 * 站長原話：「在 3D 的畫面也要可以做拖曳，不要只是原地放大縮小。也就是說，它可以左右、上下或斜方向拖曳，
 * 這樣我纔有辦法拖到我想局部放大看的位置。」
 *
 * 用法（在建立 OrbitControls 之後）：
 *   const nav = LabView3DNav.attach({ THREE, controls, host, radius: 30, T });
 *   fit() 之後呼叫 nav.home()；dispose 時呼叫 nav.dispose()。
 * - 平移模式：單指或滑鼠左鍵拖曳就平移（上下左右、斜向都可以）；旋轉模式維持原本的單指旋轉。
 * - 兩種模式都可以：雙指捏合縮放＋平移、滾輪朝游標所在位置放大、右鍵或 Shift＋左鍵平移、方向鍵平移。
 * - 畫面中心（target）限制在 home 周圍 radius 以內，不會拖到場景外找不回來。
 * - 「＋／－」鈕朝目前畫面中心縮放，給沒有滾輪又不方便捏合的情況。
 * - 傾斜微視差（預設關閉）：僅於觸控陀螺儀裝置顯示 44×44 純圖示鍵（窄畫布放不下時自動收起，絕不換成兩排或蓋住圖說）；
 *   開啟後隨手機傾斜在 ±4° 內阻尼平滑微調視角，拖曳／隱藏／減動／錄影時完整停用監聽與 rAF，關閉後精確回到原位。
 * - 直拿／橫拿自動調鏡頭距離與 FOV：僅在呼叫端明確傳入 responsiveCamera 參數（opt-in）時生效，絕不改動既有頁面預設鏡頭。
 */
(function () {
  'use strict';
  const KEY = 'lab3dNavMode';
  const STYLE_ID = 'lab-view3d-nav-style';
  const DEG = Math.PI / 180;
  const TAU = Math.PI * 2;
  const MAX_TILT_RAD = 4 * DEG;      // 視差最大偏角 ±4°
  const FULL_TILT_DEG = 18;          // 手機傾斜 ±18° 即對應滿偏角 ±4°
  const TILT_SMOOTH = 0.12;          // 阻尼平滑係數

  function css() {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = [
      '.v3nav{position:absolute;left:8px;bottom:8px;z-index:3;display:flex;gap:6px;align-items:center;pointer-events:none}',
      '.v3nav>*{pointer-events:auto}',
      '.v3nav [hidden]{display:none!important}',
      '.v3nav-seg{display:flex;flex:none;border-radius:12px;overflow:hidden;border:1px solid var(--line,rgba(127,127,127,.35));background:color-mix(in srgb,var(--surface,#fff) 86%,transparent);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);box-shadow:0 2px 10px rgba(0,0,0,.18)}',
      '.v3nav button{min-width:44px;min-height:44px;padding:0 10px;border:0;background:transparent;color:var(--text,#222);font:600 calc(14px * var(--fs,1))/1 system-ui,sans-serif;display:flex;align-items:center;gap:6px;cursor:pointer}',
      '.v3nav button+button{border-left:1px solid var(--line,rgba(127,127,127,.35))}',
      '.v3nav button[aria-pressed="true"]{background:var(--accent,#5b8def);color:#fff}',
      '.v3nav button[disabled]{opacity:.45;cursor:not-allowed}',
      '.v3nav button.v3nav-tilt{width:44px;min-width:44px;height:44px;min-height:44px;padding:0;justify-content:center}',
      '.v3nav svg{width:20px;height:20px;flex:none}',
      '.v3nav-hint{pointer-events:none!important;font:500 calc(12px * var(--fs,1))/1.3 system-ui,sans-serif;color:var(--text,#222);background:color-mix(in srgb,var(--surface,#fff) 80%,transparent);padding:4px 8px;border-radius:8px;max-width:46vw}',
      '@media (max-width:520px){.v3nav-hint{display:none}.v3nav button{padding:0 8px}.v3nav button.v3nav-tilt{padding:0}}'
    ].join('');
    document.head.appendChild(s);
  }

  const ICON_ROT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/></svg>';
  const ICON_PAN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v20M2 12h20"/><path d="M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3"/></svg>';
  const ICON_TILT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="3" width="12" height="18" rx="2.5"/><path d="M10 17.5h4"/><path d="M3 9l2-2 2 2M21 15l-2 2-2-2"/></svg>';

  function clampNum(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  /** 對齊 OrbitControls 方位角夾限邏輯（支援跨越 ±π 的區間） */
  function clampAzimuth(theta, minAz, maxAz) {
    if (!isFinite(minAz) || !isFinite(maxAz)) return theta;
    let lo = minAz, hi = maxAz;
    if (lo < -Math.PI) lo += TAU; else if (lo > Math.PI) lo -= TAU;
    if (hi < -Math.PI) hi += TAU; else if (hi > Math.PI) hi -= TAU;
    let t = theta;
    while (t < -Math.PI) t += TAU;
    while (t > Math.PI) t -= TAU;
    if (lo <= hi) return clampNum(t, lo, hi);
    return (t > hi && t < lo) ? (Math.abs(t - lo) < Math.abs(t - hi) ? lo : hi) : t;
  }

  /** 由陀螺儀相對傾角（度）與螢幕旋轉角（0/90/-90/180）計算目標球座標視角偏移（弧度，夾在 ±4°） */
  function calcTiltTarget(dBeta, dGamma, screenAngle, maxRad) {
    const limit = typeof maxRad === 'number' ? maxRad : MAX_TILT_RAD;
    if (!isFinite(dBeta) || !isFinite(dGamma)) return { az: 0, pol: 0 };
    const ang = ((screenAngle || 0) % 360 + 360) % 360;
    let rx = dGamma, ry = dBeta;
    if (ang === 90) { rx = -dBeta; ry = dGamma; }
    else if (ang === 270) { rx = dBeta; ry = -dGamma; }
    else if (ang === 180) { rx = -dGamma; ry = -dBeta; }
    const nx = clampNum(rx / FULL_TILT_DEG, -1, 1);
    const ny = clampNum(ry / FULL_TILT_DEG, -1, 1);
    return { az: (nx * limit) || 0, pol: (-ny * limit) || 0 };
  }

  /** 選配（opt-in）直拿／橫拿相機距離與垂直視角補償計算 */
  function calcResponsiveCam(cfg, aspect) {
    const baseDist = cfg.baseDistance > 0 ? cfg.baseDistance : 10;
    const baseFov = cfg.baseFov > 0 ? cfg.baseFov : 35;
    const refAspect = cfg.refAspect > 0 ? cfg.refAspect : 1.35;
    const a = aspect > 0.2 ? aspect : refAspect;
    if (a >= 1) {
      const wideScale = a > 2.1 ? Math.min(1.18, a / 2.1) : 1;
      return { distance: baseDist * wideScale, fov: baseFov, isPortrait: false };
    }
    const power = typeof cfg.portraitPower === 'number' ? cfg.portraitPower : 0.58;
    const zoom = typeof cfg.portraitZoom === 'number' ? cfg.portraitZoom : 1;
    const ratio = Math.pow(refAspect / Math.max(0.45, a), power) / Math.max(0.5, zoom);
    const maxScale = cfg.maxDistanceScale > 1 ? cfg.maxDistanceScale : 1.65;
    const distance = baseDist * clampNum(ratio, 0.78, maxScale);
    const fovBoost = clampNum((1 - a) * 10, 0, 6);
    const fov = clampNum(baseFov + fovBoost, cfg.minFov || 24, cfg.maxFov || 52);
    return { distance: distance, fov: fov, isPortrait: true };
  }

  function isBlockedEnv(w) {
    const win = w || (typeof window !== 'undefined' ? window : null);
    if (!win) return true;
    if (win.__LAB_RECORDING) return true;
    try {
      if (win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
      const q = win.location && win.location.search || '';
      if (/[?&](?:record|embed)=1(?:&|$)/.test(q)) return true;
    } catch (e) { /* 忽略 */ }
    return false;
  }

  function isCoarsePointer(w) {
    const win = w || (typeof window !== 'undefined' ? window : null);
    try {
      return !!(win && win.matchMedia && win.matchMedia('(pointer: coarse)').matches);
    } catch (e) { return false; }
  }

  function getScreenAngle(w) {
    const win = w || (typeof window !== 'undefined' ? window : null);
    try {
      if (typeof screen !== 'undefined' && screen && screen.orientation && typeof screen.orientation.angle === 'number') return screen.orientation.angle;
      if (win && typeof win.orientation === 'number') return win.orientation;
    } catch (e) { /* 忽略 */ }
    return 0;
  }

  function rectsOverlap(a, b) {
    return a.width > 0 && a.height > 0 && b.width > 0 && b.height > 0 &&
      a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5;
  }

  function padRect(r, pad) {
    return {
      left: r.left - pad,
      top: r.top - pad,
      right: r.right + pad,
      bottom: r.bottom + pad,
      width: r.width + pad * 2,
      height: r.height + pad * 2
    };
  }

  /** 掃描 3D 區塊內所有可見文字與圖說外框（不使用選擇器白名單，排除工具列自身與畫布） */
  function collectVisibleTextRects(rootEl, hostRect, barEl, docObj, winObj) {
    const out = [];
    if (!rootEl || !docObj || typeof docObj.createTreeWalker !== 'function') return out;
    const seenEl = new Set();
    const walker = docObj.createTreeWalker(rootEl, 4 /* NodeFilter.SHOW_TEXT */);
    const range = typeof docObj.createRange === 'function' ? docObj.createRange() : null;
    for (let node; (node = walker.nextNode());) {
      if (!node.nodeValue || !/\S/.test(node.nodeValue)) continue;
      const p = node.parentElement;
      if (!p || barEl.contains(p)) continue;
      const tag = (p.tagName || '').toLowerCase();
      if (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'canvas' || tag === 'svg') continue;
      if (winObj && typeof winObj.getComputedStyle === 'function') {
        const cs = winObj.getComputedStyle(p);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue;
      }
      if (range) {
        try {
          range.selectNodeContents(node);
          const rects = range.getClientRects();
          for (let i = 0; i < rects.length; i++) {
            const rc = rects[i];
            if (rc.width > 0.5 && rc.height > 0.5 && rectsOverlap(rc, hostRect)) out.push(rc);
          }
        } catch (e) { /* 忽略 */ }
      }
      // 同時納入包覆該文字的小型圖說底框（保護膠囊或卡片內距邊框不被壓到）
      if (!seenEl.has(p) && typeof p.getBoundingClientRect === 'function') {
        seenEl.add(p);
        const pr = p.getBoundingClientRect();
        if (pr.width > 0.5 && pr.height > 0.5 && pr.width < hostRect.width * 0.95 && pr.height < 160 && rectsOverlap(pr, hostRect)) {
          out.push(pr);
        }
      }
    }
    return out;
  }

  function attach(o) {
    const THREE = o.THREE, controls = o.controls, host = o.host;
    const T = o.T || function (a) { return a; };
    const radius = o.radius || 30;
    css();
    controls.enablePan = true;
    controls.screenSpacePanning = true;   // 上下拖就是畫面上下，不是沿地面前後
    if ('zoomToCursor' in controls) controls.zoomToCursor = true;   // 朝游標所在位置放大
    controls.keyPanSpeed = 14;
    try { if (o.canvas && controls.listenToKeyEvents) controls.listenToKeyEvents(o.canvas); } catch (e) { /* 舊版沒有 */ }

    let mode = 'rotate';
    try { if (localStorage.getItem(KEY) === 'pan') mode = 'pan'; } catch (e) { /* 無法讀取就用預設 */ }
    const home = controls.target.clone();

    // 生命週期與傾斜微視差狀態（預設關閉；桌面與無陀螺儀裝置不渲染視差鍵）
    const win = o.window || (typeof window !== 'undefined' ? window : null);
    const doc = o.document || (typeof document !== 'undefined' ? document : null);
    const hasOrientationApi = !!(win && 'DeviceOrientationEvent' in win);
    const showTiltUi = o.tilt === 'always' || (o.tilt !== false && hasOrientationApi && isCoarsePointer(win));
    let disposed = false;
    let tiltOn = false;
    let baseBeta = null, baseGamma = null;
    let baseOffset = null, baseSph = null;
    let targetAz = 0, targetPol = 0;
    let curAz = 0, curPol = 0;
    let hasTiltMoved = false;
    let rafId = 0;
    let listening = false;
    let userDragging = false;
    let internalChange = false;

    const bar = (doc || document).createElement('div');
    bar.className = 'v3nav';
    bar.innerHTML =
      '<div class="v3nav-seg" role="group" aria-label="' + T('3D 拖曳方式', '3D drag mode') + '">' +
        '<button type="button" data-m="rotate">' + ICON_ROT + '<span class="v3nav-lbl">' + T('旋轉', 'Rotate') + '</span></button>' +
        '<button type="button" data-m="pan">' + ICON_PAN + '<span class="v3nav-lbl">' + T('平移', 'Pan') + '</span></button>' +
      '</div>' +
      '<div class="v3nav-seg" role="group" aria-label="' + T('縮放', 'Zoom') + '">' +
        '<button type="button" data-z="in" aria-label="' + T('放大', 'Zoom in') + '">＋</button>' +
        '<button type="button" data-z="out" aria-label="' + T('縮小', 'Zoom out') + '">－</button>' +
      '</div>' +
      (showTiltUi
        ? '<div class="v3nav-seg" data-seg="tilt" role="group" aria-label="' + T('傾斜微視差', 'Tilt parallax') + '">' +
            '<button type="button" class="v3nav-tilt" data-tilt="toggle" aria-pressed="false">' + ICON_TILT + '</button>' +
          '</div>'
        : '') +
      '<span class="v3nav-hint"></span>';
    host.appendChild(bar);
    const hint = bar.querySelector('.v3nav-hint');
    const tiltBtn = bar.querySelector('[data-tilt="toggle"]');
    const segDrag = bar.querySelectorAll('.v3nav-seg')[0];
    const segZoom = bar.querySelectorAll('.v3nav-seg')[1];
    const segTilt = bar.querySelector('[data-seg="tilt"]');

    const reqFrame = (win && win.requestAnimationFrame) ? win.requestAnimationFrame.bind(win) : requestAnimationFrame;
    const cancelFrame = (win && win.cancelAnimationFrame) ? win.cancelAnimationFrame.bind(win) : cancelAnimationFrame;

    const scanRoot = (host && host.parentElement && host.parentElement.clientHeight > 0 &&
      host.parentElement.clientHeight <= (host.clientHeight || 0) + 80) ? host.parentElement : host;

    const FIT_THROTTLE_MS = 300;
    const setTimer = (win && win.setTimeout) ? win.setTimeout.bind(win) : setTimeout;
    const clearTimer = (win && win.clearTimeout) ? win.clearTimeout.bind(win) : clearTimeout;
    const MutObs = (win && win.MutationObserver) || (typeof MutationObserver !== 'undefined' ? MutationObserver : null);
    let layoutObserver = null, textObserver = null, textObserving = false;
    let onWinResize = null, fitTimer = 0, fitScanCount = 0;
    let hadVisibleText = false, initialEmptyFastUsed = false;

    function clearFitTimer() {
      if (fitTimer) {
        clearTimer(fitTimer);
        fitTimer = 0;
      }
    }

    function disconnectTextObserver() {
      clearFitTimer();
      if (textObserver && textObserving) {
        textObserver.disconnect();
        textObserving = false;
      }
    }

    function scheduleFitTilt() {
      if (!segTilt || o.tilt === 'always' || segTilt.hidden || fitTimer || disposed) return;
      let delay = FIT_THROTTLE_MS;
      if (!hadVisibleText && !initialEmptyFastUsed) {
        initialEmptyFastUsed = true;
        delay = 16;
      }
      fitTimer = setTimer(function () {
        fitTimer = 0;
        if (!disposed && segTilt && !segTilt.hidden) fitTiltSlot();
      }, delay);
    }

    function connectTextObserver() {
      if (disposed || !segTilt || o.tilt === 'always' || segTilt.hidden || textObserving) return;
      if (!MutObs || !(scanRoot || host)) return;
      if (!textObserver) {
        textObserver = new MutObs(function (records) {
          if (disposed || !segTilt || segTilt.hidden) { disconnectTextObserver(); return; }
          for (let i = 0; i < records.length; i++) {
            const t = records[i].target;
            if (!t || !bar.contains(t)) { scheduleFitTilt(); return; }
          }
        });
      }
      try {
        textObserver.observe(scanRoot || host, { childList: true, characterData: true, subtree: true });
        textObserving = true;
      } catch (e) { /* 忽略 */ }
    }

    function syncTextObserver() {
      if (!segTilt || o.tilt === 'always' || disposed || segTilt.hidden) {
        disconnectTextObserver();
      } else {
        connectTextObserver();
      }
    }

    /** 檢查顯示 44×44 純圖示視差鍵是否會造成換行、超出畫布或撞到任何可見文字圖說；空間不足時自動隱藏並停掃 */
    function fitTiltSlot() {
      clearFitTimer();
      if (!segTilt || o.tilt === 'always' || disposed) {
        disconnectTextObserver();
        return;
      }
      if (!host || typeof host.getBoundingClientRect !== 'function') return;
      segTilt.hidden = true;
      const hostRect = host.getBoundingClientRect();
      if (!(hostRect.width > 0 && hostRect.height > 0)) return;
      fitScanCount++;
      const baseBar = bar.getBoundingClientRect();
      const baseHint = hint ? hint.getBoundingClientRect() : { width: 0, height: 0, right: 0 };

      const textRects = collectVisibleTextRects(scanRoot || host, hostRect, bar, doc || document, win || (typeof window !== 'undefined' ? window : null));
      hadVisibleText = textRects.length > 0;
      const baseCollisions = textRects.filter(function (r) {
        return rectsOverlap(baseBar, r) || (baseHint.width > 0 && rectsOverlap(baseHint, r));
      }).length;

      segTilt.hidden = false;
      const newBar = bar.getBoundingClientRect();
      const tiltRect = segTilt.getBoundingClientRect();
      const paddedTilt = padRect(tiltRect, 3);
      const newHint = hint ? hint.getBoundingClientRect() : { width: 0, height: 0, right: 0 };
      const maxRight = Math.max(newBar.right, tiltRect.right, newHint.width > 0 ? newHint.right : 0);
      const tiltDirectHit = textRects.some(function (r) { return rectsOverlap(paddedTilt, r); });
      const newCollisions = textRects.filter(function (r) {
        return rectsOverlap(newBar, r) || rectsOverlap(paddedTilt, r) || (newHint.width > 0 && rectsOverlap(newHint, r));
      }).length;

      const wrappedBar = newBar.height > baseBar.height + 2 || Math.abs(tiltRect.top - baseBar.top) > 6;
      const wrappedHint = baseHint.height > 0 && newHint.height > baseHint.height + 2;
      const overflowRight = maxRight > hostRect.right - 6;
      const hitText = tiltDirectHit || newCollisions > baseCollisions;

      if (wrappedBar || wrappedHint || overflowRight || hitText) {
        segTilt.hidden = true;
      }
      syncTextObserver();
    }

    function captureBasePose() {
      const cam = controls.object;
      baseOffset = cam.position.clone().sub(controls.target);
      baseSph = new THREE.Spherical().setFromVector3(baseOffset);
      hasTiltMoved = false;
    }

    function applyPoseFromBase(az, pol) {
      if (!baseSph) captureBasePose();
      const cam = controls.object;
      const curDist = cam.position.distanceTo(controls.target);
      const r = Math.abs(curDist - baseSph.radius) > 1e-7 ? curDist : baseSph.radius;
      const minP = Math.max(1e-6, typeof controls.minPolarAngle === 'number' ? controls.minPolarAngle : 0);
      const maxP = Math.min(Math.PI - 1e-6, typeof controls.maxPolarAngle === 'number' ? controls.maxPolarAngle : Math.PI);
      const sph = new THREE.Spherical(
        r,
        clampNum(baseSph.phi + pol, minP, maxP),
        clampAzimuth(baseSph.theta + az, controls.minAzimuthAngle, controls.maxAzimuthAngle)
      );
      const off = new THREE.Vector3().setFromSpherical(sph);
      internalChange = true;
      cam.position.copy(controls.target).add(off);
      cam.lookAt(controls.target);
      try { controls.dispatchEvent({ type: 'change' }); } catch (e) { /* 忽略 */ }
      internalChange = false;
      hasTiltMoved = true;
    }

    function unwindAppliedTilt() {
      if (baseOffset && hasTiltMoved) {
        const cam = controls.object;
        const curDist = cam.position.distanceTo(controls.target);
        const restored = Math.abs(curDist - baseOffset.length()) > 1e-7
          ? baseOffset.clone().setLength(curDist)
          : baseOffset.clone();
        internalChange = true;
        cam.position.copy(controls.target).add(restored);
        cam.lookAt(controls.target);
        try { controls.dispatchEvent({ type: 'change' }); } catch (e) { /* 忽略 */ }
        internalChange = false;
      }
      baseOffset = null; baseSph = null; hasTiltMoved = false;
      curAz = 0; curPol = 0; targetAz = 0; targetPol = 0;
      baseBeta = null; baseGamma = null;
    }

    function stopTiltLoop() {
      if (rafId) { cancelFrame(rafId); rafId = 0; }
      if (listening && win) {
        win.removeEventListener('deviceorientation', onDeviceOrientation);
        listening = false;
      }
    }

    function tickTilt() {
      rafId = 0;
      if (disposed || !tiltOn || userDragging || (doc && doc.hidden) || isBlockedEnv(win)) return;
      curAz += (targetAz - curAz) * TILT_SMOOTH;
      curPol += (targetPol - curPol) * TILT_SMOOTH;
      applyPoseFromBase(curAz, curPol);
      if (Math.abs(targetAz - curAz) > 1e-5 || Math.abs(targetPol - curPol) > 1e-5) {
        rafId = reqFrame(tickTilt);
      }
    }

    function scheduleTiltTick() {
      if (disposed || !tiltOn || userDragging || (doc && doc.hidden) || isBlockedEnv(win)) return;
      if (!rafId) rafId = reqFrame(tickTilt);
    }

    function onDeviceOrientation(ev) {
      if (disposed || !tiltOn || userDragging || (doc && doc.hidden) || isBlockedEnv(win)) return;
      if (ev == null || typeof ev.beta !== 'number' || typeof ev.gamma !== 'number') return;
      if (baseBeta === null || baseGamma === null) {
        baseBeta = ev.beta;
        baseGamma = ev.gamma;
      }
      const t = calcTiltTarget(ev.beta - baseBeta, ev.gamma - baseGamma, getScreenAngle(win), MAX_TILT_RAD);
      targetAz = t.az;
      targetPol = t.pol;
      if (Math.abs(targetAz - curAz) > 1e-5 || Math.abs(targetPol - curPol) > 1e-5) {
        scheduleTiltTick();
      }
    }

    function startTiltLoop() {
      if (disposed || !tiltOn || userDragging || !hasOrientationApi || isBlockedEnv(win) || (doc && doc.hidden)) return;
      baseBeta = null; baseGamma = null;
      curAz = 0; curPol = 0; targetAz = 0; targetPol = 0;
      captureBasePose();
      if (!listening && win) {
        win.addEventListener('deviceorientation', onDeviceOrientation, { passive: true });
        listening = true;
      }
    }

    function apply() {
      if (disposed) return;
      const pan = mode === 'pan';
      controls.mouseButtons.LEFT = pan ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
      controls.mouseButtons.RIGHT = pan ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN;
      controls.touches.ONE = pan ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
      controls.touches.TWO = THREE.TOUCH.DOLLY_PAN;
      if (segDrag) segDrag.setAttribute('aria-label', T('3D 拖曳方式', '3D drag mode'));
      if (segZoom) segZoom.setAttribute('aria-label', T('縮放', 'Zoom'));
      if (segTilt) segTilt.setAttribute('aria-label', T('傾斜微視差', 'Tilt parallax'));
      bar.querySelectorAll('[data-m]').forEach(function (b) {
        const isPan = b.dataset.m === 'pan';
        b.setAttribute('aria-pressed', String(b.dataset.m === mode));
        b.setAttribute('aria-label', isPan
          ? T('平移：拖曳上下左右移動畫面', 'Pan: drag to move the view')
          : T('旋轉：拖曳轉動視角', 'Rotate: drag to orbit'));
        const lbl = b.querySelector('.v3nav-lbl');
        if (lbl) lbl.textContent = isPan ? T('平移', 'Pan') : T('旋轉', 'Rotate');
      });
      const zIn = bar.querySelector('[data-z="in"]');
      const zOut = bar.querySelector('[data-z="out"]');
      if (zIn) zIn.setAttribute('aria-label', T('放大', 'Zoom in'));
      if (zOut) zOut.setAttribute('aria-label', T('縮小', 'Zoom out'));
      if (tiltBtn) {
        const blocked = !hasOrientationApi || isBlockedEnv(win);
        if (blocked && tiltOn) { tiltOn = false; stopTiltLoop(); unwindAppliedTilt(); }
        tiltBtn.disabled = blocked;
        tiltBtn.setAttribute('aria-pressed', String(tiltOn));
        const desc = blocked
          ? T('傾斜微視差（目前裝置或減動設定不適用）', 'Tilt parallax (unavailable on this device or reduced motion)')
          : tiltOn
            ? T('傾斜微視差：開（點按關閉）', 'Tilt parallax: on (tap to turn off)')
            : T('傾斜微視差：關（點按開啟，隨手機傾斜微調視角）', 'Tilt parallax: off (tap to subtly shift view on tilt)');
        tiltBtn.setAttribute('aria-label', desc);
        tiltBtn.title = desc;
      }
      hint.textContent = pan
        ? T('拖曳＝上下左右平移・雙指或滾輪＝朝該處放大', 'Drag to pan · pinch or scroll to zoom there')
        : T('拖曳＝旋轉・雙指或滾輪＝朝該處放大', 'Drag to rotate · pinch or scroll to zoom there');
      if (o.canvas) o.canvas.style.cursor = pan ? 'move' : '';
      fitTiltSlot();
    }

    function setTilt(next) {
      if (disposed) return Promise.resolve(false);
      if (!next || !hasOrientationApi || isBlockedEnv(win)) {
        tiltOn = false;
        stopTiltLoop();
        unwindAppliedTilt();
        apply();
        return Promise.resolve(false);
      }
      const DevOri = win && win.DeviceOrientationEvent;
      // iOS 13+ 必須在使用者點擊手勢內同步呼叫 requestPermission；回呼時若已 dispose 則立即放棄，不重掛監聽
      if (DevOri && typeof DevOri.requestPermission === 'function') {
        try {
          return DevOri.requestPermission().then(function (res) {
            if (disposed) return false;
            if (res === 'granted' && !isBlockedEnv(win)) {
              tiltOn = true;
              startTiltLoop();
              apply();
              return true;
            }
            tiltOn = false;
            apply();
            return false;
          }).catch(function () {
            if (disposed) return false;
            tiltOn = false;
            apply();
            return false;
          });
        } catch (e) {
          if (!disposed) { tiltOn = false; apply(); }
          return Promise.resolve(false);
        }
      }
      tiltOn = true;
      startTiltLoop();
      apply();
      return Promise.resolve(true);
    }

    bar.querySelectorAll('[data-m]').forEach(function (b) {
      b.addEventListener('click', function () {
        mode = b.dataset.m;
        try { localStorage.setItem(KEY, mode); } catch (e) { /* 記不住也沒關係 */ }
        apply();
      });
    });
    bar.querySelectorAll('[data-z]').forEach(function (b) {
      b.addEventListener('click', function () {
        const k = b.dataset.z === 'in' ? 0.8 : 1.25;
        const cam = controls.object;
        const off = cam.position.clone().sub(controls.target);
        const d = Math.min(controls.maxDistance, Math.max(controls.minDistance, off.length() * k));
        internalChange = true;
        cam.position.copy(controls.target).add(off.setLength(d));
        controls.update();
        internalChange = false;
        if (baseOffset && baseSph) {
          baseOffset.setLength(d);
          baseSph.radius = d;
        }
      });
    });
    if (tiltBtn) {
      tiltBtn.addEventListener('click', function () { setTilt(!tiltOn); });
    }

    // 拖曳期間完整停止視差監聽與 rAF，放開後以新視角重新建立基準並恢復
    function onCtrlStart() {
      userDragging = true;
      stopTiltLoop();
      baseOffset = null; baseSph = null; hasTiltMoved = false;
      curAz = 0; curPol = 0; targetAz = 0; targetPol = 0;
      baseBeta = null; baseGamma = null;
    }
    function onCtrlEnd() {
      userDragging = false;
      baseBeta = null; baseGamma = null;
      if (tiltOn && !disposed) startTiltLoop();
    }
    controls.addEventListener('start', onCtrlStart);
    controls.addEventListener('end', onCtrlEnd);

    function onVisChange() {
      if (disposed) return;
      if (doc && doc.hidden) { stopTiltLoop(); unwindAppliedTilt(); }
      else if (tiltOn) startTiltLoop();
    }
    if (doc && doc.addEventListener) doc.addEventListener('visibilitychange', onVisChange);

    let reducedMq = null;
    function onReducedChange() { if (disposed) return; if (isBlockedEnv(win) && tiltOn) setTilt(false); else apply(); }
    try {
      if (win && win.matchMedia) {
        reducedMq = win.matchMedia('(prefers-reduced-motion: reduce)');
        if (reducedMq.addEventListener) reducedMq.addEventListener('change', onReducedChange);
      }
    } catch (e) { /* 忽略 */ }

    // 選配（opt-in）直拿／橫拿相機距離與 FOV 自適應：未傳 responsiveCamera 時完全不介入鏡頭
    function fitResponsive() {
      if (!o.responsiveCamera || userDragging || disposed) return;
      const rect = host.getBoundingClientRect ? host.getBoundingClientRect() : null;
      const w = rect && rect.width || host.clientWidth || 0;
      const h = rect && rect.height || host.clientHeight || 0;
      if (!(w > 0 && h > 0)) return;
      const r = calcResponsiveCam(o.responsiveCamera, w / h);
      const cam = controls.object;
      if (cam && cam.isPerspectiveCamera && Math.abs(cam.fov - r.fov) > 0.05) {
        cam.fov = r.fov;
        cam.updateProjectionMatrix();
      }
      if (r.isPortrait && o.responsiveCamera.portraitTarget) controls.target.copy(o.responsiveCamera.portraitTarget);
      else if (!r.isPortrait && o.responsiveCamera.landscapeTarget) controls.target.copy(o.responsiveCamera.landscapeTarget);
      const off = cam.position.clone().sub(controls.target);
      if (off.lengthSq() > 1e-8) {
        const d = clampNum(r.distance, controls.minDistance || 0.1, controls.maxDistance || 1e6);
        cam.position.copy(controls.target).add(off.setLength(d));
        controls.update();
      }
      home.copy(controls.target);
    }
    function onHostResize() {
      if (disposed) return;
      if (o.responsiveCamera) fitResponsive();
      if (segTilt) fitTiltSlot();
    }
    if (o.responsiveCamera || segTilt) {
      if (o.responsiveCamera) fitResponsive();
      if (typeof ResizeObserver !== 'undefined') {
        layoutObserver = new ResizeObserver(onHostResize);
        layoutObserver.observe(host);
      } else if (win && win.addEventListener) {
        onWinResize = onHostResize;
        win.addEventListener('resize', onWinResize);
      }
    }

    // 畫面中心不可離開場景太遠
    let clamping = false;
    function clamp() {
      if (clamping || internalChange || disposed) return;
      const d = controls.target.clone().sub(home);
      const len = d.length();
      if (len <= radius) return;
      const back = d.multiplyScalar(1 - radius / len);
      clamping = true;
      controls.target.sub(back);
      controls.object.position.sub(back);
      controls.update();
      clamping = false;
    }
    controls.addEventListener('change', clamp);
    apply();

    function getFitStats() {
      return {
        scans: fitScanCount,
        observing: textObserving,
        hidden: !!(segTilt && segTilt.hidden),
        hasTiltBtn: !!segTilt
      };
    }
    bar._v3navStats = getFitStats;

    return {
      home: function () { home.copy(controls.target); },
      mode: function () { return mode; },
      setMode: function (m) { mode = m === 'pan' ? 'pan' : 'rotate'; apply(); },
      tilt: function () { return tiltOn; },
      setTilt: setTilt,
      fitResponsive: fitResponsive,
      relabel: apply,
      _fitStats: getFitStats,
      dispose: function () {
        disposed = true;
        tiltOn = false;
        stopTiltLoop();
        unwindAppliedTilt();
        disconnectTextObserver();
        controls.removeEventListener('change', clamp);
        controls.removeEventListener('start', onCtrlStart);
        controls.removeEventListener('end', onCtrlEnd);
        if (doc && doc.removeEventListener) doc.removeEventListener('visibilitychange', onVisChange);
        if (reducedMq && reducedMq.removeEventListener) reducedMq.removeEventListener('change', onReducedChange);
        if (layoutObserver) layoutObserver.disconnect();
        if (onWinResize && win && win.removeEventListener) win.removeEventListener('resize', onWinResize);
        bar.remove();
      }
    };
  }

  const api = {
    attach: attach,
    _calcTiltTarget: calcTiltTarget,
    _calcResponsiveCam: calcResponsiveCam,
    _clampAzimuth: clampAzimuth,
    _collectVisibleTextRects: collectVisibleTextRects
  };
  if (typeof window !== 'undefined') window.LabView3DNav = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
