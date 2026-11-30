// 3D GLB 載入退路、逾時中止、版本號快取防護、直橫鏡頭計算、傾斜微視差生命週期／極限復位與爆炸拆解單元測試
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const LabGLB = require('../js/lab-glb.js');
const LabView3DNav = require('../js/view3d-nav.js');

// 輕量最小三維數學與 DOM 樁，供無瀏覽器環境精準測試退 2、退 3、退 4
function makeThreeMock() {
  class Vector3 {
    constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
    clone() { return new Vector3(this.x, this.y, this.z); }
    copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
    add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
    sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
    length() { return Math.hypot(this.x, this.y, this.z); }
    lengthSq() { return this.x * this.x + this.y * this.y + this.z * this.z; }
    distanceTo(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); }
    multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; }
    setLength(l) { const cur = this.length(); if (cur > 0) this.multiplyScalar(l / cur); return this; }
    setFromSpherical(s) {
      const sinPhiRadius = Math.sin(s.phi) * s.radius;
      this.x = sinPhiRadius * Math.sin(s.theta);
      this.y = Math.cos(s.phi) * s.radius;
      this.z = sinPhiRadius * Math.cos(s.theta);
      return this;
    }
  }
  class Spherical {
    constructor(radius = 1, phi = 0, theta = 0) { this.radius = radius; this.phi = phi; this.theta = theta; }
    setFromVector3(v) {
      this.radius = v.length();
      if (this.radius === 0) { this.theta = 0; this.phi = 0; }
      else {
        this.theta = Math.atan2(v.x, v.z);
        this.phi = Math.acos(Math.max(-1, Math.min(1, v.y / this.radius)));
      }
      return this;
    }
  }
  return { Vector3, Spherical, MOUSE: { ROTATE: 0, PAN: 2 }, TOUCH: { ROTATE: 0, PAN: 1, DOLLY_PAN: 2 } };
}

