// 三年度（113／114／115）物理學測共用真 3D 旋轉拆解舞台、HTML+KaTeX 銳利浮標與 2D 窄螢幕大字套件單元測試
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const LabGLB = require('../js/lab-glb.js');
const Kit = require('../js/exam/exam-explode-kit.js');

function makeCanvasContextMock(canvasWidthCss) {
  const ops = [];
  let curFont = '600 13.2px sans-serif';
  const parsePx = f => {
    const m = String(f).match(/([\d.]+)px/);
    return m ? parseFloat(m[1]) : 13.2;
  };
  return {
    ops,
    canvas: canvasWidthCss ? { getBoundingClientRect: () => ({ width: canvasWidthCss, height: canvasWidthCss * 250 / 460 }) } : null,
    globalAlpha: 1,
    fillStyle: '#fff',
    strokeStyle: '#fff',
    lineWidth: 1,
    textAlign: 'left',
    shadowColor: 'transparent',
    shadowBlur: 0,
    shadowOffsetY: 0,
    set font(v) { curFont = v; },
    get font() { return curFont; },
    save() { ops.push(['save']); },
    restore() { ops.push(['restore']); },
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arcTo() {},
    arc() {},
    rect() {},
    fill() {},
    stroke() {},
    setLineDash() {},
    createLinearGradient() { return { addColorStop() {} }; },
    measureText(str) {
      const px = parsePx(curFont);
      let units = 0;
      for (const ch of String(str)) {
        units += ch.charCodeAt(0) > 255 ? 1.02 : 0.58;
      }
      return { width: units * px };
    },
    fillText(str, x, y) {
      ops.push(['fillText', str, x, y, curFont]);
    }
  };
}

function makeDomNode(tag, widthRef) {
  const attrs = {};
  const listeners = {};
  const styleProps = {};
  const node = {
    tagName: String(tag || 'div').toUpperCase(),
    id: '',
    className: '',
    hidden: false,
    open: false,
    textContent: '',
    _html: '',
    parentNode: null,
    children: [],
    style: {
      minHeight: '',
      minWidth: '',
      padding: '',
      fontWeight: '',
      opacity: '',
      borderColor: '',
      setProperty(k, v) { styleProps[k] = String(v); },
      getPropertyValue(k) { return styleProps[k] || ''; }
    },
    get firstChild() { return this.children[0] || null; },
    set innerHTML(v) {
      this._html = String(v);
      this.children = [];
    },
    get innerHTML() { return this._html; },
    appendChild(ch) {
      if (ch.parentNode) ch.parentNode.removeChild(ch);
      ch.parentNode = this;
      this.children.push(ch);
      return ch;
    },
    insertBefore(ch, ref) {
      if (ch.parentNode) ch.parentNode.removeChild(ch);
      ch.parentNode = this;
      const idx = this.children.indexOf(ref);
      if (idx >= 0) this.children.splice(idx, 0, ch);
      else this.children.push(ch);
      return ch;
    },
    removeChild(ch) {
      const idx = this.children.indexOf(ch);
      if (idx >= 0) {
        this.children.splice(idx, 1);
        ch.parentNode = null;
      }
      return ch;
    },
    setAttribute(k, v) { attrs[k] = String(v); if (k === 'class') this.className = String(v); },
    getAttribute(k) { return Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null; },
    addEventListener(t, fn) { (listeners[t] = listeners[t] || []).push(fn); },
    removeEventListener(t, fn) {
      if (listeners[t]) listeners[t] = listeners[t].filter(x => x !== fn);
    },
    dispatchEvent(t) {
      const arr = listeners[typeof t === 'string' ? t : t.type] || [];
      for (const fn of arr.slice()) fn(typeof t === 'object' ? t : { type: t });
    },
    click() {
      if (typeof this.onclick === 'function') this.onclick();
      this.dispatchEvent('click');
    },
    closest(sel) {
      let cur = this;
      while (cur) {
        if (sel === 'details' && cur.tagName === 'DETAILS') return cur;
        cur = cur.parentNode;
      }
      return null;
    },
    getBoundingClientRect() {
      const w = widthRef ? widthRef() : 640;
      if (this.className === 'exam-3d-stage') return { left: 0, top: 0, width: w, height: w >= 540 ? 302 : 236 };
      if (this.className === 'exam-3d-card') return { left: w - 240, top: 20, width: 230, height: 48 };
      return { left: 0, top: 0, width: w, height: 320 };
    }
  };
  return node;
}

