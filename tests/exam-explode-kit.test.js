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
      height: '',
      minHeight: '',
      minWidth: '',
      aspectRatio: '',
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
      if (typeof this._rectFn === 'function') return this._rectFn();
      const w = widthRef ? widthRef() : 640;
      if (String(this.className).includes('exam-3d-stage')) return { left: 0, top: 0, width: w, height: w >= 540 ? 302 : 310 };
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
  const ioInstances = [];

  class MockIntersectionObserver {
    constructor(cb, options) {
      this.cb = cb;
      this.options = options || {};
      this.observed = [];
      this.disconnected = false;
      ioInstances.push(this);
    }
    observe(el) { this.observed.push(el); }
    unobserve(el) { this.observed = this.observed.filter(x => x !== el); }
    disconnect() { this.disconnected = true; this.observed = []; }
    trigger(isIntersecting) {
      if (this.disconnected) return;
      this.cb([{ isIntersecting: !!isIntersecting, intersectionRatio: isIntersecting ? 1 : 0 }]);
    }
  }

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
    IntersectionObserver: opts.disableIO ? undefined : MockIntersectionObserver,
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
    setHidden(h) { doc.hidden = !!h; win.dispatch('doc:visibilitychange'); },
    setInViewport(flag) {
      for (const inst of ioInstances) inst.trigger(flag);
    },
    ioInstances: () => ioInstances,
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

  // 10. 【Day 3・中 1】測試 IntersectionObserver + visibilitychange + details 停幀保護、stage.isVisible()、onVisibilityChange 與 dirtyWhenHidden 恢復補繪
  {
    const origRO = global.ResizeObserver;
    global.ResizeObserver = undefined;
    try {
      const env = makeEnvMock({ lang: 'zh-Hant', width: 680 });
      const details = env.doc.createElement('details');
      details.open = false;
      const root = env.doc.createElement('div');
      details.appendChild(root);
      const canvas2D = env.doc.createElement('canvas');
      root.appendChild(canvas2D);

      const mockThree = makeMockThreeLib();
      const visEvents = [];
      const stage = Kit.mount3DStage({
        root,
        canvas2D,
        state: {},
        window: env.win,
        document: env.doc,
        LabGLB,
        onVisibilityChange: v => visEvents.push(v),
        threeLoader: () => Promise.resolve(mockThree.lib),
        buildScene: () => ({
          update: () => true,
          getCallouts: () => [{ id: 'v1', pos: [0, 0, 0], title: '可見度測試', color: '#7ef3df' }]
        })
      });

      eq(stage.isVisible(), false, '<details> 未展開時 stage.isVisible() 為 false');
      eq(env.ioInstances().length, 1, '自動建立 1 個 IntersectionObserver 實例');
      eq(env.ioInstances()[0].options.threshold, 0, 'IntersectionObserver threshold 設為 0');

      // 展開 details
      details.open = true;
      details.dispatchEvent('toggle');
      eq(await stage.ready, true, '展開後啟動 3D 舞台');
      eq(stage.isVisible(), true, '展開且在視區內、分頁可見時 stage.isVisible() 為 true');
      ok(visEvents.includes(true), '展開時觸發 onVisibilityChange(true)');

      const rendersBeforeScrollOut = mockThree.stats().renderCalls;

      // (a) 模擬捲出畫面（IntersectionObserver isIntersecting = false）
      visEvents.length = 0;
      env.setInViewport(false);
      eq(stage.isVisible(), false, '捲出畫面後 stage.isVisible() 為 false');
      eq(stage.isInViewport(), false, '捲出畫面後 stage.isInViewport() 為 false');
      assert.deepStrictEqual(visEvents, [false], '捲出畫面觸發 onVisibilityChange(false)');

      // 在視區外連續呼叫 requestRender 與 tick：必須 0 rAF、0 次 renderer.render，並標記 dirtyWhenHidden = true
      for (let i = 0; i < 6; i++) stage.requestRender();
      for (let i = 0; i < 10; i++) stage.tick(0.016);
      eq(env.activeRafCount(), 0, '視區外呼叫 requestRender/tick 絕不排入 rAF');
      env.win.stepFrames(5, 16);
      eq(mockThree.stats().renderCalls - rendersBeforeScrollOut, 0, '視區外 renderer.render 次數嚴格為 0');
      eq(stage._stats().dirtyWhenHidden, true, '視區外累積待繪狀態 dirtyWhenHidden = true');

      // (b) 捲回畫面（IntersectionObserver isIntersecting = true）：自動補排一次渲染並通知 onVisibilityChange(true)
      visEvents.length = 0;
      env.setInViewport(true);
      eq(stage.isVisible(), true, '捲回畫面後 stage.isVisible() 恢復 true');
      assert.deepStrictEqual(visEvents, [true], '捲回畫面觸發 onVisibilityChange(true)');
      eq(env.activeRafCount(), 1, '因 dirtyWhenHidden 為真，自動補排 1 個 rAF');
      env.win.stepFrames(1, 16);
      eq(mockThree.stats().renderCalls - rendersBeforeScrollOut, 1, '捲回畫面後精準補繪 1 次');
      eq(stage._stats().dirtyWhenHidden, false, '補繪後清除 dirtyWhenHidden');

      // (c) 模擬分頁切換至背景（document.hidden = true）
      const rendersBeforeHide = mockThree.stats().renderCalls;
      visEvents.length = 0;
      env.setHidden(true);
      eq(stage.isVisible(), false, '分頁隱藏時 stage.isVisible() 為 false');
      assert.deepStrictEqual(visEvents, [false], '分頁隱藏觸發 onVisibilityChange(false)');
      stage.requestRender();
      stage.tick(0.016);
      env.win.stepFrames(3, 16);
      eq(mockThree.stats().renderCalls - rendersBeforeHide, 0, '分頁隱藏期間零渲染');

      // 分頁切回前景：自動恢復並補繪 1 次
      visEvents.length = 0;
      env.setHidden(false);
      eq(stage.isVisible(), true, '分頁切回前景 stage.isVisible() 為 true');
      assert.deepStrictEqual(visEvents, [true], '分頁切回前景觸發 onVisibilityChange(true)');
      env.win.stepFrames(1, 16);
      eq(mockThree.stats().renderCalls - rendersBeforeHide, 1, '分頁切回前景自動補繪 1 次');

      // (d) 無 IntersectionObserver 環境安全降級（預設視為 inViewport = true）
      const envNoIO = makeEnvMock({ disableIO: true });
      const rNoIO = envNoIO.doc.createElement('div');
      const cNoIO = envNoIO.doc.createElement('canvas');
      rNoIO.appendChild(cNoIO);
      const stNoIO = Kit.mount3DStage({
        root: rNoIO,
        canvas2D: cNoIO,
        state: {},
        window: envNoIO.win,
        document: envNoIO.doc,
        LabGLB,
        threeLoader: () => Promise.resolve(makeMockThreeLib().lib),
        buildScene: () => ({})
      });
      eq(await stNoIO.ready, true, '無 IntersectionObserver 環境仍正常啟動');
      eq(stNoIO.isVisible(), true, '無 IntersectionObserver 環境安全降級視為 inViewport = true');
      stNoIO.dispose();

      // (e) dispose 必須斷開 IntersectionObserver
      stage.dispose();
      eq(env.ioInstances()[0].disconnected, true, 'dispose 後確實呼叫 IntersectionObserver.disconnect()');
      eq(stage.isVisible(), false, 'dispose 後 stage.isVisible() 為 false');
    } finally {
      global.ResizeObserver = origRO;
    }
  }

  // 11. 【Day 3・中 2】測試寬 < 520px 浮標與舞台內所有非 KaTeX 文字設定全面 >= 12px
  {
    const origRO = global.ResizeObserver;
    global.ResizeObserver = undefined;
    try {
      const env = makeEnvMock({ lang: 'zh-Hant', width: 390 });
      const root = env.doc.createElement('div');
      const canvas2D = env.doc.createElement('canvas');
      root.appendChild(canvas2D);
      const mockThree = makeMockThreeLib();

      const stage = Kit.mount3DStage({
        root,
        canvas2D,
        state: { exploded: true, explodeK: 1 },
        window: env.win,
        document: env.doc,
        LabGLB,
        threeLoader: () => Promise.resolve(mockThree.lib),
        buildScene: () => ({
          update: () => false,
          getCallouts: () => [
            { id: 'f1', pos: [0, 1, 0], title: '密度換算：1 m^{3} = 1000 kg', sub: 'ΔU_{1} = mgh', color: '#7ef3df' }
          ]
        })
      });
      eq(await stage.ready, true, '390px 窄螢幕成功掛載');

      const cssEl = env.doc.getElementById('exam-explode-kit-css');
      ok(cssEl && cssEl.textContent, '已注入共用舞台樣式表');
      const css = cssEl.textContent;
      ok(css.includes('.exam-3d-hint{') && css.includes('calc(12px * var(--fs,1))') && !css.includes('11.5px'),
        '.exam-3d-hint 字級已調升為 12px（無 11.5px）');
      ok(css.includes('.exam-3d-badge{') && css.includes('width:24px;height:24px') && !css.includes('800 11px'),
        '.exam-3d-badge 已調升為 24x24px 與 12px 字級（無 11px）');
      ok(css.includes('.exam-3d-card sup,.exam-3d-card sub') && css.includes('.exam-3d-card-title sup,.exam-3d-card-title sub'),
        '卡片與標題內非 KaTeX 之 sup/sub 已明確鎖定 12px 字級');

      const wrapEl = root.children[0];
      const svgEl = wrapEl.children[0].children[1];
      const textNode = svgEl.children.find(n => n.tagName === 'TEXT');
      const circleNode = svgEl.children.find(n => n.tagName === 'CIRCLE');
      ok(textNode && Number(textNode.getAttribute('font-size')) >= 12, '窄版 SVG 圓章編號文字 font-size >= 12px');
      ok(circleNode && Number(circleNode.getAttribute('r')) >= 12, '窄版 SVG 圓章半徑 r >= 12px（直徑 24px）');

      const cardEl = wrapEl.children[1].children[0];
      ok(cardEl.innerHTML.includes('exam-3d-card-title') && cardEl.innerHTML.includes('<sup>3</sup>'),
        '卡片標題同時具備 exam-3d-card-title 並渲染 HTML <sup>');

      stage.dispose();
    } finally {
      global.ResizeObserver = origRO;
    }
  }

  // 12. 【Day 3・小 5】測試窄螢幕 (< 540px) 直式舞台比例與預設鏡頭自動拉近（0.78 倍及自訂 narrowPos/narrowFov）
  {
    const origRO = global.ResizeObserver;
    global.ResizeObserver = undefined;
    try {
      // (a) 未傳 narrowPos：預設在 <540px 將距離向量乘上 0.78 拉近，並套用 310px 直式舞台高
      const env = makeEnvMock({ width: 390 });
      const root = env.doc.createElement('div');
      const canvas2D = env.doc.createElement('canvas');
      root.appendChild(canvas2D);
      const mockThree = makeMockThreeLib();
      let camRef = null;

      const stage = Kit.mount3DStage({
        root,
        canvas2D,
        state: {},
        camera: { pos: [0, 3, 10], target: [0, 1, 0], fov: 36, minDistance: 9.5 },
        window: env.win,
        document: env.doc,
        LabGLB,
        threeLoader: () => Promise.resolve(mockThree.lib),
        buildScene: ctx => { camRef = ctx.camera; return { update: () => false }; }
      });
      eq(await stage.ready, true, '390px 窄版成功啟動');
      const stageBox = root.children[0].children[0];
      ok(stageBox.className.includes('exam-3d-canvas-wrap'), '舞台容器具備 .exam-3d-canvas-wrap 類別');
      eq(Kit.DEFAULT_NARROW_STAGE_H, 310, '窄版預設直式舞台高度為 310px');
      eq(Kit.DEFAULT_NARROW_DIST_SCALE, 0.78, '窄版預設鏡頭距離縮放比為 0.78');

      // target=[0,1,0], widePos=[0,3,10] -> delta=[0,2,10] -> narrowPos=[0, 1 + 2*0.78, 0 + 10*0.78] = [0, 2.56, 7.8]
      ok(Math.abs(camRef.position.y - 2.56) < 1e-6 && Math.abs(camRef.position.z - 7.8) < 1e-6,
        '390px 初始掛載自動將相機距離向量乘上 0.78 拉近（實得 y=' + camRef.position.y + ', z=' + camRef.position.z + '）');

      // 跨越斷點至寬版 680px：自動平滑還原至寬版距離 [0, 3, 10]
      env.setWidth(680);
      env.win.stepFrames(1, 16);
      ok(Math.abs(camRef.position.y - 3.0) < 1e-5 && Math.abs(camRef.position.z - 10.0) < 1e-5,
        '切換至 680px 寬版自動還原預設距離');

      // 再次縮回 390px 窄版：自動拉近回 [0, 2.56, 7.8]
      env.setWidth(390);
      env.win.stepFrames(1, 16);
      ok(Math.abs(camRef.position.y - 2.56) < 1e-5 && Math.abs(camRef.position.z - 7.8) < 1e-5,
        '縮回 390px 窄版再次自動拉近 0.78 倍');

      // 手動把相機移遠後按「重設視角」：窄版必須回到窄版拉近預設視角
      camRef.position.set(4, 9, 18);
      stage.resetView();
      ok(Math.abs(camRef.position.x - 0) < 1e-6 && Math.abs(camRef.position.y - 2.56) < 1e-6 && Math.abs(camRef.position.z - 7.8) < 1e-6,
        '窄版點擊重設視角精確回到拉近後預設視角');
      stage.dispose();

      // (b) 明確指定 camera.narrowPos / narrowFov / narrowCanvasHeight 時優先採用自訂值
      const envCustom = makeEnvMock({ width: 390 });
      const rCustom = envCustom.doc.createElement('div');
      const cCustom = envCustom.doc.createElement('canvas');
      rCustom.appendChild(cCustom);
      let camCustom = null;
      const stCustom = Kit.mount3DStage({
        root: rCustom,
        canvas2D: cCustom,
        state: {},
        narrowCanvasHeight: 336,
        camera: { pos: [0, 4, 12], narrowPos: [0.5, 2.2, 7.5], fov: 36, narrowFov: 40 },
        window: envCustom.win,
        document: envCustom.doc,
        LabGLB,
        threeLoader: () => Promise.resolve(makeMockThreeLib().lib),
        buildScene: ctx => { camCustom = ctx.camera; return { update: () => false }; }
      });
      eq(await stCustom.ready, true, '自訂 narrowPos 舞台啟動');
      const sbCustom = rCustom.children[0].children[0];
      eq(sbCustom.style.height, '336px', '套用自訂 narrowCanvasHeight 336px');
      eq(camCustom.fov, 40, '窄版套用自訂 narrowFov 40');
      ok(Math.abs(camCustom.position.x - 0.5) < 1e-6 && Math.abs(camCustom.position.z - 7.5) < 1e-6,
        '窄版優先採用自訂 camera.narrowPos');
      envCustom.setWidth(720);
      envCustom.win.stepFrames(1, 16);
      eq(sbCustom.style.height, '', '切回寬版清除自訂窄版高度');
      eq(camCustom.fov, 36, '切回寬版恢復預設 fov 36');
      ok(Math.abs(camCustom.position.x - 0) < 1e-6 && Math.abs(camCustom.position.z - 12) < 1e-6,
        '切回寬版恢復寬版 camera.pos');
      stCustom.dispose();
    } finally {
      global.ResizeObserver = origRO;
    }
  }

  // 13. 【Day 4】測試 mount2DStage：原地保留 canvas2D 與 pointer 事件、s.stage2dOverlay / stage2dWide 同步、2D 邏輯座標精準映射、三語 hint、不剝除按鈕文字與視區外 _snapToTarget 零 rAF
  {
    const origRO = global.ResizeObserver;
    global.ResizeObserver = undefined;
    try {
      let curWidth = 600;
      const env = makeEnvMock({ lang: 'zh-Hant', width: curWidth, search: '?q=24&webgl=0' });
      const details = env.doc.createElement('details');
      details.open = true;
      const root = env.doc.createElement('div');
      details.appendChild(root);

      const canvas2D = env.doc.createElement('canvas');
      canvas2D.className = 'exam-canvas';
      // 模擬寬版 600px 時 stageBox 高 340px，canvas2D (600 x 326.087) 在 flex 容器垂直置中 (top = 6.9565)；窄版 368px 時 canvas2D (368 x 200) top = 0
      canvas2D._rectFn = () => {
        if (curWidth >= 540) {
          const ch = curWidth * 250 / 460;
          return { left: 10, top: 20 + (340 - ch) / 2, width: curWidth, height: ch };
        }
        return { left: 10, top: 20, width: curWidth, height: curWidth * 250 / 460 };
      };

      let pointerClicks = 0;
      canvas2D.onpointerdown = () => { pointerClicks++; };
      const controls = env.doc.createElement('div');
      root.appendChild(canvas2D);
      root.appendChild(controls);

      const s = {};
      let canvasRedraws = 0;
      let layoutChanges = 0;
      const exp = Kit.bindExploder({
        s,
        btn: env.btn,
        root,
        id: 'q24-explode',
        labels: {
          off: ['拆解能階與光譜層', 'Explode energy levels', '拆解能级与光谱层'],
          on: ['組回能階圖表', 'Reassemble level chart', '组回能级图表']
        },
        render: () => {
          canvasRedraws++;
          if (stage2d) stage2d.requestRender();
        },
        window: env.win,
        document: env.doc
      });

      const stage2d = Kit.mount2DStage({
        root,
        canvas2D,
        controls,
        state: s,
        id: 'q24-2d',
        logicalWidth: 460,
        logicalHeight: 250,
        explodeBtn: exp,
        hint: ['點擊能階線讓電子躍遷', 'Click a level line to jump', '点击能级线让电子跃迁'],
        window: env.win,
        document: env.doc,
        onLayoutChange: () => { layoutChanges++; canvasRedraws++; },
        getCallouts: ({ ez }) => [
          { id: 'lv1', pos: [131, 226], title: '基態 n = 1', formula: 'E_1 = -13.6\\text{ eV}', sub: 'ΔE_{1} = 0', color: '#7ef3df', onlyExploded: false },
          { id: 'lv3', pos: [200, 99], title: '激發態 n = 3（不穩定）', formula: 'E_3 = -1.51\\text{ eV}', color: '#ffd97d', highlight: true, onlyExploded: true }
        ]
      });
      // 讓 stageBox 的模擬矩形與 canvas2D 對齊同一基準原點 (left:10, top:20)
      const wrapEl = root.children[0];
      const stageBox = wrapEl.children[0];
      stageBox._rectFn = () => (curWidth >= 540
        ? { left: 10, top: 20, width: curWidth, height: 340 }
        : { left: 10, top: 20, width: curWidth, height: (curWidth * 250 / 460) + 26 });
      stage2d.syncCallouts();

      eq(await stage2d.ready, true, 'mount2DStage 同步就緒回傳 true');
      eq(stage2d.isWebGL(), false, 'mount2DStage 不啟用 WebGL');
      eq(stage2d.is2DStage(), true, 'is2DStage() 為 true');
      eq(stage2d.isWide(), true, '600px 判定為寬版');
      eq(s.stage2dOverlay, true, '自動設定 s.stage2dOverlay = true');
      eq(s.stage2dWide, true, '寬版自動設定 s.stage2dWide = true');
      ok(wrapEl.className.includes('exam-3d-wrap') && wrapEl.className.includes('exam-2d-mode'), '外層容器掛上 .exam-3d-wrap.exam-2d-mode');

      // 驗證原 canvas2D 節點被原地移入 stageBox，點擊事件 100% 保留，且 resetBtn 隱藏、hint 顯示
      eq(stageBox.children[0], canvas2D, '原 canvas2D 節點被直接移入 stageBox 第一子節點');
      canvas2D.onpointerdown();
      eq(pointerClicks, 1, '原 canvas2D 上的 onpointerdown 事件 100% 保留未遺失');
      const svgEl = stageBox.children[1];
      const resetBtn = stageBox.children[2];
      const hintEl = stageBox.children[3];
      eq(resetBtn.hidden, true, '2D 舞台隱藏重設視角按鈕');
      eq(hintEl.hidden, false, '有傳入 hint 時顯示操作提示');
      eq(hintEl.textContent, '點擊能階線讓電子躍遷', '繁中 hint 正確');
      eq(exp.button.textContent, '拆解能階與光譜層', '?webgl=0 下亦完整保留 2D 題按鈕原文字');

      // 驗證寬版 2D 邏輯座標 (131, 226) -> SVG 錨點像素映射精準度
      // cw = 600, ch = 600*250/460 = 326.086956, offLeft = 0, offTop = (340 - ch)/2 = 6.95652
      // sc = 600 / 460 = 1.3043478, sx = 131 * sc = 170.9, sy = offTop + 226 * sc = 6.95652 + 294.7826 = 301.7
      const c0 = svgEl.children.find(n => n.tagName === 'CIRCLE');
      const poly0 = svgEl.children.find(n => n.tagName === 'POLYLINE');
      ok(c0 && poly0, '寬版繪製 SVG 錨點圓點與折線引線');
      ok(Math.abs(parseFloat(c0.getAttribute('cx')) - (131 * 600 / 460)) < 0.15, '寬版 SVG 錨點 cx 零誤差對齊邏輯 X');
      const expectedWideSy = (340 - (600 * 250 / 460)) / 2 + 226 * (600 / 460);
      ok(Math.abs(parseFloat(c0.getAttribute('cy')) - expectedWideSy) < 0.15, '寬版 SVG 錨點 cy 零誤差納入 flex 垂直置中偏移');

      // 點擊拆解緩動：驗證單一 rAF 同步推進 2D 畫布重繪與浮標，到位後 0 rAF
      const redrawBefore = canvasRedraws;
      exp.button.click();
      eq(env.activeRafCount(), 1, '點擊拆解只啟動單一 rAF');
      env.win.stepFrames(25, 45);
      eq(s.explodeK, 1, '緩動完成抵達 explodeK = 1');
      eq(env.activeRafCount(), 0, '緩動結束後自動停在 0 rAF');
      ok(canvasRedraws > redrawBefore + 2, '緩動期間同步觸發 2D 畫布逐幀重繪');
      const cardsBox = wrapEl.children[1];
      eq(cardsBox.children.length, 2, '拆解後顯示全部 2 張 KaTeX 浮標卡');
      ok(cardsBox.children[0].innerHTML.includes('class="katex"') && cardsBox.children[0].innerHTML.includes('<sub>1</sub>'),
        '2D 舞台卡片同時渲染銳利 KaTeX 公式與 >=12px 安全上下標');

      // 切換至窄螢幕 368px (< 540px)：自動更新 s.stage2dWide = false、觸發 onLayoutChange、繪製 12px 圓章
      const layoutBefore = layoutChanges;
      curWidth = 368;
      env.setWidth(368);
      env.win.stepFrames(1, 16);
      eq(stage2d.isWide(), false, '368px 切換為窄版');
      eq(s.stage2dWide, false, '窄版同步更新 s.stage2dWide = false');
      eq(wrapEl.getAttribute('data-narrow'), '1', '窄版掛上 data-narrow="1"');
      ok(layoutChanges > layoutBefore, '跨越寬窄斷點時呼叫 onLayoutChange 讓題目重繪滿寬 2D 畫布');
      const narrowText = svgEl.children.find(n => n.tagName === 'TEXT' && n.textContent === '2');
      ok(narrowText && Number(narrowText.getAttribute('font-size')) >= 12, '窄版 2D 舞台繪製 >=12px 圓章編號');
      // 驗證窄版邏輯座標 (200, 99) -> sx = 200 * (368/460) = 160.0, sy = 99 * (368/460) + 4.2 = 79.2 + 4.2 = 83.4
      ok(Math.abs(parseFloat(narrowText.getAttribute('x')) - 160.0) < 0.15, '窄版圓章 X 座標精確映射');
      ok(Math.abs(parseFloat(narrowText.getAttribute('y')) - (79.2 + 4.2)) < 0.15, '窄版圓章 Y 座標精確映射');

      // 三語切換同步更新 hint 與按鈕
      env.setLang('en');
      env.win.stepFrames(1, 16);
      eq(hintEl.textContent, 'Click a level line to jump', '切英文更新 hint');
      env.setLang('zh-Hans');
      env.win.stepFrames(1, 16);
      eq(hintEl.textContent, '点击能级线让电子跃迁', '切簡體更新 hint');

      // 視區外切換拆解：必須透過 _snapToTarget 一步到位且 0 rAF，捲回視區後自動補繪
      env.setInViewport(false);
      eq(stage2d.isVisible(), false, '捲出視區後 stage2d.isVisible() 為 false');
      const rOut0 = stage2d._stats().renders;
      exp.button.click(); // 組回 (exploded -> false)
      eq(s.exploded, false, '視區外點擊組回狀態更新');
      eq(s.explodeK, 0, '視區外透過 _snapToTarget() 一步到位歸零');
      eq(env.activeRafCount(), 0, '視區外點擊絕不排入 rAF');
      eq(stage2d._stats().renders - rOut0, 0, '視區外 0 次 DOM/SVG 重繪');
      eq(stage2d._stats().dirtyWhenHidden, true, '標記 dirtyWhenHidden = true');

      env.setInViewport(true);
      env.win.stepFrames(1, 16);
      eq(stage2d.isVisible(), true, '捲回視區恢復可見');
      eq(stage2d._stats().renders - rOut0, 1, '捲回視區自動補繪 1 次');
      eq(cardsBox.children.length, 1, '補繪後已收起 onlyExploded 卡片');

      // 驗證未傳 hint 時隱藏 hintEl，且 auditQuestionSource 認可 ExamExplodeKit.mount2DStage
      const rNoHint = env.doc.createElement('div');
      const cNoHint = env.doc.createElement('canvas');
      rNoHint.appendChild(cNoHint);
      const stNoHint = Kit.mount2DStage({ root: rNoHint, canvas2D: cNoHint, state: {}, window: env.win, document: env.doc });
      eq(rNoHint.children[0].children[0].children[3].hidden, true, '未傳 hint 時自動隱藏 hintEl');
      stNoHint.dispose();

      eq(Kit.auditQuestionSource('function init(){ const exploded=false; ExamExplodeKit.mount2DStage({root,canvas2D}); }').ok, true,
        'auditQuestionSource 認可 ExamExplodeKit.mount2DStage 為合法拆解綁定');

      stage2d.dispose();
      exp.dispose();
    } finally {
      global.ResizeObserver = origRO;
    }
  }

  console.log(`✓ 學測真 3D／2D 銳利浮標舞台、視區停幀、窄版 >=12px 與拉近鏡頭套件 ${checks} 項通過`);
}

main().catch(err => { console.error(err); process.exit(1); });
