// 三年度（113／114／115）物理學測共用分層拆解與三語引線底座套件單元測試
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const Kit = require('../js/exam/exam-explode-kit.js');

function makeCanvasContextMock() {
  const ops = [];
  let curFont = '600 13.2px sans-serif';
  const parsePx = f => {
    const m = String(f).match(/([\d.]+)px/);
    return m ? parseFloat(m[1]) : 13.2;
  };
  return {
    ops,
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

function makeEnvMock(opts = {}) {
  let lang = opts.lang || 'zh-Hant';
  let reduced = !!opts.reduced;
  let rafSeq = 0;
  const rafs = new Map();
  const listeners = new Map();

  const win = {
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

  const doc = {
    hidden: false,
    addEventListener(t, fn) { win.addEventListener('doc:' + t, fn); },
    removeEventListener(t, fn) { win.removeEventListener('doc:' + t, fn); }
  };

  function makeBtnFactory() {
    return (name, click) => {
      const attrs = {};
      const b = {
        id: '',
        type: 'button',
        textContent: name,
        style: {},
        setAttribute(k, v) { attrs[k] = String(v); },
        getAttribute(k) { return Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null; },
        click() { click(b); }
      };
      return b;
    };
  }

  return {
    win,
    doc,
    btn: makeBtnFactory(),
    setLang(l) { lang = l; win.dispatch('lab:langchange'); },
    setReduced(r) { reduced = !!r; },
    activeRafCount: () => rafs.size,
    listenerCount: type => (listeners.get(type) ? listeners.get(type).size : 0)
  };
}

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

  // 點擊拆解：啟動按需動畫，中途折返，再走完至 1 後自動停幀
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

  // 切換為英文與簡中：驗證 lab:langchange 即時更新按鈕文字並重繪
  const beforeLangRenders = renderCalls;
  env.setLang('en');
  eq(exp.button.textContent, 'Reassemble', '切換英文即時更新組回文字');
  ok(renderCalls > beforeLangRenders, '切換語言觸發畫布重繪');

  env.setLang('zh-Hans');
  eq(exp.button.textContent, '组回原状', '切換簡體即時更新組回文字');

  // 點擊組回
  exp.button.click();
  eq(exp.button.getAttribute('aria-pressed'), 'false', '組回後 aria-pressed="false"');
  eq(exp.button.textContent, '拆解内部构造', '簡體未拆解文字正確');
  env.win.stepFrames(25, 60);
  eq(s.explodeK, 0, '組回完成精確歸零');
  eq(env.activeRafCount(), 0, '組回後自動停止 rAF');

  exp.dispose();
  eq(env.listenerCount('lab:langchange'), 0, 'dispose 後移除語言監聽');
}

// 3. prefers-reduced-motion: reduce 必須一步到位且零 rAF
{
  const env = makeEnvMock({ lang: 'en', reduced: true });
  const s = {};
  const exp = Kit.bindExploder({
    s,
    btn: env.btn,
    render() {},
    window: env.win,
    document: env.doc
  });
  exp.button.click();
  eq(s.exploded, true, '減動模式點擊切換為拆解');
  eq(s.explodeK, 1, '減動模式立即一步到位 explodeK = 1');
  eq(env.activeRafCount(), 0, '減動模式不啟動 rAF');
  exp.button.click();
  eq(s.explodeK, 0, '減動模式組回立即歸零');
  exp.dispose();
}

// 4. 外部自帶 tick 迴圈呼叫 step(dt) 模式相容性（如 114-Q27 模式）
{
  const env = makeEnvMock({ lang: 'zh-Hant', reduced: false });
  const s = {};
  const exp = Kit.bindExploder({
    s,
    btn: env.btn,
    autoLoop: false,
    duration: 0.5,
    render() {},
    window: env.win,
    document: env.doc
  });
  exp.button.click();
  eq(env.activeRafCount(), 0, 'autoLoop:false 不排內建 rAF');
  for (let i = 0; i < 12; i++) exp.step(0.05);
  eq(s.explodeK, 1, '外部 step(dt) 推進抵達 1');
  exp.dispose();
}

// 5. drawCalloutRows：真上下標解析與 460px 右緣防溢字自動縮放保護
{
  const g = makeCanvasContextMock();
  const rows = [
    [40, 140, '#f3f9fa', '1. 近地衛星軌道 r_{1} = R + h'],
    [90, 130, '#ffd97d', '2. Gravitational force F = GMm / r^{2} links the satellite toward Earth center', { highlight: true }],
    [145, 135, '#7ef3df', '3. Ultra-long English technical explanation that would definitely exceed two hundred and forty pixels if not scaled or safely truncated at minimum font size']
  ];
  // 即使呼叫端誤傳過寬的 bw: 320，也必須被自動夾限在 460 - 6 = 454 px 以內
  const metrics = Kit.drawCalloutRows(g, rows, 1, { bx: 212, bw: 320, padX: 9 });
  eq(metrics.length, 3, '繪製 3 列引線資訊卡');
  for (const m of metrics) {
    ok(m.boxRight <= 454, '卡片右緣不可超出 460px 畫布安全邊界（實測 ' + m.boxRight + '）');
    ok(m.textRight <= m.boxRight - 8.5, '文字右緣不可溢出卡片內距（文字 ' + m.textRight + ' vs 卡右 ' + m.boxRight + '）');
    ok(m.fontSize >= 10.5, '縮放字級不可小於最小可讀字級 10.5px（實測 ' + m.fontSize + '）');
  }
  ok(metrics[1].fontSize < metrics[0].fontSize, '長英文列自動微縮字級以完整塞入卡片');
  ok(metrics[2].truncated === true, '超極端長字串在 10.5px 下安全截斷補省略號而不破版');

  // ez = 0 時不應繪製任何文字
  const gEmpty = makeCanvasContextMock();
  const emptyMetrics = Kit.drawCalloutRows(gEmpty, rows, 0);
  eq(emptyMetrics.length, 0, 'ez=0 未拆解時零繪製');
}

// 6. 靜態品質檢查器 auditQuestionSource 與套件自身相容性
{
  const kitSrc = fs.readFileSync(path.join(ROOT, 'js/exam/exam-explode-kit.js'), 'utf8');
  const q27Src = fs.readFileSync(path.join(ROOT, 'js/exam/114/q27.js'), 'utf8');
  eq(Kit.auditQuestionSource(kitSrc).ok, true, 'exam-explode-kit.js 自身無禁用字元與後顧正規式');
  eq(Kit.auditQuestionSource(q27Src).ok, true, '標竿 114/q27.js 通過靜態檢查');
  ok(!/\?\./.test(kitSrc) && !/\?\?/.test(kitSrc), 'exam-explode-kit.js 嚴守純 ES2019 語法（無 ?. 與 ??）');

  const badRegex = Kit.auditQuestionSource('const a = "a.b".split(/(?<=\\.)/);');
  eq(badRegex.ok, false, '攔截後顧正規式');
  const badSup = Kit.auditQuestionSource('const s = "10\u2074 m/s\u00b2";');
  eq(badSup.ok, false, '攔截禁用 Unicode 上下標字元');
  const badBtn = Kit.auditQuestionSource('let exploded = false; btn("Explode", () => { exploded = !exploded; });');
  eq(badBtn.ok, false, '攔截漏寫 aria-pressed 的拆解切換鈕');
}

// 7. 驗證三年度學測頁面（exam-113/114/115.html）正確掛載順序，且未改動其他頁面
for (const yr of ['113', '114', '115']) {
  const html = fs.readFileSync(path.join(ROOT, `exam-${yr}.html`), 'utf8');
  const idxScene = html.indexOf('js/exam/114-scene.js');
  const idxKit = html.indexOf('js/exam/exam-explode-kit.js');
  const idxQ = html.indexOf(`js/exam/${yr}/q`);
  ok(idxScene > 0 && idxKit > idxScene && idxQ > idxKit, `exam-${yr}.html 已在 114-scene.js 之後、單題腳本之前載入 exam-explode-kit.js`);
}

console.log(`✓ 學測分層拆解與三語引線底座套件 ${checks} 項通過`);