function makeEnvMock(opts = {}) {
  let lang = opts.lang || 'zh-Hant';
  let reduced = !!opts.reduced;
  let wrapWidth = opts.width || 680;
  let rafSeq = 0;
  const rafs = new Map();
  const listeners = new Map();

  const head = makeDomNode('head', () => wrapWidth);
  const styleMap = new Map();

  const doc = {
    hidden: false,
    baseURI: 'http://127.0.0.1:8080/exam-114.html?q=19',
    head: {
      appendChild(el) {
        if (el.id) styleMap.set(el.id, el);
        return head.appendChild(el);
      }
    },
    getElementById: id => styleMap.get(id) || null,
    createElement: tag => makeDomNode(tag, () => wrapWidth),
    createElementNS: (_ns, tag) => makeDomNode(tag, () => wrapWidth),
    addEventListener(t, fn) { win.addEventListener('doc:' + t, fn); },
    removeEventListener(t, fn) { win.removeEventListener('doc:' + t, fn); }
  };

  const win = {
    location: { search: opts.search || '' },
    devicePixelRatio: 2,
    LabGLB,
    katex: {
      renderToString: tex => `<span class="katex">${tex}</span>`
    },
    LabSettings: {
      get lang() { return lang; },
      t: (zh, en) => (lang === 'en' ? en : zh)
    },
    matchMedia: q => ({
      matches: q.includes('reduce') ? reduced : false
    }),
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      if (listeners.has(type)) listeners.get(type).delete(fn);
    },
    dispatch(type) {
      const s = listeners.get(type);
      if (s) for (const fn of [...s]) fn();
    },
    requestAnimationFrame(cb) {
      const id = ++rafSeq;
      rafs.set(id, cb);
      return id;
    },
    cancelAnimationFrame(id) {
      rafs.delete(id);
    },
    stepFrames(n, stepMs = 50) {
      let now = 1000;
      for (let i = 0; i < n; i++) {
        if (!rafs.size) break;
        const batch = [...rafs.values()];
        rafs.clear();
        now += stepMs;
        for (const fn of batch) fn(now);
      }
    }
  };

  function makeBtnFactory() {
    return (name, click) => {
      const b = makeDomNode('button', () => wrapWidth);
      b.type = 'button';
      b.textContent = name;
      b.click = () => click(b);
      return b;
    };
  }

  return {
    win,
    doc,
    btn: makeBtnFactory(),
    setWidth(w) { wrapWidth = w; win.dispatch('resize'); },
    setLang(l) { lang = l; win.dispatch('lab:langchange'); },
    setReduced(r) { reduced = !!r; },
    activeRafCount: () => rafs.size,
    listenerCount: type => (listeners.get(type) ? listeners.get(type).size : 0)
  };
}

function makeMockThreeLib(opts = {}) {
  let viewOffsetCalls = 0;
  let clearOffsetCalls = 0;
  let renderCalls = 0;
  let rendererDisposed = false;

  class Vector3 {
    constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
    project() {
      // 簡單模擬透視投影至 NDC [-0.5..0.5]
      this.x = Math.max(-0.8, Math.min(0.8, this.x * 0.1));
      this.y = Math.max(-0.8, Math.min(0.8, this.y * 0.1));
      this.z = 0.2;
      return this;
    }
  }
  class Color { constructor(c) { this.c = c; } multiplyScalar() { return this; } }
  class Geo { dispose() {} }
  class Mat { constructor(o) { Object.assign(this, o); } dispose() {} }
  class Mesh {
    constructor(g, m) {
      this.isMesh = true;
      this.geometry = g;
      this.material = m;
      this.position = new Vector3();
      this.rotation = { x: 0, y: 0, z: 0 };
    }
    lookAt() {}
  }
  class Scene {
    constructor() { this.children = []; this.environment = null; }
    add(o) { this.children.push(o); }
    traverse(fn) { fn(this); for (const c of this.children) fn(c); }
  }
  class PerspectiveCamera {
    constructor(fov, aspect, near, far) {
      this.fov = fov; this.aspect = aspect; this.near = near; this.far = far;
      this.position = new Vector3();
    }
    setViewOffset() { viewOffsetCalls++; }
    clearViewOffset() { clearOffsetCalls++; }
    updateProjectionMatrix() {}
    updateMatrixWorld() {}
  }
  class WebGLRenderer {
    constructor() {
      if (opts.failWebGL) throw new Error('WebGL disabled');
    }
    setPixelRatio() {}
    setClearColor() {}
    setSize() {}
    render() { renderCalls++; }
    dispose() { rendererDisposed = true; }
  }
  class PMREMGenerator {
    fromScene() { return { texture: { isTexture: true }, dispose() {} }; }
    dispose() {}
  }
  class Light { constructor() { this.position = new Vector3(); } }
  class OrbitControls {
    constructor() {
      this.target = new Vector3();
      this.enableDamping = true;
      this._listeners = {};
    }
    update() { return false; }
    addEventListener(t, fn) { (this._listeners[t] = this._listeners[t] || []).push(fn); }
    dispose() {}
  }

  return {
    lib: {
      THREE: {
        ACESFilmicToneMapping: 4,
        BackSide: 1,
        DoubleSide: 2,
        Vector3,
        Color,
        Scene,
        Mesh,
        SphereGeometry: Geo,
        PlaneGeometry: Geo,
        CircleGeometry: Geo,
        MeshBasicMaterial: Mat,
        MeshStandardMaterial: Mat,
        PerspectiveCamera,
        WebGLRenderer,
        PMREMGenerator,
        HemisphereLight: Light,
        DirectionalLight: Light
      },
      OrbitControls
    },
    stats: () => ({ viewOffsetCalls, clearOffsetCalls, renderCalls, rendererDisposed })
  };
}