function makeNavHarness(opts = {}) {
  const THREE = makeThreeMock();
  const listeners = new Map();
  let rafSeq = 0;
  let rafScheduledCount = 0;
  const activeRafs = new Map();

  const win = {
    DeviceOrientationEvent: opts.DeviceOrientationEvent || function () {},
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      if (listeners.has(type)) listeners.get(type).delete(fn);
    },
    dispatchOrientation(beta, gamma) {
      const set = listeners.get('deviceorientation');
      if (set) for (const fn of [...set]) fn({ beta, gamma });
    },
    requestAnimationFrame(cb) {
      const id = ++rafSeq;
      rafScheduledCount++;
      activeRafs.set(id, cb);
      return id;
    },
    cancelAnimationFrame(id) {
      activeRafs.delete(id);
    },
    stepRafs(n = 1) {
      for (let i = 0; i < n; i++) {
        const entries = [...activeRafs.entries()];
        if (!entries.length) break;
        activeRafs.clear();
        for (const [, fn] of entries) fn();
      }
    },
    matchMedia: () => ({ matches: !!opts.coarse, addEventListener() {}, removeEventListener() {} }),
    location: { search: '' }
  };

  function makeElem(tag) {
    return {
      tagName: tag,
      className: '',
      id: '',
      textContent: '',
      style: {},
      dataset: {},
      disabled: false,
      hidden: false,
      title: '',
      _attrs: {},
      _children: [],
      _events: {},
      set innerHTML(_v) {
        // 模擬建立對應按鈕集合
        const segDrag = makeElem('div'); segDrag.className = 'v3nav-seg';
        const bRot = makeElem('button'); bRot.dataset.m = 'rotate'; const lRot = makeElem('span'); lRot.className = 'v3nav-lbl'; bRot._children.push(lRot);
        const bPan = makeElem('button'); bPan.dataset.m = 'pan'; const lPan = makeElem('span'); lPan.className = 'v3nav-lbl'; bPan._children.push(lPan);
        segDrag._children.push(bRot, bPan);

        const segZoom = makeElem('div'); segZoom.className = 'v3nav-seg';
        const zIn = makeElem('button'); zIn.dataset.z = 'in';
        const zOut = makeElem('button'); zOut.dataset.z = 'out';
        segZoom._children.push(zIn, zOut);

        this._children = [segDrag, segZoom];
        if (_v.includes('data-tilt="toggle"')) {
          const segTilt = makeElem('div'); segTilt.className = 'v3nav-seg'; segTilt.dataset.seg = 'tilt';
          const bTilt = makeElem('button'); bTilt.dataset.tilt = 'toggle'; bTilt.className = 'v3nav-tilt';
          segTilt._children.push(bTilt);
          this._children.push(segTilt);
        }
        const hint = makeElem('span'); hint.className = 'v3nav-hint';
        this._children.push(hint);
      },
      appendChild(c) { this._children.push(c); return c; },
      remove() { this._removed = true; },
      contains() { return false; },
      setAttribute(k, v) { this._attrs[k] = String(v); },
      getAttribute(k) { return this._attrs[k] || null; },
      addEventListener(t, fn) { (this._events[t] = this._events[t] || []).push(fn); },
      getBoundingClientRect() { return { left: 8, top: 8, right: 200, bottom: 52, width: 192, height: 44 }; },
      querySelectorAll(sel) {
        const all = [];
        const walk = el => { for (const c of el._children) { all.push(c); walk(c); } };
        walk(this);
        if (sel === '.v3nav-seg') return all.filter(x => x.className === 'v3nav-seg');
        if (sel === '[data-m]') return all.filter(x => x.dataset.m);
        if (sel === '[data-z]') return all.filter(x => x.dataset.z);
        return [];
      },
      querySelector(sel) {
        const all = [];
        const walk = el => { for (const c of el._children) { all.push(c); walk(c); } };
        walk(this);
        if (sel === '.v3nav-hint') return all.find(x => x.className === 'v3nav-hint') || null;
        if (sel === '[data-tilt="toggle"]') return all.find(x => x.dataset.tilt === 'toggle') || null;
        if (sel === '[data-seg="tilt"]') return all.find(x => x.dataset.seg === 'tilt') || null;
        if (sel === '.v3nav-lbl') return all.find(x => x.className === 'v3nav-lbl') || null;
        if (sel === '[data-z="in"]') return all.find(x => x.dataset.z === 'in') || null;
        if (sel === '[data-z="out"]') return all.find(x => x.dataset.z === 'out') || null;
        return null;
      }
    };
  }

  const doc = {
    hidden: false,
    head: makeElem('head'),
    getElementById: () => ({}),
    createElement: makeElem,
    addEventListener(type, fn) { win.addEventListener('doc:' + type, fn); },
    removeEventListener(type, fn) { win.removeEventListener('doc:' + type, fn); }
  };

  const host = makeElem('div');
  host.getBoundingClientRect = () => ({ left: 0, top: 0, right: 390, bottom: 420, width: 390, height: 420 });

  const cam = {
    position: opts.camPos ? new THREE.Vector3(...opts.camPos) : new THREE.Vector3(0, 10, 30),
    lookAt() {},
    isPerspectiveCamera: true,
    fov: 35,
    updateProjectionMatrix() {}
  };
  const ctrlEvents = new Map();
  const controls = {
    object: cam,
    target: opts.target ? new THREE.Vector3(...opts.target) : new THREE.Vector3(0, 0, 0),
    minDistance: 2,
    maxDistance: 200,
    minPolarAngle: opts.minPolarAngle !== undefined ? opts.minPolarAngle : 0,
    maxPolarAngle: opts.maxPolarAngle !== undefined ? opts.maxPolarAngle : Math.PI,
    minAzimuthAngle: opts.minAzimuthAngle !== undefined ? opts.minAzimuthAngle : -Infinity,
    maxAzimuthAngle: opts.maxAzimuthAngle !== undefined ? opts.maxAzimuthAngle : Infinity,
    mouseButtons: {},
    touches: {},
    update() {},
    addEventListener(t, fn) { if (!ctrlEvents.has(t)) ctrlEvents.set(t, new Set()); ctrlEvents.get(t).add(fn); },
    removeEventListener(t, fn) { if (ctrlEvents.has(t)) ctrlEvents.get(t).delete(fn); },
    dispatchEvent(ev) { const s = ctrlEvents.get(ev.type); if (s) for (const fn of [...s]) fn(ev); }
  };

  const nav = LabView3DNav.attach({
    THREE,
    controls,
    host,
    radius: 45,
    tilt: opts.tilt !== undefined ? opts.tilt : 'always',
    window: win,
    document: doc
  });

  return {
    THREE, win, doc, cam, controls, nav,
    oriListenerCount: () => (listeners.get('deviceorientation') ? listeners.get('deviceorientation').size : 0),
    activeRafCount: () => activeRafs.size,
    getRafScheduledCount: () => rafScheduledCount,
    resetRafScheduledCount: () => { rafScheduledCount = 0; }
  };
}

