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
 * - 「視差」鈕（預設關閉）：點按開啟後（iOS 會同步請求陀螺儀權限），隨手機傾斜在 ±4° 內阻尼平滑微調視角；
 *   錄影模式、prefers-reduced-motion、分頁隱藏或正在手動拖曳時自動停用，不干擾 OrbitControls、不漂移。
 * - 直拿／橫拿自動調鏡頭距離與 FOV：僅在呼叫端明確傳入 responsiveCamera 參數（opt-in）時生效，絕不改動既有頁面預設鏡頭。
 */
(function () {
  'use strict';
  const KEY = 'lab3dNavMode';
  const STYLE_ID = 'lab-view3d-nav-style';
  const DEG = Math.PI / 180;
  const MAX_TILT_RAD = 4 * DEG;      // 視差最大偏角 ±4°
  const FULL_TILT_DEG = 18;          // 手機傾斜 ±18° 即對應滿偏角 ±4°
  const TILT_SMOOTH = 0.12;          // 阻尼平滑係數

  function css() {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = [
      '.v3nav{position:absolute;left:8px;right:8px;bottom:8px;z-index:3;display:flex;flex-wrap:wrap;gap:6px;align-items:center;max-width:calc(100% - 16px);pointer-events:none}',
      '.v3nav>*{pointer-events:auto}',
      '.v3nav-seg{display:flex;border-radius:12px;overflow:hidden;border:1px solid var(--line,rgba(127,127,127,.35));background:color-mix(in srgb,var(--surface,#fff) 86%,transparent);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);box-shadow:0 2px 10px rgba(0,0,0,.18)}',
      '.v3nav button{min-width:44px;min-height:44px;padding:0 10px;border:0;background:transparent;color:var(--text,#222);font:600 calc(14px * var(--fs,1))/1 system-ui,sans-serif;display:flex;align-items:center;gap:6px;cursor:pointer;white-space:nowrap}',
      '.v3nav button+button{border-left:1px solid var(--line,rgba(127,127,127,.35))}',
      '.v3nav button[aria-pressed="true"]{background:var(--accent,#5b8def);color:#fff}',
      '.v3nav button[disabled]{opacity:.45;cursor:not-allowed}',
      '.v3nav svg{width:20px;height:20px;flex:none}',
      '.v3nav-hint{pointer-events:none!important;font:500 calc(12px * var(--fs,1))/1.3 system-ui,sans-serif;color:var(--text,#222);background:color-mix(in srgb,var(--surface,#fff) 80%,transparent);padding:4px 8px;border-radius:8px;max-width:46vw}',
      '@media (max-width:560px){.v3nav-hint{display:none}.v3nav button{padding:0 8px;gap:4px}}'
    ].join('');
    document.head.appendChild(s);
  }

  const ICON_ROT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/></svg>';
  const ICON_PAN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v20M2 12h20"/><path d="M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3"/></svg>';
  const ICON_TILT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="3" width="12" height="18" rx="2.5"/><path d="M10 17.5h4"/><path d="M3 9l2-2 2 2M21 15l-2 2-2-2"/></svg>';

  function clampNum(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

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
      // 橫拿：維持基準距離與視角（極扁螢幕微調距離避免上下切邊）
      const wideScale = a > 2.1 ? Math.min(1.18, a / 2.1) : 1;
      return { distance: baseDist * wideScale, fov: baseFov, isPortrait: false };
    }
    // 直拿：依寬高比補償距離，並微幅放寬垂直 FOV，兼顧看清關鍵反應區且左右不裁切
    const power = typeof cfg.portraitPower === 'number' ? cfg.portraitPower : 0.58;
    const zoom = typeof cfg.portraitZoom === 'number' ? cfg.portraitZoom : 1;
    const ratio = Math.pow(refAspect / Math.max(0.45, a), power) / Math.max(0.5, zoom);
    const maxScale = cfg.maxDistanceScale > 1 ? cfg.maxDistanceScale : 1.65;
    const distance = baseDist * clampNum(ratio, 0.78, maxScale);
    const fovBoost = clampNum((1 - a) * 10, 0, 6);
    const fov = clampNum(baseFov + fovBoost, cfg.minFov || 24, cfg.maxFov || 52);
    return { distance: distance, fov: fov, isPortrait: true };
  }

  function isBlockedEnv() {
    if (typeof window === 'undefined') return true;
    if (window.__LAB_RECORDING) return true;
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
      const q = window.location && window.location.search || '';
      if (/[?&](?:record|embed)=1(?:&|$)/.test(q)) return true;
    } catch (e) { /* 忽略 */ }
    return false;
  }

  function getScreenAngle() {
    try {
      if (screen && screen.orientation && typeof screen.orientation.angle === 'number') return screen.orientation.angle;
      if (typeof window.orientation === 'number') return window.orientation;
    } catch (e) { /* 忽略 */ }
    return 0;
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

    // 傾斜微視差狀態（預設關閉）
    const hasOrientationApi = typeof window !== 'undefined' && 'DeviceOrientationEvent' in window;
    let tiltOn = false;
    let baseBeta = null, baseGamma = null;
    let targetAz = 0, targetPol = 0;
    let curAz = 0, curPol = 0;
    let appliedAz = 0, appliedPol = 0;
    let rafId = 0;
    let listening = false;
    let userDragging = false;
    let internalChange = false;

    const bar = document.createElement('div');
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
      (o.tilt === false ? '' :
        '<div class="v3nav-seg" role="group" aria-label="' + T('傾斜微視差', 'Tilt parallax') + '">' +
          '<button type="button" data-tilt="toggle" aria-pressed="false">' + ICON_TILT + '<span class="v3nav-lbl">' + T('視差', 'Tilt') + '</span></button>' +
        '</div>') +
      '<span class="v3nav-hint"></span>';
    host.appendChild(bar);
    const hint = bar.querySelector('.v3nav-hint');
    const tiltBtn = bar.querySelector('[data-tilt="toggle"]');
    const segDrag = bar.querySelectorAll('.v3nav-seg')[0];
    const segZoom = bar.querySelectorAll('.v3nav-seg')[1];
    const segTilt = bar.querySelectorAll('.v3nav-seg')[2];

    function applyTiltDelta(dAz, dPol) {
      if (Math.abs(dAz) < 1e-6 && Math.abs(dPol) < 1e-6) return;
      const cam = controls.object;
      const off = cam.position.clone().sub(controls.target);
      const sph = new THREE.Spherical().setFromVector3(off);
      sph.theta += dAz;
      const minP = Math.max(0.04, (controls.minPolarAngle || 0) + 0.02);
      const maxP = Math.min(Math.PI - 0.04, (controls.maxPolarAngle || Math.PI) - 0.02);
      sph.phi = clampNum(sph.phi + dPol, minP, maxP);
      off.setFromSpherical(sph);
      internalChange = true;
      cam.position.copy(controls.target).add(off);
      cam.lookAt(controls.target);
      try { controls.dispatchEvent({ type: 'change' }); } catch (e) { /* 忽略 */ }
      internalChange = false;
    }

    function unwindAppliedTilt() {
      if (appliedAz !== 0 || appliedPol !== 0) {
        applyTiltDelta(-appliedAz, -appliedPol);
        appliedAz = 0; appliedPol = 0;
      }
      curAz = 0; curPol = 0; targetAz = 0; targetPol = 0;
      baseBeta = null; baseGamma = null;
    }

    function onDeviceOrientation(ev) {
      if (!tiltOn || isBlockedEnv() || document.hidden) return;
      if (ev == null || typeof ev.beta !== 'number' || typeof ev.gamma !== 'number') return;
      if (baseBeta === null || baseGamma === null) {
        baseBeta = ev.beta;
        baseGamma = ev.gamma;
      }
      const t = calcTiltTarget(ev.beta - baseBeta, ev.gamma - baseGamma, getScreenAngle(), MAX_TILT_RAD);
      targetAz = t.az;
      targetPol = t.pol;
    }

    function stopTiltLoop() {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      if (listening) {
        window.removeEventListener('deviceorientation', onDeviceOrientation);
        listening = false;
      }
    }

    function tickTilt() {
      rafId = 0;
      if (!tiltOn || document.hidden || isBlockedEnv()) return;
      if (!userDragging) {
        curAz += (targetAz - curAz) * TILT_SMOOTH;
        curPol += (targetPol - curPol) * TILT_SMOOTH;
        const dAz = curAz - appliedAz;
        const dPol = curPol - appliedPol;
        if (Math.abs(dAz) > 1e-5 || Math.abs(dPol) > 1e-5) {
          applyTiltDelta(dAz, dPol);
          appliedAz = curAz;
          appliedPol = curPol;
        }
      }
      rafId = requestAnimationFrame(tickTilt);
    }

    function startTiltLoop() {
      if (!tiltOn || !hasOrientationApi || isBlockedEnv() || document.hidden) return;
      baseBeta = null; baseGamma = null;
      if (!listening) {
        window.addEventListener('deviceorientation', onDeviceOrientation, { passive: true });
        listening = true;
      }
      if (!rafId) rafId = requestAnimationFrame(tickTilt);
    }

    function apply() {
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
        const blocked = !hasOrientationApi || isBlockedEnv();
        if (blocked && tiltOn) { tiltOn = false; stopTiltLoop(); unwindAppliedTilt(); }
        tiltBtn.disabled = blocked;
        tiltBtn.setAttribute('aria-pressed', String(tiltOn));
        const lbl = tiltBtn.querySelector('.v3nav-lbl');
        if (lbl) lbl.textContent = T('視差', 'Tilt');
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
    }

    function setTilt(next) {
      if (!next || !hasOrientationApi || isBlockedEnv()) {
        tiltOn = false;
        stopTiltLoop();
        unwindAppliedTilt();
        apply();
        return Promise.resolve(false);
      }
      // iOS 13+ 必須在使用者點擊手勢內同步呼叫 requestPermission
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        try {
          return DeviceOrientationEvent.requestPermission().then(function (res) {
            if (res === 'granted') {
              tiltOn = true;
              startTiltLoop();
              apply();
              return true;
            }
            tiltOn = false;
            apply();
            return false;
          }).catch(function () {
            tiltOn = false;
            apply();
            return false;
          });
        } catch (e) {
          tiltOn = false;
          apply();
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
        cam.position.copy(controls.target).add(off.setLength(d));
        controls.update();
      });
    });
    if (tiltBtn) {
      tiltBtn.addEventListener('click', function () { setTilt(!tiltOn); });
    }

    function onCtrlStart() { userDragging = true; }
    function onCtrlEnd() { userDragging = false; baseBeta = null; baseGamma = null; }
    controls.addEventListener('start', onCtrlStart);
    controls.addEventListener('end', onCtrlEnd);

    function onVisChange() {
      if (document.hidden) { stopTiltLoop(); unwindAppliedTilt(); }
      else if (tiltOn) startTiltLoop();
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisChange);

    let reducedMq = null;
    function onReducedChange() { if (isBlockedEnv() && tiltOn) setTilt(false); else apply(); }
    try {
      if (window.matchMedia) {
        reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
        if (reducedMq.addEventListener) reducedMq.addEventListener('change', onReducedChange);
      }
    } catch (e) { /* 忽略 */ }

    // 選配（opt-in）直拿／橫拿相機距離與 FOV 自適應：未傳 responsiveCamera 時完全不介入
    let respObserver = null, onWinResize = null;
    function fitResponsive() {
      if (!o.responsiveCamera || userDragging) return;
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
    if (o.responsiveCamera) {
      fitResponsive();
      if (typeof ResizeObserver !== 'undefined') {
        respObserver = new ResizeObserver(fitResponsive);
        respObserver.observe(host);
      } else if (typeof window !== 'undefined') {
        onWinResize = fitResponsive;
        window.addEventListener('resize', onWinResize);
      }
    }

    // 畫面中心不可離開場景太遠
    let clamping = false;
    function clamp() {
      if (clamping || internalChange) return;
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

    return {
      home: function () { home.copy(controls.target); },
      mode: function () { return mode; },
      setMode: function (m) { mode = m === 'pan' ? 'pan' : 'rotate'; apply(); },
      tilt: function () { return tiltOn; },
      setTilt: setTilt,
      fitResponsive: fitResponsive,
      relabel: apply,
      dispose: function () {
        stopTiltLoop();
        unwindAppliedTilt();
        controls.removeEventListener('change', clamp);
        controls.removeEventListener('start', onCtrlStart);
        controls.removeEventListener('end', onCtrlEnd);
        if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisChange);
        if (reducedMq && reducedMq.removeEventListener) reducedMq.removeEventListener('change', onReducedChange);
        if (respObserver) respObserver.disconnect();
        if (onWinResize) window.removeEventListener('resize', onWinResize);
        bar.remove();
      }
    };
  }

  const api = { attach: attach, _calcTiltTarget: calcTiltTarget, _calcResponsiveCam: calcResponsiveCam };
  if (typeof window !== 'undefined') window.LabView3DNav = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