async function main() {
  let checks = 0;
  const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };
  const eq = (a, b, msg) => { assert.strictEqual(a, b, msg); checks++; };

  // 1. 緩動曲線與插值正確性
  eq(Kit.easeInOutCubic(0), 0, 'ease(0) = 0');
  eq(Kit.easeInOutCubic(-0.5), 0, 'ease(<0) = 0');
  eq(Kit.easeInOutCubic(0.5), 0.5, 'ease(0.5) = 0.5');
  eq(Kit.easeInOutCubic(1), 1, 'ease(1) = 1');
  eq(Kit.easeInOutCubic(1.5), 1, 'ease(>1) = 1');
  ok(Kit.easeInOutCubic(0.25) < 0.25 && Kit.easeInOutCubic(0.75) > 0.75, '三次緩入緩出曲線對稱性正確');
  eq(Kit.lerp(100, 200, 0.25), 125, 'lerp 線性插值正確');

  // 2. bindExploder：無障礙雙態按鈕（≥44px、aria-pressed）、三語即時切換、按需動畫自動停幀（0 閒置 CPU）
  {
    const env = makeEnvMock({ lang: 'zh-Hant', reduced: false });
    const s = {};
    let renderCalls = 0;
    const exp = Kit.bindExploder({
      s,
      btn: env.btn,
      render: () => { renderCalls++; },
      id: 'test-exp-btn',
      window: env.win,
      document: env.doc
    });

    eq(s.exploded, false, '預設未拆解');
    eq(s.explodeK, 0, '預設拆解進度為 0');
    eq(exp.button.id, 'test-exp-btn', '支援設定按鈕 id');
    eq(exp.button.getAttribute('aria-pressed'), 'false', '預設 aria-pressed="false"');
    eq(exp.button.style.minHeight, '44px', '觸控高度 ≥ 44px');
    eq(exp.button.style.minWidth, '44px', '觸控寬度 ≥ 44px');
    eq(exp.button.textContent, '拆解內部構造', '繁中預設文字正確');
    eq(env.activeRafCount(), 0, '未點擊前 0 個閒置 rAF');

    exp.button.click();
    eq(s.exploded, true, '點擊後 exploded = true');
    eq(exp.button.getAttribute('aria-pressed'), 'true', '點擊後 aria-pressed="true"');
    eq(exp.button.textContent, '組回原狀', '拆解態繁中文字正確');
    eq(env.activeRafCount(), 1, '過渡期間排入 1 個 rAF');

    env.win.stepFrames(5, 60);
    ok(s.explodeK > 0.1 && s.explodeK < 0.95, '動畫過渡中途進度介於 (0,1)');

    env.win.stepFrames(20, 60);
    eq(s.explodeK, 1, '過渡完成精確抵達 1');
    eq(env.activeRafCount(), 0, '抵達目標後自動停止 rAF（零閒置消耗）');

    const beforeLangRenders = renderCalls;
    env.setLang('en');
    eq(exp.button.textContent, 'Reassemble', '切換英文即時更新組回文字');
    ok(renderCalls > beforeLangRenders, '切換語言觸發畫布重繪');

    env.setLang('zh-Hans');
    eq(exp.button.textContent, '组回原状', '切換簡體即時更新組回文字');

    exp.button.click();
    eq(exp.button.getAttribute('aria-pressed'), 'false', '組回後 aria-pressed="false"');
    eq(exp.button.textContent, '拆解内部构造', '簡體未拆解文字正確');
    env.win.stepFrames(25, 60);
    eq(s.explodeK, 0, '組回完成精確歸零');
    eq(env.activeRafCount(), 0, '組回後自動停止 rAF');

    exp.dispose();
    eq(env.listenerCount('lab:langchange'), 0, 'dispose 後移除語言監聽');
  }

  // 3. prefers-reduced-motion: reduce 一步到位且零 rAF
  {
    const env = makeEnvMock({ lang: 'en', reduced: true });
    const s = {};
    const exp = Kit.bindExploder({ s, btn: env.btn, render() {}, window: env.win, document: env.doc });
    exp.button.click();
    eq(s.explodeK, 1, '減動模式立即一步到位 explodeK = 1');
    eq(env.activeRafCount(), 0, '減動模式不啟動 rAF');
    exp.dispose();
  }

  // 4. drawCalloutRows：寬螢幕防溢字 ＋ 窄螢幕（<500px，如 390px 手機）單行精簡大字模式（實高 ≥11.5px）
  {
    const gWide = makeCanvasContextMock(680);
    const rows = [
      [40, 140, '#f3f9fa', '1. 近地衛星軌道\nr_{1} = R + h'],
      [90, 130, '#ffd97d', '2. Gravitational force F = GMm / r^{2} links the satellite toward Earth center', { highlight: true }],
      [145, 135, '#7ef3df', '3. Ultra-long English technical explanation that would definitely exceed two hundred and forty pixels if not scaled or safely truncated at minimum font size']
    ];
    const mWide = Kit.drawCalloutRows(gWide, rows, 1, { bx: 212, bw: 320, padX: 9 });
    eq(mWide.length, 3, '寬版繪製 3 列引線資訊卡');
    eq(mWide[0].compactNarrow, false, '680px 判為寬螢幕模式');
    for (const m of mWide) {
      ok(m.boxRight <= 454, '卡片右緣不可超出 460px 畫布安全邊界');
      ok(m.textRight <= m.boxRight - 8.5, '文字右緣不可溢出卡片內距');
      ok(m.fontSize >= 10.5, '縮放字級不可小於最小可讀字級 10.5px');
    }

    // 窄螢幕（390px 手機上畫布顯示寬約 346px）：必須切換為單行精簡大字模式（邏輯字級 16px → 螢幕實高 ≈ 12.0 CSS px）
    const gNarrow = makeCanvasContextMock(346);
    const mNarrow = Kit.drawCalloutRows(gNarrow, rows, 1);
    eq(mNarrow[0].compactNarrow, true, '顯示寬 346px (<500px) 自動啟動窄螢幕精簡大字模式');
    eq(mNarrow[0].fontSize, 16, '窄螢幕單行標題邏輯字級放大至 16px');
    const cssPxOn390 = mNarrow[0].fontSize * (346 / 460);
    ok(cssPxOn390 >= 11.5, '390px 手機實際渲染字高 ≥ 11.5 CSS px（實得 ' + cssPxOn390.toFixed(2) + 'px）');
    const narrowTexts = gNarrow.ops.filter(o => o[0] === 'fillText').map(o => o[1]).join('');
    ok(!narrowTexts.includes('R + h'), '窄螢幕單行模式自動收合第二行細節，只保留清晰標題');
  }

  // 5. mount3DStage：按需延遲載入（details 未開零請求）、PMREM 掛載、parts 字典、HTML+KaTeX 銳利浮標與寬窄切換
  {
    const origRO = global.ResizeObserver;
    global.ResizeObserver = undefined;
    try {
      const env = makeEnvMock({ lang: 'zh-Hant', width: 680 });
      const details = env.doc.createElement('details');
      details.open = false; // 初始未展開！
      const root = env.doc.createElement('div');
      details.appendChild(root);
      const canvas2D = env.doc.createElement('canvas');
      canvas2D.setAttribute('aria-label', '衛星軌道互動圖');
      const controls = env.doc.createElement('div');
      root.appendChild(canvas2D);
      root.appendChild(controls);

      const mockThree = makeMockThreeLib();
      let threeLoadedCount = 0;
      let glbLoadedCount = 0;
      let capturedCtx = null;
      const s = {};

      const stage = Kit.mount3DStage({
        root,
        canvas2D,
        controls,
        state: s,
        id: 'q19-3d',
        glbUrl: 'assets/models/exam/114-q19.glb',
        camera: { pos: [0, 4, 10], target: [0, 0, 0], fov: 36 },
        window: env.win,
        document: env.doc,
        LabGLB,
        threeLoader: () => { threeLoadedCount++; return Promise.resolve(mockThree.lib); },
        glbLoader: () => {
          glbLoadedCount++;
          const fakeScene = {
            traverse(fn) {
              fn({ name: 'Earth', position: { x: 0, y: 0, z: 0 } });
              fn({ name: 'ISS', position: { x: 2, y: 0, z: 0 } });
            }
          };
          return Promise.resolve({ scene: fakeScene, isFallback: false });
        },
        buildScene: ctx => {
          capturedCtx = ctx;
          return {
            update() {},
            getCallouts: ({ ez }) => [
              { id: 'c1', pos: [-2, 1, 0], title: '1. 近地衛星 ISS', formula: 'v = \\sqrt{\\dfrac{GM}{r}}', color: '#7ef3df', highlight: true, onlyExploded: false },
              { id: 'c2', pos: [2, -1, 0], title: '2. 拆解層說明', sub: 'r_{2} = 42,164 km', color: '#ffd97d', onlyExploded: true }
            ]
          };
        }
      });

      // (a) details 尚未展開時：零 Three.js 載入、零 GLB 請求、2D 畫布仍保持未隱藏（100% 守住首屏與錄影契約）
      eq(threeLoadedCount, 0, '<details> 未展開時絕不下載 Three.js');
      eq(glbLoadedCount, 0, '<details> 未展開時絕不請求 .glb');
      eq(canvas2D.hidden, false, '<details> 未展開前保留原 canvas2D');
      eq(controls.children.length, 1, '自動在 controls 插入標準拆解按鈕');
      eq(controls.children[0].getAttribute('aria-pressed'), 'false', '3D 拆解鈕預設 aria-pressed="false"');

      // (b) 展開 <details id="experiment">：立即啟動 Three.js + GLB + PMREM + 銳利浮標
      details.open = true;
      details.dispatchEvent('toggle');
      const okBoot = await stage.ready;
      eq(okBoot, true, '展開後成功啟動 3D 舞台');
      eq(threeLoadedCount, 1, '展開後載入 1 次 Three.js');
      eq(glbLoadedCount, 1, '展開後載入 1 次 GLB');
      eq(canvas2D.hidden, true, 'WebGL 啟動成功後自動隱藏 2D 退路畫布');
      ok(capturedCtx && capturedCtx.parts.Earth && capturedCtx.parts.ISS, 'buildScene 自動獲得具名節點字典 parts');
      eq(capturedCtx.isFallback, false, 'GLB 載入成功時 isFallback 為 false');
      ok(capturedCtx.scene.environment && capturedCtx.scene.environment.isTexture, '自動掛載 PMREM 攝影棚環境反光');

      // 驗證寬版（680px ≥ 540px）：模型偏左 setViewOffset ＋ KaTeX 公式渲染 ＋ SVG 折線引線
      const wrapEl = root.children[0];
      eq(wrapEl.getAttribute('data-narrow'), '0', '680px 啟用寬版右側浮標配置');
      ok(mockThree.stats().viewOffsetCalls >= 1, '寬版呼叫 camera.setViewOffset 偏左取景');
      const cardsBox = wrapEl.children[1];
      eq(cardsBox.children.length, 1, '未拆解時僅顯示 onlyExploded:false 的浮標卡');
      ok(cardsBox.children[0].innerHTML.includes('class="katex"'), '浮標公式透過 KaTeX 渲染為銳利 HTML');

      // 點擊拆解鈕（切減動一步到位驗證 onlyExploded:true 浮標出現）
      env.setReduced(true);
      controls.children[0].click();
      env.win.stepFrames(2, 16);
      eq(s.explodeK, 1, '點擊拆解後 explodeK = 1');
      eq(cardsBox.children.length, 2, '拆解後顯示全部 2 張浮標卡');
      ok(cardsBox.children[1].innerHTML.includes('<sub>2</sub>'), '純文字副標自動轉為安全 HTML 上下標');

      // 切換為窄版（360px < 540px）：自動取消偏左、改用圓形編號徽章與下方流式卡片
      env.setWidth(360);
      env.win.stepFrames(2, 16);
      eq(wrapEl.getAttribute('data-narrow'), '1', '360px 自動切換為窄版下方流式浮標');
      ok(mockThree.stats().clearOffsetCalls >= 1, '窄版呼叫 camera.clearViewOffset 置中取景');
      const svgEl = wrapEl.children[0].children[1];
      ok(svgEl.children.some(n => n.tagName === 'TEXT' && n.textContent === '1'), '窄版 SVG 繪製圓形編號徽章 1..N');

      stage.dispose();
      eq(mockThree.stats().rendererDisposed, true, 'dispose 完整釋放 WebGLRenderer');
    } finally {
      global.ResizeObserver = origRO;
    }
  }

  // 6. mount3DStage 雙重退路：(?webgl=0 或無 WebGL → 退回 2D 畫布；?glb=0 或 GLB 失敗 → 傳入 isFallback:true)
  {
    // (a) ?webgl=0 退回 2D
    const envNoWgl = makeEnvMock({ search: '?q=19&webgl=0' });
    const root1 = envNoWgl.doc.createElement('div');
    const c2d1 = envNoWgl.doc.createElement('canvas');
    root1.appendChild(c2d1);
    const st1 = Kit.mount3DStage({ root: root1, canvas2D: c2d1, state: {}, window: envNoWgl.win, document: envNoWgl.doc });
    eq(await st1.ready, false, '?webgl=0 停用 WebGL');
    eq(c2d1.hidden, false, '?webgl=0 保持 2D 畫布顯示');

    // (b) WebGLRenderer 拋錯時無縫退回 2D 且零未捕捉錯誤
    const envFailWgl = makeEnvMock();
    const root2 = envFailWgl.doc.createElement('div');
    const c2d2 = envFailWgl.doc.createElement('canvas');
    root2.appendChild(c2d2);
    const badThree = makeMockThreeLib({ failWebGL: true });
    const st2 = Kit.mount3DStage({
      root: root2,
      canvas2D: c2d2,
      state: {},
      window: envFailWgl.win,
      document: envFailWgl.doc,
      threeLoader: () => Promise.resolve(badThree.lib)
    });
    eq(await st2.ready, false, 'WebGLRenderer 失敗回傳 false');
    eq(c2d2.hidden, false, 'WebGLRenderer 失敗自動恢復 2D 畫布顯示');

    // (c) GLB 失敗／?glb=0 時仍啟動 3D 舞台並交給 buildScene 程序幾何退路（isFallback:true）
    const origRO = global.ResizeObserver;
    global.ResizeObserver = undefined;
    try {
      const envGlbFb = makeEnvMock({ search: '?q=19&glb=0' });
      const root3 = envGlbFb.doc.createElement('div');
      const c2d3 = envGlbFb.doc.createElement('canvas');
      root3.appendChild(c2d3);
      const okThree = makeMockThreeLib();
      let fbFlag = null;
      const st3 = Kit.mount3DStage({
        root: root3,
        canvas2D: c2d3,
        state: {},
        glbUrl: 'assets/models/exam/missing.glb',
        window: envGlbFb.win,
        document: envGlbFb.doc,
        LabGLB,
        threeLoader: () => Promise.resolve(okThree.lib),
        buildScene: ctx => { fbFlag = ctx.isFallback; return {}; }
      });
      eq(await st3.ready, true, '?glb=0 照常啟動 3D 舞台');
      eq(fbFlag, true, '?glb=0 傳入 isFallback:true 供程序幾何建模');
      st3.dispose();
    } finally {
      global.ResizeObserver = origRO;
    }
  }

  // 7. 靜態品質檢查器 auditQuestionSource 與三年度頁面掛載順序驗證
  {
    const kitSrc = fs.readFileSync(path.join(ROOT, 'js/exam/exam-explode-kit.js'), 'utf8');
    const glbSrc = fs.readFileSync(path.join(ROOT, 'js/lab-glb.js'), 'utf8');
    eq(Kit.auditQuestionSource(kitSrc).ok, true, 'exam-explode-kit.js 自身無禁用字元與後顧正規式');
    ok(!/\?\./.test(kitSrc) && !/\?\?/.test(kitSrc), 'exam-explode-kit.js 嚴守純 ES2019 語法（無 ?. 與 ??）');
    ok(!/\?\./.test(glbSrc) && !/\?\?/.test(glbSrc), 'lab-glb.js 嚴守純 ES2019 語法（無 ?. 與 ??）');
  }

    for (const yr of ['113', '114', '115']) {
    const html = fs.readFileSync(path.join(ROOT, `exam-${yr}.html`), 'utf8');
    const idxScene = html.indexOf('js/exam/114-scene.js');
    const idxGlb = html.indexOf('js/lab-glb.js');
    const idxKit = html.indexOf('js/exam/exam-explode-kit.js');
    const idxQ = html.indexOf(`js/exam/${yr}/q`);
    ok(idxScene > 0 && idxGlb > idxScene && idxKit > idxGlb && idxQ > idxKit,
      `exam-${yr}.html 已按 114-scene.js → lab-glb.js → exam-explode-kit.js → 單題腳本順序正確載入`);
  }

  // 8. 【中 1】測試單幀防重複繪圖鎖（Single-frame render coalescing）與靜止零渲染保護
  {
    const origRO = global.ResizeObserver;
    global.ResizeObserver = undefined;
    try {
      const env = makeEnvMock({ lang: 'zh-Hant', width: 680 });
      const root = env.doc.createElement('div');
      const canvas2D = env.doc.createElement('canvas');
      const controls = env.doc.createElement('div');
      root.appendChild(canvas2D);
      root.appendChild(controls);

      const mockThree = makeMockThreeLib();
      const s = {};
      const extExp = Kit.bindExploder({
        s,
        btn: env.btn,
        labels: {
          off: ['拆解 3D 軌道與力學', 'Explode 3D orbit', '拆解 3D 轨道与力学'],
          on: ['組回 3D 軌道全景', 'Reassemble 3D orbit', '组回 3D 轨道全景']
        },
        render: () => { if (stage) { stage.requestRender(); stage.syncCallouts(); } },
        window: env.win,
        document: env.doc
      });

      let sceneAnimating = false;
      const stage = Kit.mount3DStage({
        root,
        canvas2D,
        controls,
        state: s,
        explodeBtn: extExp,
        window: env.win,
        document: env.doc,
        LabGLB,
        threeLoader: () => Promise.resolve(mockThree.lib),
        buildScene: () => ({
          update: () => sceneAnimating,
          getCallouts: () => [{ id: 'a', pos: [0, 0, 0], title: '測試浮標', color: '#7ef3df' }]
        })
      });

      eq(await stage.ready, true, '3D 舞台成功啟動');
      const baseRenders = mockThree.stats().renderCalls;

      // (a) 同一幀內狂呼叫 requestRender x5 + tick x3 + syncCallouts x3：只允許排入 1 個 rAF、執行 1 次 renderer.render
      for (let i = 0; i < 5; i++) stage.requestRender();
      for (let i = 0; i < 3; i++) stage.tick(0.016);
      for (let i = 0; i < 3; i++) stage.syncCallouts();
      eq(env.activeRafCount(), 1, '同一幀多次呼叫統一收斂至單一 rAF');
      env.win.stepFrames(1, 16);
      eq(mockThree.stats().renderCalls - baseRenders, 1, '同一幀合併後只執行 1 次 renderer.render');

      // (b) 外部迴圈每幀呼叫 stage.tick(0.016) 60 次，但 update() 回傳 false（場景靜止、無緩動、無相機移動）→ render 0 次
      sceneAnimating = false;
      const beforeIdleRenders = mockThree.stats().renderCalls;
      for (let f = 0; f < 60; f++) {
        stage.tick(0.016);
        env.win.stepFrames(1, 16);
      }
      eq(mockThree.stats().renderCalls - beforeIdleRenders, 0, '場景靜止時外部 tick 輪詢 60 幀之 renderer.render 次數為 0');

      // (c) 點擊外部傳入的 exploder：驗證雙迴圈已合併（activeRafCount 永遠 <= 1），過渡結束自動停幀歸零
      extExp.button.click();
      eq(env.activeRafCount(), 1, '點擊拆解時 exploder 不另起第二條 rAF，統一由 3D 舞台單一 rAF 驅動');
      env.win.stepFrames(30, 40);
      eq(s.explodeK, 1, '單一 rAF 驅動完成拆解緩動至 1');
      eq(env.activeRafCount(), 0, '拆解到位且靜止後 rAF 自動歸零');

      stage.dispose();
      extExp.dispose();
    } finally {
      global.ResizeObserver = origRO;
    }
  }

  // 9. 【小 6】測試 ?webgl=0 與無 WebGL 退回 2D 時自動剝除三語按鈕中的「3D」字樣
  {
    eq(Kit.strip3DText('拆解 3D 軌道與力學'), '拆解軌道與力學', '繁中中間 3D 乾淨剝除');
    eq(Kit.strip3DText('組回 3D 軌道全景'), '組回軌道全景', '繁中組回 3D 乾淨剝除');
    eq(Kit.strip3DText('組回 3D 冰山尺度'), '組回冰山尺度', 'Q20 繁中組回 3D 乾淨剝除');
    eq(Kit.strip3DText('组回 3D 冰山尺度'), '组回冰山尺度', '簡中組回 3D 乾淨剝除');
    eq(Kit.strip3DText('Reassemble 3D iceberg'), 'Reassemble iceberg', '英文中間 3D 乾淨剝除且單一空白');
    eq(Kit.strip3DText('Explode 3D layers'), 'Explode layers', '英文拆解 3D 乾淨剝除');

    // (a) ?webgl=0 環境下先 bindExploder 再 mount3DStage（模擬 Q19）
    const envQ19 = makeEnvMock({ search: '?q=19&webgl=0', lang: 'zh-Hant', reduced: true });
    const s19 = {};
    const exp19 = Kit.bindExploder({
      s: s19,
      btn: envQ19.btn,
      labels: {
        off: ['拆解 3D 軌道與力學', 'Explode 3D orbit', '拆解 3D 轨道与力学'],
        on: ['組回 3D 軌道全景', 'Reassemble 3D orbit', '组回 3D 轨道全景']
      },
      render() {},
      window: envQ19.win,
      document: envQ19.doc
    });
    const r19 = envQ19.doc.createElement('div');
    const c19 = envQ19.doc.createElement('canvas');
    r19.appendChild(c19);
    const st19 = Kit.mount3DStage({
      root: r19,
      canvas2D: c19,
      state: s19,
      explodeBtn: exp19,
      window: envQ19.win,
      document: envQ19.doc
    });
    eq(exp19.button.textContent, '拆解軌道與力學', '?webgl=0 未拆解繁中無 3D');
    exp19.button.click();
    eq(exp19.button.textContent, '組回軌道全景', '?webgl=0 點擊後組回繁中無 3D');
    envQ19.setLang('en');
    eq(exp19.button.textContent, 'Reassemble orbit', '?webgl=0 切英文後無 3D');
    envQ19.setLang('zh-Hans');
    eq(exp19.button.textContent, '组回轨道全景', '?webgl=0 切簡體後無 3D');
    st19.dispose();
    exp19.dispose();

    // (b) 正常網址但 WebGLRenderer 建構拋錯退回 2D（模擬無 WebGL 硬體退路）
    const envNoGpu = makeEnvMock({ lang: 'zh-Hant', reduced: true });
    const s20 = {};
    const exp20 = Kit.bindExploder({
      s: s20,
      btn: envNoGpu.btn,
      labels: {
        off: ['拆解 3D 能量轉換鏈', 'Explode 3D energy chain', '拆解 3D 能量转换链'],
        on: ['組回 3D 冰山尺度', 'Reassemble 3D iceberg', '组回 3D 冰山尺度']
      },
      render() {},
      window: envNoGpu.win,
      document: envNoGpu.doc
    });
    const r20 = envNoGpu.doc.createElement('div');
    const c20 = envNoGpu.doc.createElement('canvas');
    r20.appendChild(c20);
    const failThree = makeMockThreeLib({ failWebGL: true });
    const st20 = Kit.mount3DStage({
      root: r20,
      canvas2D: c20,
      state: s20,
      explodeBtn: exp20.button,
      window: envNoGpu.win,
      document: envNoGpu.doc,
      threeLoader: () => Promise.resolve(failThree.lib)
    });
    eq(await st20.ready, false, 'WebGL 失敗走退路');
    eq(exp20.button.textContent, '拆解能量轉換鏈', 'WebGL 失敗後未拆解按鈕自動剝除 3D');
    exp20.button.click();
    eq(exp20.button.textContent, '組回冰山尺度', 'WebGL 失敗後點擊組回按鈕自動剝除 3D');
    envNoGpu.setLang('en');
    eq(exp20.button.textContent, 'Reassemble iceberg', 'WebGL 失敗後切英文仍無 3D');
    st20.dispose();
    exp20.dispose();
  }

  console.log(`✓ 學測真 3D 拆解舞台、單幀防重鎖、2D 退路剝除 3D 與銳利浮標套件 ${checks} 項通過`);
}

main().catch(err => { console.error(err); process.exit(1); });