async function main() {
  let checks = 0;
  const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };
  const eq = (a, b, msg) => { assert.strictEqual(a, b, msg); checks++; };

  // 1. vendor/three 檔案完整性與嚴守「不改動 three.module.min.js / OrbitControls.js」
  for (const f of ['GLTFLoader.js', 'BufferGeometryUtils.js', 'meshopt_decoder.module.js']) {
    const p = path.join(ROOT, 'vendor/three', f);
    ok(fs.existsSync(p), '缺少 vendor/three/' + f);
    const txt = fs.readFileSync(p, 'utf8');
    ok(!/from\s+['"]three['"]/.test(txt), f + ' 不可殘留裸模組匯入 three');
    ok(!/from\s+['"]\.\.\//.test(txt), f + ' 不可殘留跨上層目錄相對匯入');
  }
  const vendorDiff = execFileSync('git', ['diff', '--name-only', '--', 'vendor/three/three.module.min.js', 'vendor/three/OrbitControls.js'], { cwd: ROOT, encoding: 'utf8' }).trim();
  eq(vendorDiff, '', 'three.module.min.js 與 OrbitControls.js 不可改動');
  const wasmFiles = fs.readdirSync(path.join(ROOT, 'vendor/three')).filter(f => f.endsWith('.wasm'));
  eq(wasmFiles.length, 0, 'meshopt 應內嵌 WASM，不另放 .wasm 檔');

  // 2. 版本號防快取網址
  eq(LabGLB.versionedUrl('assets/models/common/pulley.glb', '202611292100'), 'assets/models/common/pulley.glb?v=202611292100', '附加版本號');
  eq(LabGLB.versionedUrl('assets/models/common/pulley.glb?foo=1', '202611292100'), 'assets/models/common/pulley.glb?foo=1&v=202611292100', '保留既有參數');
  eq(LabGLB.versionedUrl('assets/models/common/pulley.glb?v=old', '202611292100'), 'assets/models/common/pulley.glb?v=old', '已有版本號不重複加');
  eq(LabGLB.versionedUrl('blob:http://127.0.0.1/abc', '202611292100'), 'blob:http://127.0.0.1/abc', 'blob 網址不加版本號');

  // 3. 退路環境判斷（?glb=0、省流 saveData、無 WebAssembly、停用旗標）
  eq(LabGLB.shouldSkipGLB({ window: { location: { search: '?mode=lab&glb=0' } }, WebAssembly: {} }), 'query-glb-0', '?glb=0 觸發退路');
  eq(LabGLB.shouldSkipGLB({ window: { __LAB_DISABLE_GLB: true }, WebAssembly: {} }), 'disabled-flag', '全域旗標觸發退路');
  eq(LabGLB.shouldSkipGLB({ navigator: { connection: { saveData: true } }, WebAssembly: {} }), 'save-data', '省流模式觸發退路');
  eq(LabGLB.shouldSkipGLB({ WebAssembly: undefined }), 'no-wasm', '無 WebAssembly 觸發退路');
  eq(LabGLB.shouldSkipGLB({ window: { location: { search: '' } }, navigator: {}, WebAssembly: {} }), '', '正常環境允許載入');

  // 4. LabGLB.load 無縫退路與【退 5：逾時觸發 AbortController 真實取消下載】
  const fbRes1 = await LabGLB.load({
    url: 'assets/models/common/wood-block.glb',
    ver: '1',
    navigator: { connection: { saveData: true } },
    WebAssembly: {},
    fallback: reason => ({ type: 'ProceduralBox', reason })
  });
  eq(fbRes1.isFallback, true, '省流模式退回程式幾何體');
  eq(fbRes1.scene.type, 'ProceduralBox', '省流退路節點正確');

  const fbRes2 = await LabGLB.load({
    url: 'assets/models/common/missing.glb',
    ver: '1',
    WebAssembly: {},
    loader: { load: (_u, _ok, _prog, onErr) => onErr(new Error('HTTP 404')) },
    fallback: reason => ({ type: 'ProceduralFallback', reason })
  });
  eq(fbRes2.isFallback, true, '404 失敗時無縫退回程式幾何體');

  // 測試 glb_timeout_aborts_fetch（退 5）：確認逾時退回幾何體時，底層 fetch signal 已真實觸發 abort()
  let capturedSignal = null;
  let streamAborted = false;
  const fbAbort = await LabGLB.load({
    url: 'assets/models/common/slow.glb',
    ver: '1',
    noCache: true,
    timeoutMs: 35,
    WebAssembly: {},
    loader: { parse: () => { throw new Error('不應在已中止後呼叫 parse'); } },
    fetch: (_u, init) => new Promise((_res, rej) => {
      capturedSignal = init && init.signal;
      if (capturedSignal) {
        capturedSignal.addEventListener('abort', () => {
          streamAborted = true;
          rej(new Error('AbortError'));
        });
      }
    }),
    fallback: reason => ({ type: 'AbortedTimeoutFallback', reason })
  });
  eq(fbAbort.isFallback, true, '逾時退回程式幾何體');
  eq(fbAbort.reason, 'glb-timeout', '逾時原因記錄正確');
  ok(capturedSignal && capturedSignal.aborted === true && streamAborted === true, '逾時瞬間已呼叫 AbortController.abort() 中止下載');

  // 成功載入與快取克隆
  let loadCalls = 0;
  const mockLoader = {
    load: (_u, onOk) => {
      loadCalls++;
      const proto = {
        name: 'MockWood',
        clone: function () { return { name: this.name, cloned: true, traverse: fn => fn({ isMesh: true, material: { map: {} } }) }; },
        traverse: fn => fn({ isMesh: true, material: { map: {} } })
      };
      onOk({ scene: proto, animations: ['clip1'] });
    }
  };
  LabGLB.clearCache();
  const ok1 = await LabGLB.load({ url: 'assets/models/common/wood-block.glb', ver: '99', WebAssembly: {}, loader: mockLoader, castShadow: true });
  const ok2 = await LabGLB.load({ url: 'assets/models/common/wood-block.glb', ver: '99', WebAssembly: {}, loader: mockLoader, castShadow: true });
  eq(ok1.isFallback, false, '正常載入成功');
  eq(ok1.scene.cloned, true, '回傳安全克隆實例');
  eq(ok2.isFallback, false, '第二次快取載入成功');
  eq(loadCalls, 1, '同一網址只請求一次，重用記憶體快取');

  // 5. 傾斜微視差角度夾限（嚴守 ±4° 以內，含橫直向旋轉轉換）
  const MAX_RAD = 4 * Math.PI / 180 + 1e-9;
  const tZero = LabView3DNav._calcTiltTarget(0, 0, 0);
  eq(tZero.az, 0, '零傾角方位偏移為 0');
  eq(tZero.pol, 0, '零傾角仰角偏移為 0');
  for (const ang of [0, 90, 180, 270, -90]) {
    const tExtreme = LabView3DNav._calcTiltTarget(75, -80, ang);
    ok(Math.abs(tExtreme.az) <= MAX_RAD && Math.abs(tExtreme.pol) <= MAX_RAD, '極端傾角仍夾在 ±4° 內（旋轉 ' + ang + '）');
  }

  // 6. 【退 2】測試 tilt_clamp_restore_polar_and_azimuth_limits：極角下限與方位角極限關閉視差後精確回原位
  const RAD2DEG = 180 / Math.PI;
  {
    // (a) 極角下限測試（重現 18.3346° 邊界往內側傾斜再關閉）
    const minPol = 18.33464944418635 * Math.PI / 180;
    const r0 = 40;
    const hPol = makeNavHarness({
      minPolarAngle: minPol,
      maxPolarAngle: Math.PI * 0.85,
      camPos: [0, r0 * Math.cos(minPol), r0 * Math.sin(minPol)],
      target: [0, 0, 0]
    });
    const sphBefore = new hPol.THREE.Spherical().setFromVector3(hPol.cam.position.clone().sub(hPol.controls.target));
    await hPol.nav.setTilt(true);
    hPol.win.dispatchOrientation(0, 0);
    hPol.win.dispatchOrientation(80, 0); // 往極角下限內側推滿 -4°（被 minPolarAngle 夾住）
    hPol.win.stepRafs(40);
    const sphDuring = new hPol.THREE.Spherical().setFromVector3(hPol.cam.position.clone().sub(hPol.controls.target));
    await hPol.nav.setTilt(false);
    const sphAfter = new hPol.THREE.Spherical().setFromVector3(hPol.cam.position.clone().sub(hPol.controls.target));
    const polarErrDeg = Math.abs(sphAfter.phi - sphBefore.phi) * RAD2DEG;
    ok(Math.abs(sphDuring.phi - minPol) < 1e-12, '極角下限傾斜時確實被夾在 minPolarAngle');
    eq(polarErrDeg, 0, '極角下限關閉視差後殘差為 0°（實際 ' + polarErrDeg + '°）');
    hPol.nav.dispose();
  }
  {
    // (b) 方位角極限測試（停在 minAzimuthAngle 下限再往負方向傾斜再關閉）
    const minAz = -0.45, maxAz = 0.45, phi0 = 1.05, r0 = 35;
    const hAz = makeNavHarness({
      minAzimuthAngle: minAz,
      maxAzimuthAngle: maxAz,
      camPos: [r0 * Math.sin(phi0) * Math.sin(minAz), r0 * Math.cos(phi0), r0 * Math.sin(phi0) * Math.cos(minAz)],
      target: [0, 0, 0]
    });
    const sphBefore = new hAz.THREE.Spherical().setFromVector3(hAz.cam.position.clone().sub(hAz.controls.target));
    await hAz.nav.setTilt(true);
    hAz.win.dispatchOrientation(0, 0);
    hAz.win.dispatchOrientation(0, -80); // 往 minAzimuthAngle 外側推滿 -4°
    hAz.win.stepRafs(40);
    const sphDuring = new hAz.THREE.Spherical().setFromVector3(hAz.cam.position.clone().sub(hAz.controls.target));
    await hAz.nav.setTilt(false);
    const sphAfter = new hAz.THREE.Spherical().setFromVector3(hAz.cam.position.clone().sub(hAz.controls.target));
    const azErrDeg = Math.abs(sphAfter.theta - sphBefore.theta) * RAD2DEG;
    ok(Math.abs(sphDuring.theta - minAz) < 1e-12, '方位角下限傾斜時確實被夾在 minAzimuthAngle');
    eq(azErrDeg, 0, '方位角極限關閉視差後殘差為 0°（實際 ' + azErrDeg + '°）');
    hAz.nav.dispose();
  }

  // 7. 【退 3】測試 tilt_permission_after_dispose_noop：dispose() 後才核准 iOS 權限不可重掛監聽或啟動 rAF
  {
    let resolvePerm = null;
    function MockIOSOri() {}
    MockIOSOri.requestPermission = () => new Promise(r => { resolvePerm = r; });
    const hPerm = makeNavHarness({ DeviceOrientationEvent: MockIOSOri });
    const p = hPerm.nav.setTilt(true);
    hPerm.nav.dispose();
    resolvePerm('granted');
    const granted = await p;
    eq(granted, false, 'dispose 後核准權限回傳 false');
    eq(hPerm.nav.tilt(), false, 'dispose 後 tilt 狀態維持 false');
    eq(hPerm.oriListenerCount(), 0, 'dispose 後核准權限不可掛回 deviceorientation 監聽');
    eq(hPerm.activeRafCount(), 0, 'dispose 後核准權限不可啟動 rAF');
  }

  // 8. 【退 4】測試 tilt_drag_stops_loop_and_listener：拖曳期間完整停止監聽與 rAF，放開後正常恢復
  {
    const hDrag = makeNavHarness();
    await hDrag.nav.setTilt(true);
    eq(hDrag.oriListenerCount(), 1, '開啟視差後掛載 1 個監聽');
    hDrag.win.dispatchOrientation(0, 0);
    hDrag.win.dispatchOrientation(15, -15);
    eq(hDrag.activeRafCount(), 1, '收到傾斜變化時排入 1 個 rAF');

    // 開始拖曳：當場取消 rAF 並移除監聽
    hDrag.controls.dispatchEvent({ type: 'start' });
    hDrag.resetRafScheduledCount();
    eq(hDrag.oriListenerCount(), 0, '拖曳開始後移除 deviceorientation 監聽');
    eq(hDrag.activeRafCount(), 0, '拖曳開始後取消進行中的 rAF');
    hDrag.win.dispatchOrientation(30, 30);
    hDrag.win.stepRafs(10);
    eq(hDrag.getRafScheduledCount(), 0, '拖曳期間新增 rAF 排程數為 0');

    // 放開拖曳：自動恢復監聽
    hDrag.controls.dispatchEvent({ type: 'end' });
    eq(hDrag.oriListenerCount(), 1, '放開拖曳後恢復 deviceorientation 監聽');
    hDrag.nav.dispose();
    eq(hDrag.oriListenerCount(), 0, 'dispose 後監聽歸零');
  }

  // 9. 【N1】無白名單任意標籤文字節點碰撞檢查（如無 hud/caption class 的裸文字或任意 div）
  {
    const hostRect = { left: 0, top: 0, right: 480, bottom: 320, width: 480, height: 320 };
    const barEl = { contains: n => n === barNode };
    const barNode = { tagName: 'BUTTON' };
    const customLabelEl = {
      tagName: 'DIV',
      className: 'arbitrary-box',
      getBoundingClientRect: () => ({ left: 295, top: 270, right: 470, bottom: 312, width: 175, height: 42 })
    };
    const textNodes = [
      { nodeValue: 'Rotate', parentElement: barNode },
      { nodeValue: '25.0 °C · fixed ionic strength', parentElement: customLabelEl }
    ];
    let idx = -1;
    const mockDoc = {
      createTreeWalker: () => ({ nextNode: () => (++idx < textNodes.length ? textNodes[idx] : null) }),
      createRange: () => ({
        selectNodeContents() {},
        getClientRects: () => [{ left: 300, top: 274, right: 465, bottom: 290, width: 165, height: 16 }]
      })
    };
    const rects = LabView3DNav._collectVisibleTextRects({}, hostRect, barEl, mockDoc, { getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1' }) });
    ok(rects.length >= 1 && rects.some(r => r.left <= 300 && r.right >= 465), '無白名單任意 class 文字節點與底框均可被完整偵測');
  }

  // 9b. 【小 2】測試 MutationObserver 300 ms 節流、視差鍵收起後 disconnect 停掃、resize 恢復與 dispose 清理
  {
    let nowMs = 0;
    let timerSeq = 0;
    const timers = new Map();
    const mutObservers = [];
    let hostWidth = 520;
    let hudRightLeft = 360; // 初始在右側遠處，不撞視差鍵 (視差鍵約在 200..246)

    class MockMutObs {
      constructor(cb) {
        this.cb = cb;
        this.connected = false;
        mutObservers.push(this);
      }
      observe() { this.connected = true; }
      disconnect() { this.connected = false; }
      trigger(target) {
        if (this.connected) this.cb([{ target }]);
      }
    }

    const THREE = makeThreeMock();
    const resizeHandlers = [];
    const mockWin = {
      DeviceOrientationEvent: function () {},
      MutationObserver: MockMutObs,
      matchMedia: q => ({ matches: q === '(pointer: coarse)', addEventListener() {}, removeEventListener() {} }),
      location: { search: '' },
      getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1' }),
      addEventListener(t, fn) { if (t === 'resize') resizeHandlers.push(fn); },
      removeEventListener() {},
      requestAnimationFrame: () => 1,
      cancelAnimationFrame() {},
      setTimeout(fn, delay) {
        const id = ++timerSeq;
        timers.set(id, { due: nowMs + Math.max(0, delay || 0), fn });
        return id;
      },
      clearTimeout(id) { timers.delete(id); }
    };
    function advanceTime(ms) {
      const end = nowMs + ms;
      while (true) {
        let nextId = 0, nextDue = Infinity;
        for (const [id, t] of timers.entries()) {
          if (t.due <= end && t.due < nextDue) { nextDue = t.due; nextId = id; }
        }
        if (!nextId) break;
        nowMs = nextDue;
        const job = timers.get(nextId);
        timers.delete(nextId);
        job.fn();
      }
      nowMs = end;
    }

    const hudBox = {
      tagName: 'DIV',
      getBoundingClientRect: () => ({ left: hudRightLeft, top: 274, right: hostWidth - 8, bottom: 312, width: Math.max(10, hostWidth - 8 - hudRightLeft), height: 38 })
    };
    const hudTextNode = { nodeValue: 't = 0.00 s', parentElement: hudBox };
    const mockDoc = {
      hidden: false,
      head: {},
      getElementById: () => ({}),
      addEventListener() {},
      removeEventListener() {},
      createTreeWalker: () => {
        let done = false;
        return { nextNode: () => (done ? null : (done = true, hudTextNode)) };
      },
      createRange: () => ({
        selectNodeContents() {},
        getClientRects: () => [hudBox.getBoundingClientRect()]
      }),
      createElement: tag => {
        const el = {
          tagName: tag, className: '', style: {}, dataset: {}, hidden: false, _attrs: {}, _children: [], _events: {},
          set innerHTML(v) {
            const mk = (t, cls) => ({
              tagName: t, className: cls || '', style: {}, dataset: {}, hidden: false, _attrs: {}, _children: [], _events: {},
              setAttribute(k, val) { this._attrs[k] = String(val); },
              addEventListener() {},
              querySelector(sel) {
                if (sel === '.v3nav-lbl') return this._children.find(x => x.className === 'v3nav-lbl') || null;
                return null;
              },
              getBoundingClientRect() {
                if (this.dataset.seg === 'tilt') {
                  return this.hidden ? { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }
                    : { left: 206, top: 274, right: 250, bottom: 318, width: 44, height: 44 };
                }
                return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
              }
            });
            const s0 = mk('div', 'v3nav-seg');
            const bR = mk('button'); bR.dataset.m = 'rotate'; const lR = mk('span', 'v3nav-lbl'); bR._children.push(lR);
            const bP = mk('button'); bP.dataset.m = 'pan'; const lP = mk('span', 'v3nav-lbl'); bP._children.push(lP);
            s0._children.push(bR, bP);
            const s1 = mk('div', 'v3nav-seg');
            const zI = mk('button'); zI.dataset.z = 'in'; const zO = mk('button'); zO.dataset.z = 'out';
            s1._children.push(zI, zO);
            this._children = [s0, s1];
            if (v.includes('data-tilt="toggle"')) {
              const st = mk('div', 'v3nav-seg'); st.dataset.seg = 'tilt';
              const bt = mk('button', 'v3nav-tilt'); bt.dataset.tilt = 'toggle';
              st._children.push(bt);
              this._children.push(st);
            }
            this._children.push(mk('span', 'v3nav-hint'));
          },
          appendChild(c) { this._children.push(c); return c; },
          remove() {},
          contains: () => false,
          setAttribute(k, val) { this._attrs[k] = String(val); },
          addEventListener() {},
          getBoundingClientRect() {
            const st = this.querySelector('[data-seg="tilt"]');
            const w = st && !st.hidden ? 242 : 192;
            return { left: 8, top: 274, right: 8 + w, bottom: 318, width: w, height: 44 };
          },
          querySelectorAll(sel) {
            const all = []; const w = n => { for (const c of n._children) { all.push(c); w(c); } }; w(this);
            if (sel === '.v3nav-seg') return all.filter(x => x.className === 'v3nav-seg');
            if (sel === '[data-m]') return all.filter(x => x.dataset.m);
            if (sel === '[data-z]') return all.filter(x => x.dataset.z);
            return [];
          },
          querySelector(sel) {
            const all = []; const w = n => { for (const c of n._children) { all.push(c); w(c); } }; w(this);
            if (sel === '.v3nav-hint') return all.find(x => x.className === 'v3nav-hint') || null;
            if (sel === '[data-tilt="toggle"]') return all.find(x => x.dataset.tilt === 'toggle') || null;
            if (sel === '[data-seg="tilt"]') return all.find(x => x.dataset.seg === 'tilt') || null;
            if (sel === '.v3nav-lbl') return all.find(x => x.className === 'v3nav-lbl') || null;
            if (sel === '[data-z="in"]') return all.find(x => x.dataset.z === 'in') || null;
            if (sel === '[data-z="out"]') return all.find(x => x.dataset.z === 'out') || null;
            return null;
          }
        };
        return el;
      }
    };

    const hostEl = mockDoc.createElement('div');
    hostEl.getBoundingClientRect = () => ({ left: 0, top: 0, right: hostWidth, bottom: 326, width: hostWidth, height: 326 });
    const origRO = global.ResizeObserver;
    global.ResizeObserver = undefined;
    try {
      const navT = LabView3DNav.attach({
        THREE,
        controls: {
          object: { position: new THREE.Vector3(0, 5, 15), lookAt() {} },
          target: new THREE.Vector3(0, 0, 0),
          mouseButtons: {}, touches: {},
          update() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() {}
        },
        host: hostEl,
        window: mockWin,
        document: mockDoc
      });
      eq(navT._fitStats().hidden, false, '空間充足時視差鍵顯示');
      eq(navT._fitStats().observing, true, '視差鍵顯示時啟用 MutationObserver');
      const obs = mutObservers[0];
      const scans0 = navT._fitStats().scans;

      // 模擬 60 fps 播放 10 秒（600 幀，每 16.67 ms 跳字一次）
      for (let f = 0; f < 600; f++) {
        hudTextNode.nodeValue = 't = ' + (f / 60).toFixed(2) + ' s';
        obs.trigger(hudTextNode);
        advanceTime(10000 / 600);
      }
      const playScans = navT._fitStats().scans - scans0;
      ok(playScans >= 30 && playScans <= 35, '60fps 播放 10 秒應受 300ms 節流限制在 <=35 次（實測 ' + playScans + ' 次）');

      // 暫停後穩定 3 秒：先結清殘餘計時器，再量穩定後 3 秒應為 0 次
      advanceTime(350);
      const afterPauseSettle = navT._fitStats().scans;
      advanceTime(3000);
      eq(navT._fitStats().scans - afterPauseSettle, 0, '暫停穩定後 3 秒重掃次數為 0');

      // 當 HUD 變寬撞到視差鍵，自動收起並立即 disconnect 停掃
      hudRightLeft = 220; // 與視差鍵 206..250 重疊
      obs.trigger(hudTextNode);
      advanceTime(350);
      eq(navT._fitStats().hidden, true, 'HUD 變寬碰撞後自動收起視差鍵');
      eq(navT._fitStats().observing, false, '視差鍵收起後立即 disconnect 停止觀察');
      const scansWhenHidden = navT._fitStats().scans;
      for (let f = 0; f < 200; f++) {
        obs.trigger(hudTextNode);
        advanceTime(20);
      }
      eq(navT._fitStats().scans - scansWhenHidden, 0, '視差鍵收起期間 200 次 HUD 跳字重掃次數為 0');

      // 視窗拉寬觸發 resize 後空間釋出，自動恢復顯示與觀察
      hostWidth = 640;
      hudRightLeft = 420;
      resizeHandlers.forEach(fn => fn());
      eq(navT._fitStats().hidden, false, 'resize 變寬後恢復顯示視差鍵');
      eq(navT._fitStats().observing, true, 'resize 恢復顯示後重新連接觀察器');

      // dispose 必須清除排隊中的節流計時器
      obs.trigger(hudTextNode);
      ok(timers.size > 0, '觸發變動後有排隊中的節流計時器');
      const scansBeforeDispose = navT._fitStats().scans;
      navT.dispose();
      eq(timers.size, 0, 'dispose 立即清除節流計時器');
      advanceTime(1000);
      eq(navT._fitStats().scans - scansBeforeDispose, 0, 'dispose 後重掃次數為 0');
    } finally {
      global.ResizeObserver = origRO;
    }
  }

  // 10. 直拿／橫拿 3D 鏡頭自適應與爆炸拆解控制器
  const land = LabGLB.computeResponsiveCamera({ baseDistance: 12, baseFov: 35, refAspect: 1.4 }, 1280 / 800);
  const port = LabGLB.computeResponsiveCamera({ baseDistance: 12, baseFov: 35, refAspect: 1.4 }, 390 / 520);
  eq(land.isPortrait, false, '1280x800 判為橫式');
  eq(land.distance, 12, '標準橫式維持原基準距離');
  eq(port.isPortrait, true, '390x520 判為直式');
  ok(port.distance > land.distance && port.distance <= 12 * 1.65, '直式合理拉開距離避免左右裁切');

  const partA = { position: { x: 1, y: 2, z: 3 } };
  const labelA = { visible: false, material: { opacity: 0 } };
  const exp = LabGLB.createExploder({
    duration: 0.5,
    reducedMotion: false,
    parts: [{ object: partA, offset: [0, 4, -2], label: labelA }]
  });
  exp.toggle();
  exp.step(0.2);
  exp.toggle();
  for (let i = 0; i < 10; i++) exp.step(0.1);
  ok(Math.abs(partA.position.y - 2) < 1e-6, '爆炸拆解中途折返完整組回');

  // 10. 首批 5 件共用器材 GLB 二進位標頭、體積上限（≤ 300 KB）與關鍵關節節點檢查
  const expectedModels = [
    ['wood-block.glb', ['WoodBlock', 'HookEye']],
    ['lab-table.glb', ['TableTop', 'SteelFrame']],
    ['protractor.glb', ['Protractor']],
    ['spring-scale.glb', ['SpringScale', 'Body', 'SpringCoil', 'PlungerHook']],
    ['pulley.glb', ['PulleyAssembly', 'Wheel', 'Bracket']],
  ];
  const commonDir = path.join(ROOT, 'assets/models/common');
  if (fs.existsSync(commonDir)) {
    for (const [fname, reqNodes] of expectedModels) {
      const fp = path.join(commonDir, fname);
      ok(fs.existsSync(fp), '缺少共用器材模型 ' + fname);
      const buf = fs.readFileSync(fp);
      ok(buf.length > 100 && buf.length <= 300 * 1024, fname + ' 檔案大小需 ≤ 300 KB');
      eq(buf.readUInt32LE(0), 0x46546C67, fname + ' GLB 魔術標頭正確');
      const jsonLen = buf.readUInt32LE(12);
      const gltfJson = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
      const nodeNames = (gltfJson.nodes || []).map(n => n.name || '');
      for (const rn of reqNodes) {
        ok(nodeNames.includes(rn), fname + ' 應包含獨立節點 ' + rn);
      }
    }
  }

  // 11. 程序化攝影棚環境反光 LabGLB.applyStudioEnvironment（PMREM 0 KB 外部下載、釋放臨時資源、保留 background）
  {
    let geoDisposed = 0;
    let matDisposed = 0;
    let pmremDisposed = false;
    let rtDisposed = false;
    let capturedSigma = null;
    let meshCountInEnv = 0;

    class MockGeo { dispose() { geoDisposed++; } }
    class MockMat { constructor(o) { Object.assign(this, o); } dispose() { matDisposed++; } }
    class MockColor { constructor(c) { this.c = c; } multiplyScalar() { return this; } }
    class MockMesh {
      constructor(g, m) {
        this.isMesh = true;
        this.geometry = g;
        this.material = m;
        this.position = { set() {} };
        this.rotation = { x: 0 };
      }
      lookAt() {}
    }
    class MockScene {
      constructor() { this.children = []; }
      add(o) { this.children.push(o); }
      traverse(fn) { fn(this); for (const c of this.children) fn(c); }
    }
    const mockTex = { isTexture: true, id: 'studio-pmrem' };
    class MockPMREM {
      fromScene(sc, sigma) {
        meshCountInEnv = sc.children.length;
        capturedSigma = sigma;
        return { texture: mockTex, dispose() { rtDisposed = true; } };
      }
      dispose() { pmremDisposed = true; }
    }
    const MockTHREE = {
      BackSide: 1,
      DoubleSide: 2,
      Color: MockColor,
      Scene: MockScene,
      Mesh: MockMesh,
      SphereGeometry: MockGeo,
      PlaneGeometry: MockGeo,
      CircleGeometry: MockGeo,
      MeshBasicMaterial: MockMat,
      MeshStandardMaterial: MockMat,
      PMREMGenerator: MockPMREM
    };

    const targetScene = { background: 'keep-original-bg', environment: null };
    const envHandle = LabGLB.applyStudioEnvironment(MockTHREE, targetScene, {}, { sigma: 0.04, intensity: 1.1 });
    eq(envHandle.texture, mockTex, '回傳生成之 PMREM 環境貼圖');
    eq(targetScene.environment, mockTex, '設定 scene.environment');
    eq(targetScene.background, 'keep-original-bg', '絕不覆蓋既有 scene.background');
    ok(meshCountInEnv >= 6, '攝影棚內含穹頂、4 面柔光／補光／輪廓光板與地面圓盤');
    eq(capturedSigma, 0.04, 'PMREM 模糊參數傳遞正確');
    eq(pmremDisposed, true, '產生貼圖後立即釋放 PMREMGenerator');
    ok(geoDisposed >= 6 && matDisposed >= 6, '產生貼圖後立即釋放所有臨時燈箱幾何與材質');

    envHandle.dispose();
    eq(targetScene.environment, null, 'dispose 後清除 scene.environment 引用');
    eq(rtDisposed, true, 'dispose 後釋放 WebGLRenderTarget');

    // 無 WebGL / 異常時安全退回 no-op
    const safeNoop = LabGLB.applyStudioEnvironment({ PMREMGenerator: function () { throw new Error('no-webgl'); } }, targetScene, {});
    eq(safeNoop.texture, null, 'WebGL 不可用時安全退回 null 貼圖且不拋錯');
    safeNoop.dispose();
  }

  console.log(`✓ GLB 底座、PMREM 攝影棚環境光、逾時中止與微視差生命週期 ${checks} 項通過`);
}

main().catch(err => { console.error(err); process.exit(1); });
