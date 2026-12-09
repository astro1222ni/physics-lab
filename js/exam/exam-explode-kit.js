/*
 * exam-explode-kit.js — 三年度（113／114／115）物理學測互動詳解共用「真 3D 旋轉拆解舞台、HTML+KaTeX 銳利浮標與 2D 分層引線」底座套件
 *
 * 核心能力（純 ES2019 相容語法，無正負向後顧正規式與禁用 Unicode 上下標字元）：
 *   1. ExamExplodeKit.bindExploder({ s, btn, T, render, root, id, labels, duration, autoLoop, onToggle })
 *      - 建立 >= 44x44 px 無障礙雙態按鈕（aria-pressed，支援繁／簡／英三語即時同步與 prefers-reduced-motion）
 *      - 當環境為 ?webgl=0 或退回 2D 時，自動剝除三語按鈕標籤中的「3D」字樣並維持語系切換一致
 *   2. ExamExplodeKit.mount3DStage(cfg)
 *      - 於 <details id="experiment"> 展開時按需載入 Three.js r160、OrbitControls、LabGLB 模型與 PMREM 攝影棚環境光（首屏零負擔，100% 守住錄影契約）
 *      - 單幀防重複繪圖鎖（Single-frame render coalescing）：統一收斂外部 tick／requestRender／OrbitControls／拆解緩動至單一 rAF，保證每幀最多 1 次 renderer.render，且場景靜止時 0 次 render
 *      - 視區外與隱藏分頁自動停幀（IntersectionObserver + visibilitychange + details 收合）：提供 stage.isVisible() 與 onVisibilityChange(visible)，不可見期間標記 dirtyWhenHidden 零渲染，重回可見時自動補繪
 *      - 雙重無縫退路：?webgl=0 或無 WebGL 時退回原 2D 畫布並自動剝除按鈕 3D 字樣；?glb=0 或模型逾時時傳入 isFallback:true 走程序幾何體
 *      - 3D 座標即時投影 HTML + KaTeX 銳利浮標疊層（寬螢幕 >=540px 偏左＋右側磨砂卡與 SVG 引線；窄螢幕 <540px 直式高舞台 310px、預設鏡頭自動拉近 0.78 倍，且圓章／提示／上下標字級全面 >=12px）
 *   3. ExamExplodeKit.mount2DStage(cfg)
 *      - 專供 2D_CHART 精準量測圖表題共用 HTML + KaTeX >=12px 銳利浮標卡片與 SVG 引線（零 WebGL）
 *      - 原地移入既有 canvas2D 100% 保留 114-scene.js 綁定之 pointer 點擊／拖曳事件與 ResizeObserver
 *      - 自動維護 state.stage2dOverlay 與 state.stage2dWide，精準將 2D 邏輯座標映射至 SVG 像素錨點，內建視區外零 rAF 保護
 *   4. ExamExplodeKit.drawCalloutRows(g, rows, ez, opts)
 *      - 供舊式純畫布引線退路使用；當畫布實際顯示寬度 < 500px 時自動切換「單行精簡大字模式」（邏輯字級 >=16px，390px 螢幕實高 >=12px）
 *   5. ExamExplodeKit.auditQuestionSource(codeStr)
 */
(function () {
  'use strict';

  var CANVAS_W = 460;
  var DEFAULT_DURATION = 0.56;
  var WIDE_BREAKPOINT = 540;
  var DEFAULT_WIDE_STAGE_H = 302;
  var DEFAULT_NARROW_STAGE_H = 310;
  var DEFAULT_NARROW_DIST_SCALE = 0.78;
  var DEFAULT_NARROW_EXPLODED_DIST_SCALE = 0.92;
  var STYLE_ID = 'exam-explode-kit-css';
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var FORBIDDEN_SUPSUB_RE = /[\u00b2\u00b3\u00b9\u2070-\u209f\u20d7]/;
  var LOOKBEHIND_RE = new RegExp('\\(\\?' + '<[=!]');

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeInOutCubic(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function isReducedMotion(winObj) {
    var w = winObj || (typeof window !== 'undefined' ? window : null);
    try {
      return !!(w && w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) {
      return false;
    }
  }

  function shouldDisableWebGL(winObj, opts) {
    if (opts && opts.force2DFallback) return true;
    var w = winObj || (typeof window !== 'undefined' ? window : null);
    if (!w) return true;
    if (w.__LAB_DISABLE_WEBGL) return true;
    try {
      var q = (w.location && w.location.search) || '';
      if (/[?&]webgl=0(?:&|$)/.test(q)) return true;
    } catch (e) { /* 忽略 */ }
    return false;
  }

  function isExplicitQueryWebGL0(winObj, opts) {
    if (opts && opts.force2DFallback) return true;
    var w = winObj || (typeof window !== 'undefined' ? window : null);
    if (!w) return false;
    if (w.__LAB_DISABLE_WEBGL) return true;
    try {
      var q = (w.location && w.location.search) || '';
      if (/[?&]webgl=0(?:&|$)/.test(q)) return true;
    } catch (e) { /* 忽略 */ }
    return false;
  }

  /**
   * 乾淨剝除繁／簡／英按鈕字串中的「3D」字樣並規整空白（純 ES2019，無後顧正規式）
   * 例：「組回 3D 軌道全景」→「組回軌道全景」、「Reassemble 3D iceberg」→「Reassemble iceberg」、「组回 3D 冰山尺度」→「组回冰山尺度」
   */
  function strip3DText(raw) {
    var s = String(raw == null ? '' : raw);
    if (!/3d/i.test(s)) return s;
    s = s.replace(/\s*[\(\uff08]\s*3d\s*[\)\uff09]/gi, '');
    s = s.replace(/([^\x00-\x7f])\s*3d\s*([^\x00-\x7f])/gi, '$1$2');
    s = s.replace(/^\s*3d\s*([^\x00-\x7f])/gi, '$1');
    s = s.replace(/([^\x00-\x7f])\s*3d\s*$/gi, '$1');
    s = s.replace(/\b3d\b/gi, '');
    s = s.replace(/\s{2,}/g, ' ').trim();
    return s;
  }

  function strip3DPair(pair) {
    if (!Array.isArray(pair)) return strip3DText(pair);
    var out = [];
    for (var i = 0; i < pair.length; i++) {
      out.push(pair[i] == null ? pair[i] : strip3DText(pair[i]));
    }
    return out;
  }

  function resolveLang(winObj) {
    var w = winObj || (typeof window !== 'undefined' ? window : null);
    if (w && w.LabSettings && typeof w.LabSettings.lang === 'string') return w.LabSettings.lang;
    return 'zh-Hant';
  }

  function makeTranslator(customT, winObj) {
    if (typeof customT === 'function') return customT;
    var w = winObj || (typeof window !== 'undefined' ? window : null);
    return function (zh, en, hans) {
      var lang = resolveLang(w);
      if (lang === 'en') return en != null ? en : zh;
      if (lang === 'zh-Hans' && hans != null) return hans;
      if (w && w.LabSettings && typeof w.LabSettings.t === 'function') {
        return w.LabSettings.t(zh, en != null ? en : zh);
      }
      return zh;
    };
  }

  function pickLabelPair(pair, tr, winObj) {
    if (!Array.isArray(pair)) return String(pair || '');
    var lang = resolveLang(winObj);
    if (lang === 'zh-Hans' && pair.length >= 3 && pair[2]) return pair[2];
    return tr(pair[0] || '', pair[1] != null ? pair[1] : (pair[0] || ''), pair[2]);
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /** 將簡易 ^{...}／_{...} 字串轉為安全 HTML 上下標（供無 KaTeX 環境退路） */
  function sciToSafeHtml(s) {
    var runs = parseSciRuns(s);
    var out = '';
    for (var i = 0; i < runs.length; i++) {
      var seg = escapeHtml(runs[i][0]);
      var k = runs[i][1];
      if (k < 0) out += '<sup>' + seg + '</sup>';
      else if (k > 0) out += '<sub>' + seg + '</sub>';
      else out += seg;
    }
    return out;
  }

  function injectStageStyles(docObj) {
    var d = docObj || (typeof document !== 'undefined' ? document : null);
    if (!d || !d.head || typeof d.createElement !== 'function') return;
    if (typeof d.getElementById === 'function' && d.getElementById(STYLE_ID)) return;
    var st = d.createElement('style');
    st.id = STYLE_ID;
    st.textContent = [
      '.experiment-body>.exam-3d-wrap{grid-row:span 2;min-width:0;width:100%;max-width:100%;box-sizing:border-box;border-radius:11px;border:1px solid rgba(126,243,223,0.22);background:radial-gradient(120% 95% at 36% 14%,#112a3d 0%,#071521 58%,#040b12 100%);overflow:hidden;position:relative;color:#f3f9fa}',
      '.experiment-body>.exam-3d-wrap[hidden]{display:none!important}',
      '@media(max-width:800px){.experiment-body>.exam-3d-wrap{grid-row:auto}}',
      '@media(min-width:1024px) and (min-height:601px){.experiment-body>.exam-3d-wrap{grid-row:auto}}',
      '.exam-3d-stage,.exam-3d-canvas-wrap{position:relative;width:100%;height:' + DEFAULT_WIDE_STAGE_H + 'px;overflow:hidden;user-select:none;-webkit-user-select:none}',
      '.exam-3d-wrap[data-narrow="1"] .exam-3d-stage,.exam-3d-wrap[data-narrow="1"] .exam-3d-canvas-wrap{height:' + DEFAULT_NARROW_STAGE_H + 'px}',
      '.exam-3d-stage canvas.exam-3d-canvas{grid-row:auto!important;touch-action:none!important;display:block;width:100%!important;height:100%!important;aspect-ratio:auto!important;border-radius:0;cursor:grab}',
      '.exam-3d-stage canvas.exam-3d-canvas:active{cursor:grabbing}',
      '.exam-3d-svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;overflow:hidden}',
      '.exam-3d-reset{position:absolute;top:8px;left:8px;z-index:4;min-width:44px;min-height:44px;padding:4px 11px;border-radius:9px;border:1px solid rgba(148,195,214,0.36);background:rgba(8,22,34,0.82);color:#e2f3f8;font:700 calc(12.5px * var(--fs,1))/1.1 system-ui,-apple-system,sans-serif;display:inline-flex;align-items:center;justify-content:center;gap:5px;cursor:pointer;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}',
      '.exam-3d-reset:hover{border-color:#7ef3df;color:#7ef3df}',
      '.exam-3d-reset svg{width:14px;height:14px;flex:none}',
      '.exam-3d-reset[hidden],.exam-3d-hint[hidden]{display:none!important}',
      '.exam-3d-hint{position:absolute;left:8px;bottom:8px;z-index:3;pointer-events:none;font:500 calc(12px * var(--fs,1))/1.28 system-ui,-apple-system,sans-serif;color:rgba(214,236,244,0.84);background:rgba(5,14,22,0.74);padding:3px 8px;border-radius:6px;border:1px solid rgba(126,243,223,0.14);max-width:calc(100% - 16px)}',
      '.exam-2d-mode .exam-3d-stage,.exam-2d-mode .exam-3d-canvas-wrap{height:auto;min-height:316px;display:flex;align-items:center;justify-content:center}',
      '.exam-2d-mode[data-narrow="1"] .exam-3d-stage,.exam-2d-mode[data-narrow="1"] .exam-3d-canvas-wrap{height:auto;min-height:0;display:block}',
      '.exam-2d-mode .exam-3d-stage>canvas{grid-row:auto!important;display:block;width:100%!important;height:auto!important;aspect-ratio:460/250;border-radius:0;flex:0 0 100%;margin:0}',
      '.exam-2d-mode[data-narrow="1"] .exam-3d-hint{position:static;display:block;max-width:none;margin:0;padding:5px 10px;border:0;border-top:1px solid rgba(126,243,223,0.14);border-radius:0;background:rgba(6,16,26,0.92)}',
      '.exam-3d-cards{position:absolute;top:8px;right:10px;bottom:8px;width:min(43%,246px);z-index:3;display:flex;flex-direction:column;justify-content:center;gap:5px;pointer-events:none;box-sizing:border-box}',
      '.exam-3d-cards[data-empty="1"]{display:none}',
      '.exam-3d-wrap[data-narrow="1"] .exam-3d-cards{position:static;width:auto;padding:8px 10px 10px;display:grid;grid-template-columns:minmax(0,1fr);gap:5px;background:rgba(5,14,23,0.94);border-top:1px solid rgba(126,243,223,0.16);pointer-events:auto}',
      '.exam-3d-wrap[data-narrow="1"] .exam-3d-cards[data-empty="1"]{display:none}',
      '.exam-3d-card{background:rgba(8,22,34,0.9);border:1px solid rgba(148,195,214,0.32);border-left:3px solid var(--c-col,#7ef3df);border-radius:8px;padding:5px 9px;box-shadow:0 4px 12px rgba(0,0,0,0.32);box-sizing:border-box;min-width:0;overflow:hidden}',
      '.exam-3d-card[data-hi="1"]{background:rgba(12,42,56,0.95);border-color:var(--c-col,#7ef3df);box-shadow:0 4px 14px rgba(0,0,0,0.42)}',
      '.exam-3d-title,.exam-3d-card-title{display:flex;align-items:center;gap:6px;font:750 calc(13px * var(--fs,1))/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--c-col,#f3f9fa);min-width:0;overflow-wrap:anywhere}',
      '.exam-3d-card sup,.exam-3d-card sub,.exam-3d-title sup,.exam-3d-title sub,.exam-3d-card-title sup,.exam-3d-card-title sub{font-size:calc(12px * var(--fs,1));line-height:1}',
      '.exam-3d-badge{flex:none;display:none;width:24px;height:24px;border-radius:50%;background:rgba(8,22,34,0.95);border:1.5px solid var(--c-col,#7ef3df);color:#ffffff;font:800 calc(12px * var(--fs,1))/1 system-ui,sans-serif;align-items:center;justify-content:center}',
      '.exam-3d-wrap[data-narrow="1"] .exam-3d-badge{display:inline-flex}',
      '.exam-3d-sub{margin-top:2px;font:500 calc(12px * var(--fs,1))/1.36 system-ui,-apple-system,"Segoe UI",sans-serif;color:#dceef5;min-width:0;overflow-wrap:anywhere}',
      '.exam-3d-sub .katex{font-size:1.02em}'
    ].join('');
    d.head.appendChild(st);
  }

  /**
   * 綁定一鍵分層拆解按鈕與緩動狀態控制器
   */
  function bindExploder(cfg) {
    var o = cfg || {};
    var win = o.window || (typeof window !== 'undefined' ? window : null);
    var doc = o.document || (typeof document !== 'undefined' ? document : null);
    var s = o.s || {};
    var tr = makeTranslator(o.T, win);
    var render = typeof o.render === 'function' ? o.render : function () {};
    var duration = o.duration > 0 ? o.duration : DEFAULT_DURATION;
    var labels = o.labels || {};
    var rawOff = labels.off || ['拆解內部構造', 'Explode layers', '拆解内部构造'];
    var rawOn = labels.on || ['組回原狀', 'Reassemble', '组回原状'];
    var offPair = Array.isArray(rawOff) ? rawOff.slice() : rawOff;
    var onPair = Array.isArray(rawOn) ? rawOn.slice() : rawOn;
    var stripped2D = false;

    // 若網址已明確帶 ?webgl=0 或 __LAB_DISABLE_WEBGL，建立當下直接剝除 3D 字樣
    if (isExplicitQueryWebGL0(win, o)) {
      offPair = strip3DPair(offPair);
      onPair = strip3DPair(onPair);
      stripped2D = true;
    }

    if (typeof s.exploded !== 'boolean') s.exploded = !!o.initialExploded;
    var rawK = s.exploded ? 1 : (typeof s.explodeK === 'number' ? clamp(s.explodeK, 0, 1) : 0);
    s.explodeK = rawK;

    var rafId = 0;
    var prevTs = null;
    var disposed = false;
    var baseAutoLoop = o.autoLoop !== false;
    var externalDriven = false;
    var listeners = [];
    var reqFrame = (win && typeof win.requestAnimationFrame === 'function')
      ? win.requestAnimationFrame.bind(win)
      : (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null);
    var cancelFrame = (win && typeof win.cancelAnimationFrame === 'function')
      ? win.cancelAnimationFrame.bind(win)
      : (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame : null);

    function labelFor(isOn) {
      var p = isOn ? onPair : offPair;
      var txt = pickLabelPair(p, tr, win);
      return stripped2D ? strip3DText(txt) : txt;
    }

    function notifyStep() {
      for (var i = 0; i < listeners.length; i++) {
        try { listeners[i](s.explodeK, s.exploded); } catch (e) { /* 忽略 */ }
      }
    }

    function stopAnim() {
      if (rafId && cancelFrame) cancelFrame(rafId);
      rafId = 0;
      prevTs = null;
    }

    function isContainerPaused() {
      if (doc && doc.hidden) return true;
      if (o.root && typeof o.root.closest === 'function') {
        var det = o.root.closest('details');
        if (det && !det.open) return true;
      }
      return false;
    }

    function step(dt) {
      var tgt = s.exploded ? 1 : 0;
      if (isReducedMotion(win)) {
        var changedRed = rawK !== tgt || s.explodeK !== tgt;
        rawK = tgt;
        s.explodeK = tgt;
        if (changedRed) notifyStep();
        return false;
      }
      var safeDt = isFinite(dt) && dt > 0 ? Math.min(0.1, dt) : 0;
      if (Math.abs(rawK - tgt) <= 1e-4) {
        var snapped = rawK !== tgt || s.explodeK !== tgt;
        rawK = tgt;
        s.explodeK = tgt;
        if (snapped) notifyStep();
        return false;
      }
      if (safeDt > 0) {
        rawK = clamp(rawK + (tgt > rawK ? 1 : -1) * (safeDt / duration), 0, 1);
        s.explodeK = Math.abs(rawK - tgt) <= 1e-4 ? tgt : easeInOutCubic(rawK);
        notifyStep();
      }
      return Math.abs(rawK - tgt) > 1e-4;
    }

    function tickAuto(now) {
      rafId = 0;
      if (disposed || externalDriven) {
        prevTs = null;
        return;
      }
      if (isContainerPaused()) {
        prevTs = null;
        return;
      }
      var dt = prevTs === null ? (1 / 60) : Math.min(0.1, Math.max(0, (now - prevTs) / 1000));
      prevTs = now;
      var moving = step(dt);
      render();
      if (moving && reqFrame && !disposed && !externalDriven) {
        rafId = reqFrame(tickAuto);
      } else {
        prevTs = null;
      }
    }

    function ensureAutoLoop() {
      if (!baseAutoLoop || externalDriven || disposed || !reqFrame) return;
      var tgt = s.exploded ? 1 : 0;
      if (Math.abs(rawK - tgt) <= 1e-4) return;
      if (!rafId) {
        prevTs = null;
        rafId = reqFrame(tickAuto);
      }
    }

    var button = null;
    function syncButtonText() {
      if (!button) return;
      button.textContent = labelFor(!!s.exploded);
      button.setAttribute('aria-pressed', String(!!s.exploded));
    }

    function strip3DLabels() {
      stripped2D = true;
      offPair = strip3DPair(offPair);
      onPair = strip3DPair(onPair);
      syncButtonText();
    }

    function setExploded(next, immediate) {
      if (disposed) return;
      s.exploded = !!next;
      syncButtonText();
      if (immediate || isReducedMotion(win)) {
        stopAnim();
        rawK = s.exploded ? 1 : 0;
        s.explodeK = rawK;
        notifyStep();
      } else {
        ensureAutoLoop();
        notifyStep();
      }
      if (typeof o.onToggle === 'function') o.onToggle(s.exploded, s);
      render();
    }

    if (typeof o.btn === 'function') {
      button = o.btn(labelFor(s.exploded), function (b) {
        if (!button && b) button = b;
        setExploded(!s.exploded, false);
      });
      if (button) {
        if (o.id) button.id = String(o.id);
        button.setAttribute('aria-pressed', String(!!s.exploded));
        if (button.style) {
          button.style.minHeight = '44px';
          button.style.minWidth = '44px';
          button.style.padding = '6px 14px';
          button.style.fontWeight = '700';
        }
      }
    }

    function onLangChange() {
      if (disposed) return;
      syncButtonText();
      render();
    }
    function onPageHide() {
      stopAnim();
    }
    function onVisChange() {
      if (doc && doc.hidden) stopAnim();
      else ensureAutoLoop();
    }

    if (win && typeof win.addEventListener === 'function') {
      win.addEventListener('lab:langchange', onLangChange);
      win.addEventListener('lab:settingschange', onLangChange);
      win.addEventListener('pagehide', onPageHide);
    }
    if (doc && typeof doc.addEventListener === 'function') {
      doc.addEventListener('visibilitychange', onVisChange);
    }

    var ctrl = {
      button: button,
      step: function (dt) {
        if (rafId) stopAnim();
        baseAutoLoop = false;
        return step(dt);
      },
      _stepFromStage: function (dt) {
        return step(dt);
      },
      _snapToTarget: function () {
        var tgt = s.exploded ? 1 : 0;
        if (Math.abs(rawK - tgt) > 1e-4 || Math.abs((+s.explodeK || 0) - tgt) > 1e-4) {
          stopAnim();
          rawK = tgt;
          s.explodeK = tgt;
          notifyStep();
          return true;
        }
        return false;
      },
      setExternalDriver: function (flag) {
        externalDriven = !!flag;
        if (externalDriven) stopAnim();
        else ensureAutoLoop();
      },
      strip3DLabels: strip3DLabels,
      restoreLabels: function () {
        stripped2D = false;
        offPair = Array.isArray(rawOff) ? rawOff.slice() : rawOff;
        onPair = Array.isArray(rawOn) ? rawOn.slice() : rawOn;
        syncButtonText();
      },
      _notifyRender: function () {
        render();
      },
      isStripped2D: function () { return stripped2D; },
      onChange: function (fn) {
        if (typeof fn === 'function') listeners.push(fn);
      },
      setExploded: setExploded,
      toggle: function () { setExploded(!s.exploded, false); },
      isExploded: function () { return !!s.exploded; },
      progress: function () { return s.explodeK; },
      relabel: onLangChange,
      dispose: function () {
        disposed = true;
        stopAnim();
        listeners.length = 0;
        if (win && typeof win.removeEventListener === 'function') {
          win.removeEventListener('lab:langchange', onLangChange);
          win.removeEventListener('lab:settingschange', onLangChange);
          win.removeEventListener('pagehide', onPageHide);
        }
        if (doc && typeof doc.removeEventListener === 'function') {
          doc.removeEventListener('visibilitychange', onVisChange);
        }
      }
    };
    if (button) button._exploderCtrl = ctrl;
    return ctrl;
  }

  /**
   * 掛載三年度學測動手驗證區「真 3D 旋轉拆解舞台 ＋ 3D 投影 HTML+KaTeX 銳利浮標疊層」
   * 內建單幀防重複繪圖鎖（Single-frame render coalescing）與 2D 退路自動剝除 3D 字樣保護
   */
  function mount3DStage(cfg) {
    var o = cfg || {};
    var win = o.window || (typeof window !== 'undefined' ? window : null);
    var doc = o.document || (typeof document !== 'undefined' ? document : null);
    var root = o.root || null;
    var canvas2D = o.canvas2D || null;
    var controlsBox = o.controls || null;
    var s = o.state || {};
    var tr = makeTranslator(o.T, win);
    var LabGLBRef = o.LabGLB || (win && win.LabGLB) || null;

    if (typeof s.exploded !== 'boolean') s.exploded = false;
    if (typeof s.explodeK !== 'number') s.explodeK = s.exploded ? 1 : 0;

    var disposed = false;
    var webglActive = false;
    var booted = false;
    var bootPromise = null;

    // 單幀防重複繪圖鎖與可見度自動停幀狀態
    var pendingRaf = 0;
    var inRenderFrame = false;
    var forceDirty = false;
    var nextFrameRequested = false;
    var tickPending = false;
    var accumTickDt = 0;
    var prevAnimTs = null;
    var renderCount = 0;
    var inViewport = true;
    var dirtyWhenHidden = false;
    var io = null;

    var THREE = null;
    var renderer = null;
    var scene = null;
    var camera = null;
    var orbit = null;
    var studioEnv = null;
    var sceneHook = null;
    var ownedExploder = null;
    var extExploder = null;
    var rawExtBtn = null;
    var projVec = null;

    // 寬版與窄版（< 540px）預設鏡頭與直式舞台高度設定
    var camCfg = o.camera || {};
    var narrowDistScale = (typeof camCfg.narrowDistScale === 'number' && camCfg.narrowDistScale > 0)
      ? camCfg.narrowDistScale
      : DEFAULT_NARROW_DIST_SCALE;
    var narrowExplodedDistScale = (typeof camCfg.narrowExplodedDistScale === 'number' && camCfg.narrowExplodedDistScale > 0)
      ? camCfg.narrowExplodedDistScale
      : Math.max(narrowDistScale, DEFAULT_NARROW_EXPLODED_DIST_SCALE);
    var hasExplicitNarrowPos = Array.isArray(camCfg.narrowPos) && camCfg.narrowPos.length >= 3;
    var hasExplicitNarrowTarget = Array.isArray(camCfg.narrowTarget) && camCfg.narrowTarget.length >= 3;
    var wideHomePos = (Array.isArray(camCfg.pos) && camCfg.pos.length >= 3) ? camCfg.pos.slice(0, 3) : [0, 3.2, 8.5];
    var wideHomeTarget = (Array.isArray(camCfg.target) && camCfg.target.length >= 3) ? camCfg.target.slice(0, 3) : [0, 0, 0];
    var wideFov = camCfg.fov > 0 ? camCfg.fov : 36;
    var narrowFov = camCfg.narrowFov > 0 ? camCfg.narrowFov : wideFov;
    var narrowHomeTarget = hasExplicitNarrowTarget ? camCfg.narrowTarget.slice(0, 3) : wideHomeTarget.slice(0, 3);
    function getNarrowScaleForEz(ezVal) {
      var k = clamp(+ezVal || 0, 0, 1);
      return narrowDistScale + (narrowExplodedDistScale - narrowDistScale) * k;
    }
    function getNarrowHomePosForEz(ezVal) {
      if (hasExplicitNarrowPos) return camCfg.narrowPos.slice(0, 3);
      var sc = getNarrowScaleForEz(ezVal);
      return [
        narrowHomeTarget[0] + (wideHomePos[0] - wideHomeTarget[0]) * sc,
        narrowHomeTarget[1] + (wideHomePos[1] - wideHomeTarget[1]) * sc,
        narrowHomeTarget[2] + (wideHomePos[2] - wideHomeTarget[2]) * sc
      ];
    }
    var narrowHomePos = getNarrowHomePosForEz(0);
    var lastNarrowEz = clamp(+s.explodeK || 0, 0, 1);
    var customNarrowHeight = o.narrowCanvasHeight > 0
      ? Math.round(o.narrowCanvasHeight)
      : (camCfg.narrowCanvasHeight > 0 ? Math.round(camCfg.narrowCanvasHeight) : 0);
    var detailsEl = (root && typeof root.closest === 'function') ? root.closest('details') : null;

    var reqFrame = (win && typeof win.requestAnimationFrame === 'function')
      ? win.requestAnimationFrame.bind(win)
      : (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null);
    var cancelFrame = (win && typeof win.cancelAnimationFrame === 'function')
      ? win.cancelAnimationFrame.bind(win)
      : (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame : null);

    // 綁定或重用拆解按鈕控制器
    var expLabels = o.explodeLabels || {
      off: ['拆解 3D 構造', 'Explode 3D layers', '拆解 3D 构造'],
      on: ['組回 3D 全景', 'Reassemble 3D view', '组回 3D 全景']
    };
    if (o.explodeBtn && typeof o.explodeBtn === 'object') {
      if (typeof o.explodeBtn.onChange === 'function') {
        extExploder = o.explodeBtn;
        rawExtBtn = o.explodeBtn.button || null;
      } else if (o.explodeBtn._exploderCtrl) {
        extExploder = o.explodeBtn._exploderCtrl;
        rawExtBtn = o.explodeBtn;
      } else {
        rawExtBtn = o.explodeBtn;
        if (typeof rawExtBtn.addEventListener === 'function') {
          rawExtBtn.addEventListener('click', function () { requestRender(); });
        }
      }
    } else if (o.explodeBtn !== false && controlsBox && doc && typeof doc.createElement === 'function') {
      ownedExploder = bindExploder({
        s: s,
        root: root,
        id: o.id ? String(o.id) + '-explode' : '',
        labels: expLabels,
        T: o.T,
        window: win,
        document: doc,
        btn: function (name, onClick) {
          var b = doc.createElement('button');
          b.type = 'button';
          b.textContent = name;
          b.onclick = function () {
            onClick(b);
            if (!webglActive && typeof o.onFallbackRender === 'function') o.onFallbackRender();
            requestRender();
          };
          if (controlsBox.firstChild && typeof controlsBox.insertBefore === 'function') {
            controlsBox.insertBefore(b, controlsBox.firstChild);
          } else if (typeof controlsBox.appendChild === 'function') {
            controlsBox.appendChild(b);
          }
          return b;
        },
        render: function () {
          if (!webglActive && typeof o.onFallbackRender === 'function') o.onFallbackRender();
          requestRender();
        }
      });
      extExploder = ownedExploder;
      rawExtBtn = ownedExploder.button;
    }
    if (extExploder && typeof extExploder.onChange === 'function') {
      extExploder.onChange(function () { requestRender(); });
    }

    /** 當走入 2D 退路時，確保綁定的拆解按鈕（含三語切換後）全面剝除「3D」字樣 */
    var is2DFallbackMode = false;
    function apply2DLabelDemotion() {
      is2DFallbackMode = true;
      if (extExploder && typeof extExploder.setExternalDriver === 'function') {
        extExploder.setExternalDriver(false);
      }
      if (extExploder && typeof extExploder.strip3DLabels === 'function') {
        extExploder.strip3DLabels();
      }
      if (rawExtBtn && typeof rawExtBtn.textContent === 'string') {
        rawExtBtn.textContent = strip3DText(rawExtBtn.textContent);
      }
    }

    function onFallbackLangSync() {
      if (disposed || !is2DFallbackMode) return;
      if (extExploder && typeof extExploder.strip3DLabels === 'function') {
        extExploder.strip3DLabels();
      }
      if (rawExtBtn && typeof rawExtBtn.textContent === 'string') {
        rawExtBtn.textContent = strip3DText(rawExtBtn.textContent);
      }
    }

    // 若環境強制停用 WebGL（如 ?webgl=0），保持 canvas2D 顯示、剝除按鈕 3D 字樣並安全回傳退路物件
    if (shouldDisableWebGL(win, o) || !doc || typeof doc.createElement !== 'function' || !root) {
      if (canvas2D) canvas2D.hidden = false;
      apply2DLabelDemotion();
      if (win && typeof win.addEventListener === 'function') {
        // 排在頁面自訂 syncLang 之後執行，確保即使題目 syncLang 重寫了文字也能自動剝除 3D
        win.addEventListener('lab:langchange', onFallbackLangSync);
        win.addEventListener('lab:settingschange', onFallbackLangSync);
      }
      if (rawExtBtn && typeof rawExtBtn.addEventListener === 'function') {
        rawExtBtn.addEventListener('click', onFallbackLangSync);
      }
      return {
        isWebGL: function () { return false; },
        isVisible: function () {
          if (disposed) return false;
          if (doc && doc.hidden) return false;
          var detFb = detailsEl || (root && typeof root.closest === 'function' ? root.closest('details') : null);
          if (detFb && !detFb.open) return false;
          return true;
        },
        isInViewport: function () { return true; },
        ready: Promise.resolve(false),
        requestRender: function () { if (typeof o.onFallbackRender === 'function') o.onFallbackRender(); },
        syncCallouts: function () {},
        tick: function (dt) { if (ownedExploder) ownedExploder.step(dt); },
        resetView: function () {},
        _stats: function () { return { renders: 0, pending: false, is2DFallback: true, dirtyWhenHidden: false }; },
        dispose: function () {
          disposed = true;
          if (ownedExploder) ownedExploder.dispose();
          if (win && typeof win.removeEventListener === 'function') {
            win.removeEventListener('lab:langchange', onFallbackLangSync);
            win.removeEventListener('lab:settingschange', onFallbackLangSync);
          }
        }
      };
    }

    injectStageStyles(doc);

    // 建立 3D 舞台與銳利浮標疊層 DOM（預設 hidden，待 <details> 展開且 WebGL 初始化成功後切換）
    var wrap = doc.createElement('div');
    wrap.className = 'exam-3d-wrap';
    if (o.id) wrap.id = String(o.id);
    wrap.setAttribute('data-narrow', '0');
    wrap.hidden = true;

    var stageBox = doc.createElement('div');
    stageBox.className = 'exam-3d-stage exam-3d-canvas-wrap';

    var canvas3D = doc.createElement('canvas');
    canvas3D.className = 'exam-3d-canvas';
    canvas3D.setAttribute('role', 'img');
    if (canvas2D && typeof canvas2D.getAttribute === 'function' && canvas2D.getAttribute('aria-label')) {
      canvas3D.setAttribute('aria-label', canvas2D.getAttribute('aria-label'));
    }

    var svgOverlay = typeof doc.createElementNS === 'function'
      ? doc.createElementNS(SVG_NS, 'svg')
      : doc.createElement('svg');
    svgOverlay.setAttribute('class', 'exam-3d-svg');
    svgOverlay.setAttribute('aria-hidden', 'true');

    var resetBtn = doc.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'exam-3d-reset';
    var hintEl = doc.createElement('span');
    hintEl.className = 'exam-3d-hint';
    hintEl.setAttribute('aria-hidden', 'true');

    var cardsBox = doc.createElement('div');
    cardsBox.className = 'exam-3d-cards';
    cardsBox.setAttribute('data-empty', '1');

    function syncChromeText() {
      var resetTxt = tr('重設視角', 'Reset view', '重设视角');
      resetBtn.setAttribute('aria-label', resetTxt);
      resetBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg><span>' + escapeHtml(resetTxt) + '</span>';
      hintEl.textContent = tr('拖曳 360° 旋轉 · 滾輪／雙指縮放', 'Drag 360° · Scroll or pinch to zoom', '拖曳 360° 旋转 · 滚轮／双指缩放');
    }
    syncChromeText();

    stageBox.appendChild(canvas3D);
    stageBox.appendChild(svgOverlay);
    stageBox.appendChild(resetBtn);
    stageBox.appendChild(hintEl);
    wrap.appendChild(stageBox);
    wrap.appendChild(cardsBox);

    if (canvas2D && canvas2D.parentNode) {
      canvas2D.parentNode.insertBefore(wrap, canvas2D);
    } else if (typeof root.insertBefore === 'function' && root.firstChild) {
      root.insertBefore(wrap, root.firstChild);
    } else if (typeof root.appendChild === 'function') {
      root.appendChild(wrap);
    }

    var cardNodes = [];
    var cardSigs = [];
    var stageW = 0;
    var stageH = 0;
    var isWide = true;
    var lastAppliedWide = null;

    function computeDist3(a, b) {
      var dx = a[0] - b[0];
      var dy = a[1] - b[1];
      var dz = a[2] - b[2];
      return Math.sqrt(dx * dx + dy * dy + dz * dz);
    }

    function syncOrbitMinDistance(wideMode) {
      if (!orbit || !(camCfg.minDistance > 0)) return;
      if (wideMode) {
        orbit.minDistance = camCfg.minDistance;
      } else {
        var nhDist = computeDist3(narrowHomePos, narrowHomeTarget);
        orbit.minDistance = nhDist > 0 ? Math.min(camCfg.minDistance, nhDist * 0.85) : camCfg.minDistance;
      }
    }

    function setCameraHomePose(wideMode) {
      if (!camera) return;
      var curEz = clamp(+s.explodeK || 0, 0, 1);
      lastNarrowEz = curEz;
      var pos = wideMode ? wideHomePos : getNarrowHomePosForEz(curEz);
      var tgt = wideMode ? wideHomeTarget : narrowHomeTarget;
      camera.fov = wideMode ? wideFov : narrowFov;
      syncOrbitMinDistance(wideMode);
      if (orbit && orbit.target && typeof orbit.target.set === 'function') {
        orbit.target.set(tgt[0], tgt[1], tgt[2]);
      }
      if (camera.position && typeof camera.position.set === 'function') {
        camera.position.set(pos[0], pos[1], pos[2]);
      }
      if (orbit && typeof orbit.update === 'function') {
        var prevDamp = orbit.enableDamping;
        orbit.enableDamping = false;
        orbit.update();
        orbit.enableDamping = prevDamp;
      }
    }

    function measureStageSize() {
      var wr = typeof wrap.getBoundingClientRect === 'function' ? wrap.getBoundingClientRect() : null;
      var w = (wr && wr.width) || wrap.clientWidth || (root && root.clientWidth) || 600;
      var wideNow = w >= WIDE_BREAKPOINT;
      isWide = wideNow;
      wrap.setAttribute('data-narrow', wideNow ? '0' : '1');
      if (stageBox && stageBox.style) {
        if (!wideNow && customNarrowHeight > 0) {
          stageBox.style.height = customNarrowHeight + 'px';
        } else {
          stageBox.style.height = '';
        }
      }
      var fallbackNarrowH = customNarrowHeight > 0 ? customNarrowHeight : DEFAULT_NARROW_STAGE_H;
      var sr = typeof stageBox.getBoundingClientRect === 'function' ? stageBox.getBoundingClientRect() : null;
      var h = (!wideNow && customNarrowHeight > 0)
        ? customNarrowHeight
        : ((sr && sr.height) || stageBox.clientHeight || (wideNow ? DEFAULT_WIDE_STAGE_H : fallbackNarrowH));
      stageW = Math.max(1, Math.round(w));
      stageH = Math.max(1, Math.round(h));
    }

    function applyCameraLayout() {
      if (!renderer || !camera) return;
      measureStageSize();
      if (lastAppliedWide === null) {
        lastAppliedWide = isWide;
      } else if (lastAppliedWide !== isWide) {
        lastAppliedWide = isWide;
        syncOrbitMinDistance(isWide);
        camera.fov = isWide ? wideFov : narrowFov;
        var curEzLayout = clamp(+s.explodeK || 0, 0, 1);
        var activeNarrowScale = getNarrowScaleForEz(curEzLayout);
        lastNarrowEz = curEzLayout;
        if (hasExplicitNarrowPos || hasExplicitNarrowTarget) {
          setCameraHomePose(isWide);
        } else if (camera.position && typeof camera.position.set === 'function') {
          var tx = (orbit && orbit.target && isFinite(orbit.target.x)) ? orbit.target.x : wideHomeTarget[0];
          var ty = (orbit && orbit.target && isFinite(orbit.target.y)) ? orbit.target.y : wideHomeTarget[1];
          var tz = (orbit && orbit.target && isFinite(orbit.target.z)) ? orbit.target.z : wideHomeTarget[2];
          var ratio = isWide ? (1 / activeNarrowScale) : activeNarrowScale;
          camera.position.set(
            tx + (camera.position.x - tx) * ratio,
            ty + (camera.position.y - ty) * ratio,
            tz + (camera.position.z - tz) * ratio
          );
          if (orbit && typeof orbit.update === 'function') orbit.update();
        }
      }
      renderer.setSize(stageW, stageH, false);
      camera.aspect = stageW / stageH;
      if (isWide && typeof camera.setViewOffset === 'function') {
        var shiftX = Math.round(stageW * 0.16);
        camera.setViewOffset(stageW, stageH, shiftX, 0, stageW, stageH);
      } else if (typeof camera.clearViewOffset === 'function') {
        camera.clearViewOffset();
      }
      if (typeof camera.updateProjectionMatrix === 'function') camera.updateProjectionMatrix();
    }

    function renderFormulaHtml(formula, subText) {
      var parts = [];
      if (formula) {
        if (win && win.katex && typeof win.katex.renderToString === 'function') {
          try {
            parts.push(win.katex.renderToString(String(formula), { throwOnError: false, displayMode: false }));
          } catch (e) {
            parts.push(sciToSafeHtml(formula));
          }
        } else {
          parts.push(sciToSafeHtml(formula));
        }
      }
      if (subText) {
        parts.push(sciToSafeHtml(subText));
      }
      return parts.join('<span style="opacity:.6;margin:0 5px">·</span>');
    }

    function clearSvgChildren() {
      while (svgOverlay.firstChild) svgOverlay.removeChild(svgOverlay.firstChild);
    }

    function makeSvgEl(tag, attrs) {
      var el = typeof doc.createElementNS === 'function'
        ? doc.createElementNS(SVG_NS, tag)
        : doc.createElement(tag);
      for (var k in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, k)) {
          el.setAttribute(k, String(attrs[k]));
        }
      }
      return el;
    }

    function updateCalloutsNow() {
      if (!webglActive || !sceneHook || typeof sceneHook.getCallouts !== 'function') {
        cardsBox.setAttribute('data-empty', '1');
        clearSvgChildren();
        return;
      }
      var ez = clamp(+s.explodeK || 0, 0, 1);
      var rawList = sceneHook.getCallouts({ state: s, ez: ez, wide: isWide }) || [];
      var visibleList = [];
      for (var i = 0; i < rawList.length; i++) {
        var it = rawList[i];
        if (!it) continue;
        if (it.onlyExploded && ez <= 0.04) continue;
        visibleList.push(it);
      }

      if (!visibleList.length) {
        cardsBox.setAttribute('data-empty', '1');
        clearSvgChildren();
        return;
      }
      cardsBox.setAttribute('data-empty', '0');

      var fadeAlpha = 1;
      var allOnlyExploded = true;
      for (var j = 0; j < visibleList.length; j++) {
        if (!visibleList[j].onlyExploded) { allOnlyExploded = false; break; }
      }
      if (allOnlyExploded) fadeAlpha = clamp((ez - 0.04) / 0.96, 0, 1);
      cardsBox.style.opacity = String(+fadeAlpha.toFixed(3));
      svgOverlay.style.opacity = String(+fadeAlpha.toFixed(3));

      while (cardNodes.length > visibleList.length) {
        var rem = cardNodes.pop();
        cardSigs.pop();
        if (rem && rem.parentNode) rem.parentNode.removeChild(rem);
      }
      while (cardNodes.length < visibleList.length) {
        var card = doc.createElement('div');
        card.className = 'exam-3d-card';
        cardsBox.appendChild(card);
        cardNodes.push(card);
        cardSigs.push('');
      }

      for (var idx = 0; idx < visibleList.length; idx++) {
        var item = visibleList[idx];
        var col = item.color || '#7ef3df';
        var hi = item.highlight ? '1' : '0';
        var sig = [idx, isWide ? 'W' : 'N', col, hi, item.title || '', item.formula || '', item.sub || ''].join('\x1f');
        if (cardSigs[idx] !== sig) {
          cardSigs[idx] = sig;
          var cNode = cardNodes[idx];
          cNode.setAttribute('data-hi', hi);
          if (cNode.style && typeof cNode.style.setProperty === 'function') {
            cNode.style.setProperty('--c-col', col);
          } else if (cNode.style) {
            cNode.style.borderColor = col;
          }
          var subHtml = renderFormulaHtml(item.formula, item.sub);
          cNode.innerHTML =
            '<div class="exam-3d-title exam-3d-card-title">' +
              '<span class="exam-3d-badge">' + (idx + 1) + '</span>' +
              '<strong>' + sciToSafeHtml(item.title || '') + '</strong>' +
            '</div>' +
            (subHtml ? '<div class="exam-3d-sub">' + subHtml + '</div>' : '');
        }
      }

      // 投影 3D 錨點至 2D 舞台座標並更新 SVG 引線或窄版圓形編號徽章
      clearSvgChildren();
      svgOverlay.setAttribute('viewBox', '0 0 ' + stageW + ' ' + stageH);
      if (!camera || !projVec) return;
      if (typeof camera.updateMatrixWorld === 'function') camera.updateMatrixWorld();

      var stageRect = typeof stageBox.getBoundingClientRect === 'function' ? stageBox.getBoundingClientRect() : null;
      for (var k = 0; k < visibleList.length; k++) {
        var ci = visibleList[k];
        var p = ci.pos;
        if (!p) continue;
        var px = Array.isArray(p) ? p[0] : p.x;
        var py = Array.isArray(p) ? p[1] : p.y;
        var pz = Array.isArray(p) ? p[2] : p.z;
        if (!isFinite(px) || !isFinite(py) || !isFinite(pz)) continue;

        projVec.set(px, py, pz);
        if (typeof projVec.project === 'function') projVec.project(camera);
        if (projVec.z > 1) continue;

        var sx = clamp((projVec.x * 0.5 + 0.5) * stageW, 14, stageW - 14);
        var sy = clamp((-projVec.y * 0.5 + 0.5) * stageH, 14, stageH - 14);
        var cColor = ci.color || '#7ef3df';

        if (isWide) {
          var cardEl = cardNodes[k];
          var cr = (cardEl && typeof cardEl.getBoundingClientRect === 'function') ? cardEl.getBoundingClientRect() : null;
          var tx = stageW - Math.min(stageW * 0.43, 246) - 12;
          var ty = ((k + 0.5) / visibleList.length) * stageH;
          if (stageRect && cr && cr.width > 0 && cr.height > 0) {
            tx = Math.max(24, cr.left - stageRect.left - 3);
            ty = cr.top - stageRect.top + cr.height * 0.5;
          }
          var elbowX = Math.min(tx - 8, Math.max(sx + 10, tx - 22));
          var pts = sx.toFixed(1) + ',' + sy.toFixed(1) + ' ' +
                    elbowX.toFixed(1) + ',' + ty.toFixed(1) + ' ' +
                    tx.toFixed(1) + ',' + ty.toFixed(1);
          svgOverlay.appendChild(makeSvgEl('circle', { cx: sx.toFixed(1), cy: sy.toFixed(1), r: '5.2', fill: cColor, 'fill-opacity': '0.25' }));
          svgOverlay.appendChild(makeSvgEl('circle', { cx: sx.toFixed(1), cy: sy.toFixed(1), r: '2.6', fill: cColor }));
          svgOverlay.appendChild(makeSvgEl('polyline', {
            points: pts,
            fill: 'none',
            stroke: cColor,
            'stroke-width': ci.highlight ? '1.6' : '1.25',
            'stroke-dasharray': '3.5 2.5',
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round'
          }));
        } else {
          svgOverlay.appendChild(makeSvgEl('circle', { cx: sx.toFixed(1), cy: sy.toFixed(1), r: '12', fill: '#06131e', 'fill-opacity': '0.92', stroke: cColor, 'stroke-width': '1.8' }));
          var numEl = makeSvgEl('text', {
            x: sx.toFixed(1),
            y: (sy + 4.2).toFixed(1),
            'text-anchor': 'middle',
            fill: '#ffffff',
            'font-size': '12',
            'font-weight': '800',
            'font-family': 'system-ui, sans-serif'
          });
          numEl.textContent = String(k + 1);
          svgOverlay.appendChild(numEl);
        }
      }
    }

    function syncCallouts() {
      if (disposed || !webglActive || !isStageVisible()) return;
      // 若本幀已有排隊中的 rAF 或正處於 renderFrame 中，交由該幀統一更新，避免同幀重複計算 DOM/SVG
      if (pendingRaf || inRenderFrame) return;
      updateCalloutsNow();
    }

    function syncViewportRectFallback() {
      if (!win || typeof win.innerHeight !== 'number' || win.innerHeight <= 0) return;
      if (!wrap || wrap.hidden || typeof wrap.getBoundingClientRect !== 'function') return;
      var r = wrap.getBoundingClientRect();
      if (!r || (r.width <= 0 && r.height <= 0)) return;
      var maxW = typeof win.innerWidth === 'number' && win.innerWidth > 0 ? win.innerWidth : 99999;
      inViewport = r.bottom > 0 && r.top < win.innerHeight && r.right > 0 && r.left < maxW;
    }

    function isStageVisible() {
      if (disposed) return false;
      if (doc && doc.hidden) return false;
      var det = detailsEl || (root && typeof root.closest === 'function' ? root.closest('details') : null);
      if (det && !det.open) return false;
      if (!inViewport) return false;
      return true;
    }

    function isPausedContext() {
      return !webglActive || !isStageVisible();
    }

    var lastVisibleState = isStageVisible();

    function handleVisibilityTransition() {
      if (disposed) return;
      var nowVis = isStageVisible();
      if (!nowVis) {
        if (pendingRaf && cancelFrame) {
          cancelFrame(pendingRaf);
          pendingRaf = 0;
          prevAnimTs = null;
          dirtyWhenHidden = true;
        }
        if (forceDirty || tickPending) {
          dirtyWhenHidden = true;
          forceDirty = false;
          tickPending = false;
          accumTickDt = 0;
        }
      }
      if (nowVis === lastVisibleState) return;
      lastVisibleState = nowVis;
      if (nowVis && webglActive && dirtyWhenHidden) {
        dirtyWhenHidden = false;
        requestRender();
      }
      if (typeof o.onVisibilityChange === 'function') {
        try { o.onVisibilityChange(nowVis); } catch (eVis) { /* 忽略 */ }
      }
    }

    function scheduleFrameIfNeeded() {
      if (disposed || !webglActive) return;
      if (!isStageVisible()) {
        if (extExploder && typeof extExploder._snapToTarget === 'function') {
          extExploder._snapToTarget();
        } else if (typeof s.exploded === 'boolean') {
          s.explodeK = s.exploded ? 1 : 0;
        }
        dirtyWhenHidden = true;
        return;
      }
      if (!reqFrame) {
        renderFrame(Date.now());
        return;
      }
      if (!pendingRaf) {
        pendingRaf = reqFrame(renderFrame);
      }
    }

    function renderFrame(now) {
      pendingRaf = 0;
      if (isPausedContext() || !renderer || !scene || !camera) {
        if (webglActive && !isStageVisible() && (forceDirty || tickPending)) {
          dirtyWhenHidden = true;
        }
        prevAnimTs = null;
        forceDirty = false;
        tickPending = false;
        accumTickDt = 0;
        return;
      }

      var ts = typeof now === 'number' ? now : Date.now();
      var wallDt = prevAnimTs === null ? (1 / 60) : Math.min(0.1, Math.max(0, (ts - prevAnimTs) / 1000));
      prevAnimTs = ts;
      var stepDt = tickPending && accumTickDt > 0 ? Math.min(0.1, accumTickDt) : wallDt;

      var wasForceDirty = forceDirty;
      forceDirty = false;
      tickPending = false;
      accumTickDt = 0;
      nextFrameRequested = false;
      inRenderFrame = true;

      var exploderMoving = false;
      var orbitMoved = false;
      var sceneChanged = true;

      try {
        if (extExploder && typeof extExploder._stepFromStage === 'function') {
          exploderMoving = !!extExploder._stepFromStage(stepDt);
        }
        var curEzFrame = clamp(+s.explodeK || 0, 0, 1);
        if (Math.abs(curEzFrame - lastNarrowEz) > 1e-4) {
          if (!isWide && !hasExplicitNarrowPos && camera && camera.position && typeof camera.position.set === 'function') {
            var prevSc = getNarrowScaleForEz(lastNarrowEz);
            var nextSc = getNarrowScaleForEz(curEzFrame);
            if (prevSc > 0) {
              var stepRatio = nextSc / prevSc;
              var otx = (orbit && orbit.target && isFinite(orbit.target.x)) ? orbit.target.x : narrowHomeTarget[0];
              var oty = (orbit && orbit.target && isFinite(orbit.target.y)) ? orbit.target.y : narrowHomeTarget[1];
              var otz = (orbit && orbit.target && isFinite(orbit.target.z)) ? orbit.target.z : narrowHomeTarget[2];
              camera.position.set(
                otx + (camera.position.x - otx) * stepRatio,
                oty + (camera.position.y - oty) * stepRatio,
                otz + (camera.position.z - otz) * stepRatio
              );
            }
          }
          lastNarrowEz = curEzFrame;
        }
        if (orbit && typeof orbit.update === 'function') {
          orbitMoved = !!orbit.update();
        }
        if (sceneHook && typeof sceneHook.update === 'function') {
          var ret = sceneHook.update({
            state: s,
            ez: curEzFrame,
            dt: stepDt,
            wide: isWide,
            narrowDistScale: narrowDistScale
          });
          if (ret === false) sceneChanged = false;
        }
      } finally {
        inRenderFrame = false;
      }

      // 若為外部 tick(dt) 觸發但 update() 明確回傳 false，且無拆解緩動、無相機移動、無顯式 requestRender，則跳過渲染（靜止 0 次 render）
      var shouldDraw = wasForceDirty || exploderMoving || orbitMoved || sceneChanged;
      if (shouldDraw) {
        renderer.render(scene, camera);
        renderCount++;
        updateCalloutsNow();
      }

      if ((exploderMoving || orbitMoved || nextFrameRequested || forceDirty || tickPending) && !isPausedContext()) {
        scheduleFrameIfNeeded();
      } else {
        prevAnimTs = null;
      }
    }

    function requestRender() {
      if (disposed || !webglActive) return;
      if (!isStageVisible()) {
        if (extExploder && typeof extExploder._snapToTarget === 'function') {
          extExploder._snapToTarget();
        } else if (typeof s.exploded === 'boolean') {
          s.explodeK = s.exploded ? 1 : 0;
        }
        dirtyWhenHidden = true;
        return;
      }
      if (inRenderFrame) {
        nextFrameRequested = true;
        return;
      }
      forceDirty = true;
      scheduleFrameIfNeeded();
    }

    function tickStage(dt) {
      if (disposed) return;
      if (!webglActive) {
        if (ownedExploder) ownedExploder.step(dt);
        return;
      }
      if (!isStageVisible()) {
        dirtyWhenHidden = true;
        return;
      }
      var safeDt = isFinite(dt) && dt > 0 ? Math.min(0.1, dt) : 0;
      if (inRenderFrame) {
        nextFrameRequested = true;
        return;
      }
      tickPending = true;
      accumTickDt = Math.min(0.1, accumTickDt + safeDt);
      scheduleFrameIfNeeded();
    }

    function resetView() {
      if (!camera || !orbit) return;
      measureStageSize();
      lastAppliedWide = isWide;
      setCameraHomePose(isWide);
      applyCameraLayout();
      requestRender();
    }

    resetBtn.onclick = function () { resetView(); };

    function fallbackTo2D() {
      webglActive = false;
      if (pendingRaf && cancelFrame) { cancelFrame(pendingRaf); pendingRaf = 0; }
      if (io && typeof io.disconnect === 'function') { io.disconnect(); io = null; }
      wrap.hidden = true;
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
      if (canvas2D) canvas2D.hidden = false;
      apply2DLabelDemotion();
      if (rawExtBtn && typeof rawExtBtn.addEventListener === 'function') {
        rawExtBtn.addEventListener('click', onFallbackLangSync);
      }
      if (typeof o.onFallbackRender === 'function') o.onFallbackRender();
      onFallbackLangSync();
    }

    function defaultThreeImporter() {
      var ver = (LabGLBRef && typeof LabGLBRef.detectVersion === 'function') ? LabGLBRef.detectVersion(doc) : '';
      var base = (doc && doc.baseURI) ? new URL('vendor/three/', doc.baseURI).href : 'vendor/three/';
      var addV = function (u) {
        return (LabGLBRef && typeof LabGLBRef.versionedUrl === 'function') ? LabGLBRef.versionedUrl(u, ver, doc) : u;
      };
      return Promise.all([
        import(addV(base + 'three.module.min.js')),
        import(addV(base + 'OrbitControls.js'))
      ]).then(function (mods) {
        return { THREE: mods[0], OrbitControls: mods[1].OrbitControls };
      });
    }

    function boot3D() {
      if (booted || disposed) return bootPromise || Promise.resolve(webglActive);
      booted = true;
      var loadThreeFn = typeof o.threeLoader === 'function' ? o.threeLoader : defaultThreeImporter;

      bootPromise = Promise.resolve().then(function () {
        return loadThreeFn();
      }).then(function (lib) {
        if (disposed) return false;
        if (!lib || !lib.THREE || typeof lib.OrbitControls !== 'function') {
          throw new Error('three-unavailable');
        }
        THREE = lib.THREE;
        renderer = new THREE.WebGLRenderer({
          canvas: canvas3D,
          antialias: true,
          alpha: true,
          powerPreference: 'low-power'
        });
        if (typeof renderer.setPixelRatio === 'function') {
          renderer.setPixelRatio(Math.min((win && win.devicePixelRatio) || 1, 2));
        }
        if (typeof renderer.setClearColor === 'function') {
          renderer.setClearColor(0x000000, 0);
        }
        if (THREE.ACESFilmicToneMapping !== undefined) {
          renderer.toneMapping = THREE.ACESFilmicToneMapping;
          renderer.toneMappingExposure = o.exposure > 0 ? o.exposure : 1.08;
        }

        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(
          wideFov,
          1.6,
          camCfg.near > 0 ? camCfg.near : 0.05,
          camCfg.far > 0 ? camCfg.far : 500
        );
        camera.position.set(wideHomePos[0], wideHomePos[1], wideHomePos[2]);

        orbit = new lib.OrbitControls(camera, canvas3D);
        orbit.enableDamping = true;
        orbit.dampingFactor = 0.12;
        orbit.enablePan = camCfg.enablePan !== false;
        orbit.screenSpacePanning = true;
        if (camCfg.minDistance > 0) orbit.minDistance = camCfg.minDistance;
        if (camCfg.maxDistance > 0) orbit.maxDistance = camCfg.maxDistance;
        if (typeof camCfg.minPolarAngle === 'number') orbit.minPolarAngle = camCfg.minPolarAngle;
        if (typeof camCfg.maxPolarAngle === 'number') orbit.maxPolarAngle = camCfg.maxPolarAngle;
        if (orbit.target && typeof orbit.target.set === 'function') {
          orbit.target.set(wideHomeTarget[0], wideHomeTarget[1], wideHomeTarget[2]);
        }
        if (typeof orbit.update === 'function') orbit.update();
        if (typeof orbit.addEventListener === 'function') {
          orbit.addEventListener('change', requestRender);
        }

        projVec = new THREE.Vector3();

        if (LabGLBRef && typeof LabGLBRef.applyStudioEnvironment === 'function') {
          studioEnv = LabGLBRef.applyStudioEnvironment(THREE, scene, renderer, o.studio);
        }
        if (o.defaultLights !== false) {
          if (typeof THREE.HemisphereLight === 'function') {
            scene.add(new THREE.HemisphereLight(0xf2f8ff, 0x1a2836, 0.85));
          }
          if (typeof THREE.DirectionalLight === 'function') {
            var keyLight = new THREE.DirectionalLight(0xfff7ea, 1.45);
            keyLight.position.set(5, 9, 7);
            scene.add(keyLight);
            var rimLight = new THREE.DirectionalLight(0x7ee8fa, 0.55);
            rimLight.position.set(-6, 4, -6);
            scene.add(rimLight);
          }
        }

        if (o.glbUrl && (typeof o.glbLoader === 'function' || (LabGLBRef && typeof LabGLBRef.load === 'function'))) {
          var loadGlb = typeof o.glbLoader === 'function'
            ? o.glbLoader
            : function (u) {
                return LabGLBRef.load({
                  url: u,
                  renderer: renderer,
                  window: win,
                  fallback: function () { return null; }
                });
              };
          return Promise.resolve(loadGlb(o.glbUrl)).catch(function () {
            return { scene: null, isFallback: true };
          });
        }
        return { scene: null, isFallback: !o.glbUrl };
      }).then(function (glbRes) {
        if (disposed || !renderer) return false;
        var glbScene = glbRes && glbRes.scene ? glbRes.scene : null;
        var isFb = !glbScene || !!(glbRes && glbRes.isFallback);
        var parts = {};
        if (glbScene && typeof glbScene.traverse === 'function') {
          glbScene.traverse(function (node) {
            if (node && node.name) parts[node.name] = node;
          });
        }

        wrap.hidden = false;
        if (canvas2D) canvas2D.hidden = true;
        webglActive = true;
        // WebGL 啟動後，由 3D 舞台單一 rAF 接管 exploder 推進，消滅雙重 rAF 迴圈
        if (extExploder && typeof extExploder.setExternalDriver === 'function') {
          extExploder.setExternalDriver(true);
        }
        syncViewportRectFallback();
        lastVisibleState = isStageVisible();
        measureStageSize();
        lastAppliedWide = isWide;
        setCameraHomePose(isWide);
        applyCameraLayout();

        if (typeof o.buildScene === 'function') {
          sceneHook = o.buildScene({
            THREE: THREE,
            scene: scene,
            camera: camera,
            orbit: orbit,
            glb: glbScene,
            parts: parts,
            isFallback: isFb,
            studioEnv: studioEnv,
            renderer: renderer,
            requestRender: requestRender,
            container: stageBox,
            wide: isWide,
            narrowDistScale: narrowDistScale
          }) || null;
        }

        if (isStageVisible()) {
          forceDirty = true;
          renderFrame(Date.now());
        } else {
          dirtyWhenHidden = true;
        }
        return true;
      }).catch(function () {
        if (!disposed) fallbackTo2D();
        return false;
      });

      return bootPromise;
    }

    function onDetailsToggle() {
      if (disposed) return;
      if (!detailsEl || detailsEl.open) {
        if (!booted) {
          boot3D();
        } else {
          syncViewportRectFallback();
          applyCameraLayout();
          dirtyWhenHidden = true;
        }
      }
      handleVisibilityTransition();
    }
    if (detailsEl && typeof detailsEl.addEventListener === 'function') {
      detailsEl.addEventListener('toggle', onDetailsToggle);
    }

    var IOCtor = o.IntersectionObserver
      || (win && win.IntersectionObserver)
      || (typeof IntersectionObserver === 'function' ? IntersectionObserver : null);
    if (typeof IOCtor === 'function') {
      try {
        io = new IOCtor(function (entries) {
          if (disposed || !entries || !entries.length) return;
          var entry = entries[entries.length - 1];
          var nextIn = !!(entry && (entry.isIntersecting || entry.intersectionRatio > 0));
          if (nextIn !== inViewport) {
            inViewport = nextIn;
            handleVisibilityTransition();
          }
        }, { threshold: 0 });
        if (io && typeof io.observe === 'function') {
          io.observe(wrap);
        }
      } catch (eIo) {
        io = null;
        inViewport = true;
      }
    }

    if (!detailsEl || detailsEl.open) {
      boot3D();
    }

    var ro = null;
    var onWinResize = null;
    function handleResize() {
      if (disposed || !webglActive) return;
      applyCameraLayout();
      requestRender();
    }
    var ROCtor = o.ResizeObserver
      || (win && win.ResizeObserver)
      || (typeof ResizeObserver === 'function' ? ResizeObserver : null);
    if (typeof ROCtor === 'function') {
      ro = new ROCtor(handleResize);
      ro.observe(wrap);
    } else if (win && typeof win.addEventListener === 'function') {
      onWinResize = handleResize;
      win.addEventListener('resize', onWinResize);
    }

    function onLangOrSettings() {
      if (disposed) return;
      if (is2DFallbackMode) {
        onFallbackLangSync();
        return;
      }
      syncChromeText();
      cardSigs = cardSigs.map(function () { return ''; });
      if (webglActive) requestRender();
    }
    function onVisChange() {
      if (disposed) return;
      if (!(doc && doc.hidden) && webglActive) {
        dirtyWhenHidden = true;
      }
      handleVisibilityTransition();
    }
    function disposeStage() {
      if (disposed) return;
      disposed = true;
      webglActive = false;
      if (pendingRaf && cancelFrame) cancelFrame(pendingRaf);
      pendingRaf = 0;
      if (extExploder && !ownedExploder && typeof extExploder.setExternalDriver === 'function') {
        extExploder.setExternalDriver(false);
      }
      if (ownedExploder) ownedExploder.dispose();
      if (detailsEl && typeof detailsEl.removeEventListener === 'function') {
        detailsEl.removeEventListener('toggle', onDetailsToggle);
      }
      if (io && typeof io.disconnect === 'function') {
        io.disconnect();
        io = null;
      }
      if (ro) ro.disconnect();
      if (win && typeof win.removeEventListener === 'function') {
        if (onWinResize) win.removeEventListener('resize', onWinResize);
        win.removeEventListener('lab:langchange', onLangOrSettings);
        win.removeEventListener('lab:settingschange', onLangOrSettings);
        win.removeEventListener('pagehide', disposeStage);
      }
      if (doc && typeof doc.removeEventListener === 'function') {
        doc.removeEventListener('visibilitychange', onVisChange);
      }
      if (sceneHook && typeof sceneHook.dispose === 'function') {
        try { sceneHook.dispose(); } catch (e) { /* 忽略 */ }
      }
      if (orbit && typeof orbit.dispose === 'function') {
        try { orbit.dispose(); } catch (e2) { /* 忽略 */ }
      }
      if (studioEnv && typeof studioEnv.dispose === 'function') {
        studioEnv.dispose();
      }
      if (scene && typeof scene.traverse === 'function') {
        scene.traverse(function (obj) {
          if (obj.geometry && typeof obj.geometry.dispose === 'function') obj.geometry.dispose();
          var mats = Array.isArray(obj.material) ? obj.material : (obj.material ? [obj.material] : []);
          for (var m = 0; m < mats.length; m++) {
            if (mats[m] && mats[m].map && typeof mats[m].map.dispose === 'function') mats[m].map.dispose();
            if (mats[m] && typeof mats[m].dispose === 'function') mats[m].dispose();
          }
        });
      }
      if (renderer) {
        try { renderer.dispose(); } catch (e3) { /* 忽略 */ }
      }
    }

    if (win && typeof win.addEventListener === 'function') {
      win.addEventListener('lab:langchange', onLangOrSettings);
      win.addEventListener('lab:settingschange', onLangOrSettings);
      win.addEventListener('pagehide', disposeStage);
    }
    if (doc && typeof doc.addEventListener === 'function') {
      doc.addEventListener('visibilitychange', onVisChange);
    }
    if (typeof canvas3D.addEventListener === 'function') {
      canvas3D.addEventListener('webglcontextlost', function (ev) {
        if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
        if (!disposed) fallbackTo2D();
      });
    }

    return {
      isWebGL: function () { return webglActive; },
      isVisible: isStageVisible,
      isInViewport: function () { return inViewport; },
      get ready() { return bootPromise || Promise.resolve(false); },
      requestRender: requestRender,
      syncCallouts: syncCallouts,
      tick: tickStage,
      resetView: resetView,
      _stats: function () {
        return {
          renders: renderCount,
          pending: !!pendingRaf,
          is2DFallback: is2DFallbackMode,
          inViewport: inViewport,
          dirtyWhenHidden: dirtyWhenHidden
        };
      },
      dispose: disposeStage
    };
  }

  /**
   * 掛載三年度學測 2D_CHART 精準量測圖表題共用「HTML+KaTeX >=12px 銳利浮標卡片 ＋ SVG 引線」舞台（零 WebGL）
   * 原地移入既有 canvas2D 100% 保留 pointer 點擊／拖曳事件，並精準對齊 114-scene.js surface() 等比例置中座標系
   */
  function mount2DStage(cfg) {
    var o = cfg || {};
    var win = o.window || (typeof window !== 'undefined' ? window : null);
    var doc = o.document || (typeof document !== 'undefined' ? document : null);
    var root = o.root || null;
    var canvas2D = o.canvas2D || null;
    var controlsBox = o.controls || null;
    var s = o.state || {};
    var tr = makeTranslator(o.T, win);
    var logicalW = o.logicalWidth > 0 ? +o.logicalWidth : CANVAS_W;
    var logicalH = o.logicalHeight > 0 ? +o.logicalHeight : 250;
    var hasHint = Array.isArray(o.hint) ? o.hint.length > 0 : !!o.hint;

    if (typeof s.exploded !== 'boolean') s.exploded = false;
    if (typeof s.explodeK !== 'number') s.explodeK = s.exploded ? 1 : 0;

    var disposed = false;
    var pendingRaf = 0;
    var inRenderFrame = false;
    var inCanvasSync = false;
    var forceDirty = false;
    var nextFrameRequested = false;
    var tickPending = false;
    var accumTickDt = 0;
    var prevAnimTs = null;
    var renderCount = 0;
    var inViewport = true;
    var dirtyWhenHidden = false;
    var io = null;

    var ownedExploder = null;
    var extExploder = null;
    var rawExtBtn = null;
    var detailsEl = (root && typeof root.closest === 'function') ? root.closest('details') : null;

    var reqFrame = (win && typeof win.requestAnimationFrame === 'function')
      ? win.requestAnimationFrame.bind(win)
      : (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null);
    var cancelFrame = (win && typeof win.cancelAnimationFrame === 'function')
      ? win.cancelAnimationFrame.bind(win)
      : (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame : null);

    // 綁定或重用拆解按鈕控制器（2D 題不剝除任何按鈕文字）
    var expLabels = o.explodeLabels || {
      off: ['拆解圖表與公式層', 'Explode chart layers', '拆解图表与公式层'],
      on: ['組回圖表全景', 'Reassemble chart', '组回图表全景']
    };
    if (o.explodeBtn && typeof o.explodeBtn === 'object') {
      if (typeof o.explodeBtn.onChange === 'function') {
        extExploder = o.explodeBtn;
        rawExtBtn = o.explodeBtn.button || null;
      } else if (o.explodeBtn._exploderCtrl) {
        extExploder = o.explodeBtn._exploderCtrl;
        rawExtBtn = o.explodeBtn;
      } else {
        rawExtBtn = o.explodeBtn;
        if (typeof rawExtBtn.addEventListener === 'function') {
          rawExtBtn.addEventListener('click', function () { requestRender(); });
        }
      }
    } else if (o.explodeBtn !== false && controlsBox && doc && typeof doc.createElement === 'function') {
      ownedExploder = bindExploder({
        s: s,
        root: root,
        id: o.id ? String(o.id) + '-explode' : '',
        labels: expLabels,
        T: o.T,
        window: win,
        document: doc,
        btn: function (name, onClick) {
          var b = doc.createElement('button');
          b.type = 'button';
          b.textContent = name;
          b.onclick = function () {
            onClick(b);
            requestRender();
          };
          if (controlsBox.firstChild && typeof controlsBox.insertBefore === 'function') {
            controlsBox.insertBefore(b, controlsBox.firstChild);
          } else if (typeof controlsBox.appendChild === 'function') {
            controlsBox.appendChild(b);
          }
          return b;
        },
        render: function () {
          if (typeof o.onLayoutChange === 'function' && !inCanvasSync) {
            o.onLayoutChange({ wide: isWide, width: stageW, height: stageH, state: s });
          }
          requestRender();
        }
      });
      extExploder = ownedExploder;
      rawExtBtn = ownedExploder.button;
    }

    // 2D 舞台在 ?webgl=0 環境下亦保留完整按鈕原名，絕不剝除文字
    if (extExploder && typeof extExploder.restoreLabels === 'function') {
      extExploder.restoreLabels();
    }

    if (!doc || typeof doc.createElement !== 'function' || !root || !canvas2D) {
      s.stage2dOverlay = false;
      s.stage2dWide = false;
      return {
        isWebGL: function () { return false; },
        is2DStage: function () { return false; },
        isWide: function () { return false; },
        isVisible: function () { return false; },
        isInViewport: function () { return false; },
        ready: Promise.resolve(false),
        requestRender: function () {},
        syncCallouts: function () {},
        tick: function () {},
        dispose: function () { disposed = true; if (ownedExploder) ownedExploder.dispose(); },
        _stats: function () { return { renders: 0, pending: false, is2DStage: false, wide: false, inViewport: false, dirtyWhenHidden: false }; }
      };
    }

    injectStageStyles(doc);

    var wrap = doc.createElement('div');
    wrap.className = 'exam-3d-wrap exam-2d-mode';
    if (o.id) wrap.id = String(o.id);
    wrap.setAttribute('data-narrow', '0');

    var stageBox = doc.createElement('div');
    stageBox.className = 'exam-3d-stage exam-3d-canvas-wrap';
    if (logicalW !== CANVAS_W || logicalH !== 250) {
      if (canvas2D.style) canvas2D.style.aspectRatio = logicalW + ' / ' + logicalH;
    }

    var svgOverlay = typeof doc.createElementNS === 'function'
      ? doc.createElementNS(SVG_NS, 'svg')
      : doc.createElement('svg');
    svgOverlay.setAttribute('class', 'exam-3d-svg');
    svgOverlay.setAttribute('aria-hidden', 'true');

    var resetBtn = doc.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'exam-3d-reset';
    resetBtn.hidden = true;
    resetBtn.setAttribute('aria-hidden', 'true');

    var hintEl = doc.createElement('span');
    hintEl.className = 'exam-3d-hint';
    hintEl.setAttribute('aria-hidden', 'true');
    hintEl.hidden = !hasHint;

    var cardsBox = doc.createElement('div');
    cardsBox.className = 'exam-3d-cards';
    cardsBox.setAttribute('data-empty', '1');

    function syncHintText() {
      if (!hasHint) {
        hintEl.hidden = true;
        hintEl.textContent = '';
        return;
      }
      hintEl.hidden = false;
      hintEl.textContent = pickLabelPair(o.hint, tr, win);
    }
    syncHintText();

    // 將 wrap 插入原 canvas2D 所在位置，再將原 canvas2D 原地移入 stageBox，100% 保留指標事件與 ResizeObserver
    if (canvas2D.parentNode && typeof canvas2D.parentNode.insertBefore === 'function') {
      canvas2D.parentNode.insertBefore(wrap, canvas2D);
    } else if (typeof root.insertBefore === 'function' && root.firstChild) {
      root.insertBefore(wrap, root.firstChild);
    } else if (typeof root.appendChild === 'function') {
      root.appendChild(wrap);
    }

    canvas2D.hidden = false;
    stageBox.appendChild(canvas2D);
    stageBox.appendChild(svgOverlay);
    stageBox.appendChild(resetBtn);
    stageBox.appendChild(hintEl);
    wrap.appendChild(stageBox);
    wrap.appendChild(cardsBox);

    var cardNodes = [];
    var cardSigs = [];
    var stageW = 0;
    var stageH = 0;
    var isWide = true;
    var lastNotifiedWide = null;
    var lastNotifiedW = 0;
    var lastNotifiedH = 0;

    s.stage2dOverlay = true;

    function measure2DStageSize() {
      var wr = typeof wrap.getBoundingClientRect === 'function' ? wrap.getBoundingClientRect() : null;
      var w = (wr && wr.width) || wrap.clientWidth || (root && root.clientWidth) || 600;
      var wideNow = w >= WIDE_BREAKPOINT;
      isWide = wideNow;
      s.stage2dWide = wideNow;
      wrap.setAttribute('data-narrow', wideNow ? '0' : '1');
      if (!wideNow && stageBox.style && stageBox.style.minHeight) {
        stageBox.style.minHeight = '';
      }
      var sr = typeof stageBox.getBoundingClientRect === 'function' ? stageBox.getBoundingClientRect() : null;
      var cr = typeof canvas2D.getBoundingClientRect === 'function' ? canvas2D.getBoundingClientRect() : null;
      var defaultH = wideNow ? Math.max(316, Math.round(w * logicalH / logicalW)) : Math.round(w * logicalH / logicalW);
      var h = (sr && sr.height > 0) ? sr.height : (stageBox.clientHeight || ((cr && cr.height > 0) ? cr.height : defaultH));
      stageW = Math.max(1, Math.round(w));
      stageH = Math.max(1, Math.round(h));
    }

    measure2DStageSize();
    lastNotifiedWide = isWide;
    lastNotifiedW = stageW;
    lastNotifiedH = stageH;

    if (extExploder && typeof extExploder.setExternalDriver === 'function') {
      extExploder.setExternalDriver(true);
    }
    if (extExploder && typeof extExploder.onChange === 'function') {
      extExploder.onChange(function () {
        if (!inCanvasSync) requestRender();
      });
    }

    function renderFormulaHtml(formula, subText) {
      var parts = [];
      if (formula) {
        if (win && win.katex && typeof win.katex.renderToString === 'function') {
          try {
            parts.push(win.katex.renderToString(String(formula), { throwOnError: false, displayMode: false }));
          } catch (e) {
            parts.push(sciToSafeHtml(formula));
          }
        } else {
          parts.push(sciToSafeHtml(formula));
        }
      }
      if (subText) {
        parts.push(sciToSafeHtml(subText));
      }
      return parts.join('<span style="opacity:.6;margin:0 5px">\u00b7</span>');
    }

    function clearSvgChildren() {
      while (svgOverlay.firstChild) svgOverlay.removeChild(svgOverlay.firstChild);
    }

    function makeSvgEl(tag, attrs) {
      var el = typeof doc.createElementNS === 'function'
        ? doc.createElementNS(SVG_NS, tag)
        : doc.createElement(tag);
      for (var k in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, k)) {
          el.setAttribute(k, String(attrs[k]));
        }
      }
      return el;
    }

    function notify2DCanvasRedraw() {
      if (inCanvasSync) return;
      inCanvasSync = true;
      try {
        if (extExploder && typeof extExploder._notifyRender === 'function') {
          extExploder._notifyRender();
        } else if (typeof o.onLayoutChange === 'function') {
          o.onLayoutChange({ wide: isWide, width: stageW, height: stageH, state: s });
        }
      } finally {
        inCanvasSync = false;
      }
    }

    function update2DCalloutsNow() {
      measure2DStageSize();
      if (typeof o.getCallouts !== 'function') {
        cardsBox.setAttribute('data-empty', '1');
        clearSvgChildren();
        return;
      }
      var ez = clamp(+s.explodeK || 0, 0, 1);
      var rawList = o.getCallouts({ state: s, ez: ez, wide: isWide }) || [];
      var visibleList = [];
      for (var i = 0; i < rawList.length; i++) {
        var it = rawList[i];
        if (!it) continue;
        if (it.onlyExploded && ez <= 0.04) continue;
        visibleList.push(it);
      }

      if (!visibleList.length) {
        cardsBox.setAttribute('data-empty', '1');
        if (isWide && stageBox.style && stageBox.style.minHeight) stageBox.style.minHeight = '';
        clearSvgChildren();
        return;
      }
      cardsBox.setAttribute('data-empty', '0');

      var fadeAlpha = 1;
      var allOnlyExploded = true;
      for (var j = 0; j < visibleList.length; j++) {
        if (!visibleList[j].onlyExploded) { allOnlyExploded = false; break; }
      }
      if (allOnlyExploded) fadeAlpha = clamp((ez - 0.04) / 0.96, 0, 1);
      cardsBox.style.opacity = String(+fadeAlpha.toFixed(3));
      svgOverlay.style.opacity = String(+fadeAlpha.toFixed(3));

      while (cardNodes.length > visibleList.length) {
        var rem = cardNodes.pop();
        cardSigs.pop();
        if (rem && rem.parentNode) rem.parentNode.removeChild(rem);
      }
      while (cardNodes.length < visibleList.length) {
        var card = doc.createElement('div');
        card.className = 'exam-3d-card';
        cardsBox.appendChild(card);
        cardNodes.push(card);
        cardSigs.push('');
      }

      for (var idx = 0; idx < visibleList.length; idx++) {
        var item = visibleList[idx];
        var col = item.color || '#7ef3df';
        var hi = item.highlight ? '1' : '0';
        var sig = [idx, isWide ? 'W' : 'N', col, hi, item.title || '', item.formula || '', item.sub || ''].join('\x1f');
        if (cardSigs[idx] !== sig) {
          cardSigs[idx] = sig;
          var cNode = cardNodes[idx];
          cNode.setAttribute('data-hi', hi);
          if (cNode.style && typeof cNode.style.setProperty === 'function') {
            cNode.style.setProperty('--c-col', col);
          } else if (cNode.style) {
            cNode.style.borderColor = col;
          }
          var subHtml = renderFormulaHtml(item.formula, item.sub);
          cNode.innerHTML =
            '<div class="exam-3d-title exam-3d-card-title">' +
              '<span class="exam-3d-badge">' + (idx + 1) + '</span>' +
              '<strong>' + sciToSafeHtml(item.title || '') + '</strong>' +
            '</div>' +
            (subHtml ? '<div class="exam-3d-sub">' + subHtml + '</div>' : '');
        }
      }

      // 若寬版右側卡片總高超過 316px，自動撐高 stageBox 避免溢出上下邊界
      if (isWide && stageBox.style && cardsBox.scrollHeight > 0) {
        var neededH = cardsBox.scrollHeight + 16;
        if (neededH > 316) {
          stageBox.style.minHeight = neededH + 'px';
          measure2DStageSize();
        } else if (stageBox.style.minHeight) {
          stageBox.style.minHeight = '';
          measure2DStageSize();
        }
      }

      // 依 114-scene.js surface() 等比例置中公式，將 2D 邏輯座標 (lx, ly) 零誤差映射至 SVG 像素座標 (sx, sy)
      clearSvgChildren();
      svgOverlay.setAttribute('viewBox', '0 0 ' + stageW + ' ' + stageH);

      var stageRect = typeof stageBox.getBoundingClientRect === 'function' ? stageBox.getBoundingClientRect() : null;
      var canvasRect = typeof canvas2D.getBoundingClientRect === 'function' ? canvas2D.getBoundingClientRect() : null;
      var cw = (canvasRect && canvasRect.width > 0) ? canvasRect.width : stageW;
      var ch = (canvasRect && canvasRect.height > 0) ? canvasRect.height : (cw * logicalH / logicalW);
      var offLeft = (canvasRect && stageRect && isFinite(canvasRect.left) && isFinite(stageRect.left))
        ? (canvasRect.left - stageRect.left)
        : 0;
      var offTop = (canvasRect && stageRect && isFinite(canvasRect.top) && isFinite(stageRect.top))
        ? (canvasRect.top - stageRect.top)
        : 0;
      var sc = Math.min(cw / logicalW, ch / logicalH);
      var ox = (cw - logicalW * sc) * 0.5;
      var oy = (ch - logicalH * sc) * 0.5;
      var minSx = offLeft + 13;
      var maxSx = Math.max(minSx, offLeft + cw - 13);
      var minSy = offTop + 13;
      var maxSy = Math.max(minSy, offTop + ch - 13);

      for (var k = 0; k < visibleList.length; k++) {
        var ci = visibleList[k];
        var p = ci.pos;
        if (!p) continue;
        var lx = Array.isArray(p) ? p[0] : p.x;
        var ly = Array.isArray(p) ? p[1] : p.y;
        if (!isFinite(lx) || !isFinite(ly)) continue;

        var sx = clamp(offLeft + ox + lx * sc, minSx, maxSx);
        var sy = clamp(offTop + oy + ly * sc, minSy, maxSy);
        var cColor = ci.color || '#7ef3df';

        if (isWide) {
          var cardEl = cardNodes[k];
          var cr = (cardEl && typeof cardEl.getBoundingClientRect === 'function') ? cardEl.getBoundingClientRect() : null;
          var tx = stageW - Math.min(stageW * 0.43, 246) - 12;
          var ty = ((k + 0.5) / visibleList.length) * stageH;
          if (stageRect && cr && cr.width > 0 && cr.height > 0) {
            tx = Math.max(24, cr.left - stageRect.left - 3);
            ty = cr.top - stageRect.top + cr.height * 0.5;
          }
          var elbowX = Math.min(tx - 8, Math.max(sx + 10, tx - 22));
          var pts = sx.toFixed(1) + ',' + sy.toFixed(1) + ' ' +
                    elbowX.toFixed(1) + ',' + ty.toFixed(1) + ' ' +
                    tx.toFixed(1) + ',' + ty.toFixed(1);
          svgOverlay.appendChild(makeSvgEl('circle', { cx: sx.toFixed(1), cy: sy.toFixed(1), r: '5.2', fill: cColor, 'fill-opacity': '0.25' }));
          svgOverlay.appendChild(makeSvgEl('circle', { cx: sx.toFixed(1), cy: sy.toFixed(1), r: '2.6', fill: cColor }));
          svgOverlay.appendChild(makeSvgEl('polyline', {
            points: pts,
            fill: 'none',
            stroke: cColor,
            'stroke-width': ci.highlight ? '1.6' : '1.25',
            'stroke-dasharray': '3.5 2.5',
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round'
          }));
        } else {
          svgOverlay.appendChild(makeSvgEl('circle', { cx: sx.toFixed(1), cy: sy.toFixed(1), r: '12', fill: '#06131e', 'fill-opacity': '0.92', stroke: cColor, 'stroke-width': '1.8' }));
          var numEl = makeSvgEl('text', {
            x: sx.toFixed(1),
            y: (sy + 4.2).toFixed(1),
            'text-anchor': 'middle',
            fill: '#ffffff',
            'font-size': '12',
            'font-weight': '800',
            'font-family': 'system-ui, sans-serif'
          });
          numEl.textContent = String(k + 1);
          svgOverlay.appendChild(numEl);
        }
      }
    }

    function syncViewportRectFallback() {
      if (!win || typeof win.innerHeight !== 'number' || win.innerHeight <= 0) return;
      if (!wrap || wrap.hidden || typeof wrap.getBoundingClientRect !== 'function') return;
      var r = wrap.getBoundingClientRect();
      if (!r || (r.width <= 0 && r.height <= 0)) return;
      var maxW = typeof win.innerWidth === 'number' && win.innerWidth > 0 ? win.innerWidth : 99999;
      inViewport = r.bottom > 0 && r.top < win.innerHeight && r.right > 0 && r.left < maxW;
    }

    function isStageVisible() {
      if (disposed) return false;
      if (doc && doc.hidden) return false;
      var det = detailsEl || (root && typeof root.closest === 'function' ? root.closest('details') : null);
      if (det && !det.open) return false;
      if (!inViewport) return false;
      return true;
    }

    syncViewportRectFallback();
    var lastVisibleState = isStageVisible();

    function snapExploderIfHidden() {
      if (extExploder && typeof extExploder._snapToTarget === 'function') {
        extExploder._snapToTarget();
      } else if (typeof s.exploded === 'boolean') {
        s.explodeK = s.exploded ? 1 : 0;
      }
    }

    function handleVisibilityTransition() {
      if (disposed) return;
      var nowVis = isStageVisible();
      if (!nowVis) {
        if (pendingRaf && cancelFrame) {
          cancelFrame(pendingRaf);
          pendingRaf = 0;
          prevAnimTs = null;
          dirtyWhenHidden = true;
        }
        snapExploderIfHidden();
        if (forceDirty || tickPending) {
          dirtyWhenHidden = true;
          forceDirty = false;
          tickPending = false;
          accumTickDt = 0;
        }
      }
      if (nowVis === lastVisibleState) return;
      lastVisibleState = nowVis;
      if (nowVis) {
        var prevW = isWide;
        measure2DStageSize();
        if (prevW !== isWide && typeof o.onLayoutChange === 'function') {
          lastNotifiedWide = isWide;
          lastNotifiedW = stageW;
          lastNotifiedH = stageH;
          o.onLayoutChange({ wide: isWide, width: stageW, height: stageH, state: s });
        }
        if (dirtyWhenHidden) {
          dirtyWhenHidden = false;
          notify2DCanvasRedraw();
          requestRender();
        }
      }
      if (typeof o.onVisibilityChange === 'function') {
        try { o.onVisibilityChange(nowVis); } catch (eVis) { /* 忽略 */ }
      }
    }

    function scheduleFrameIfNeeded() {
      if (disposed) return;
      if (!isStageVisible()) {
        snapExploderIfHidden();
        dirtyWhenHidden = true;
        return;
      }
      if (!reqFrame) {
        renderFrame(Date.now());
        return;
      }
      if (!pendingRaf) {
        pendingRaf = reqFrame(renderFrame);
      }
    }

    function renderFrame(now) {
      pendingRaf = 0;
      if (disposed || !isStageVisible()) {
        if (!disposed) {
          snapExploderIfHidden();
          if (forceDirty || tickPending) dirtyWhenHidden = true;
        }
        prevAnimTs = null;
        forceDirty = false;
        tickPending = false;
        accumTickDt = 0;
        return;
      }

      var ts = typeof now === 'number' ? now : Date.now();
      var wallDt = prevAnimTs === null ? (1 / 60) : Math.min(0.1, Math.max(0, (ts - prevAnimTs) / 1000));
      prevAnimTs = ts;
      var stepDt = tickPending && accumTickDt > 0 ? Math.min(0.1, accumTickDt) : wallDt;

      var wasForceDirty = forceDirty;
      forceDirty = false;
      tickPending = false;
      accumTickDt = 0;
      nextFrameRequested = false;
      inRenderFrame = true;

      var exploderMoving = false;
      var beforeK = +s.explodeK || 0;

      try {
        if (extExploder && typeof extExploder._stepFromStage === 'function') {
          exploderMoving = !!extExploder._stepFromStage(stepDt);
        }
        var afterK = +s.explodeK || 0;
        if (exploderMoving || Math.abs(afterK - beforeK) > 1e-6) {
          notify2DCanvasRedraw();
        }
      } finally {
        inRenderFrame = false;
      }

      if (wasForceDirty || exploderMoving || Math.abs((+s.explodeK || 0) - beforeK) > 1e-6) {
        update2DCalloutsNow();
        renderCount++;
      }

      if ((exploderMoving || nextFrameRequested || forceDirty || tickPending) && isStageVisible()) {
        scheduleFrameIfNeeded();
      } else {
        prevAnimTs = null;
      }
    }

    function requestRender() {
      if (disposed) return;
      if (inCanvasSync) return;
      if (!isStageVisible()) {
        snapExploderIfHidden();
        dirtyWhenHidden = true;
        return;
      }
      if (inRenderFrame) {
        nextFrameRequested = true;
        return;
      }
      forceDirty = true;
      scheduleFrameIfNeeded();
    }

    function syncCallouts() {
      if (disposed) return;
      if (!isStageVisible()) {
        dirtyWhenHidden = true;
        return;
      }
      if (pendingRaf || inRenderFrame) return;
      update2DCalloutsNow();
      renderCount++;
    }

    function tickStage(dt) {
      if (disposed) return;
      if (!isStageVisible()) {
        snapExploderIfHidden();
        dirtyWhenHidden = true;
        return;
      }
      var safeDt = isFinite(dt) && dt > 0 ? Math.min(0.1, dt) : 0;
      if (inRenderFrame) {
        nextFrameRequested = true;
        return;
      }
      tickPending = true;
      accumTickDt = Math.min(0.1, accumTickDt + safeDt);
      scheduleFrameIfNeeded();
    }

    function onDetailsToggle() {
      if (disposed) return;
      if (!detailsEl || detailsEl.open) {
        syncViewportRectFallback();
        dirtyWhenHidden = true;
      }
      handleVisibilityTransition();
    }
    if (detailsEl && typeof detailsEl.addEventListener === 'function') {
      detailsEl.addEventListener('toggle', onDetailsToggle);
    }

    var IOCtor = o.IntersectionObserver
      || (win && win.IntersectionObserver)
      || (typeof IntersectionObserver === 'function' ? IntersectionObserver : null);
    if (typeof IOCtor === 'function') {
      try {
        io = new IOCtor(function (entries) {
          if (disposed || !entries || !entries.length) return;
          var entry = entries[entries.length - 1];
          var nextIn = !!(entry && (entry.isIntersecting || entry.intersectionRatio > 0));
          if (nextIn !== inViewport) {
            inViewport = nextIn;
            handleVisibilityTransition();
          }
        }, { threshold: 0 });
        if (io && typeof io.observe === 'function') {
          io.observe(wrap);
        }
      } catch (eIo) {
        io = null;
        inViewport = true;
      }
    }

    var ro = null;
    var onWinResize = null;
    function handleResize() {
      if (disposed) return;
      measure2DStageSize();
      var changed = (isWide !== lastNotifiedWide) || (stageW !== lastNotifiedW) || (stageH !== lastNotifiedH);
      if (changed) {
        lastNotifiedWide = isWide;
        lastNotifiedW = stageW;
        lastNotifiedH = stageH;
        if (typeof o.onLayoutChange === 'function' && !inCanvasSync) {
          inCanvasSync = true;
          try {
            o.onLayoutChange({ wide: isWide, width: stageW, height: stageH, state: s });
          } finally {
            inCanvasSync = false;
          }
        }
      }
      requestRender();
    }

    var ROCtor = o.ResizeObserver
      || (win && win.ResizeObserver)
      || (typeof ResizeObserver === 'function' ? ResizeObserver : null);
    if (typeof ROCtor === 'function') {
      ro = new ROCtor(handleResize);
      ro.observe(wrap);
    } else if (win && typeof win.addEventListener === 'function') {
      onWinResize = handleResize;
      win.addEventListener('resize', onWinResize);
    }

    function onLangOrSettings() {
      if (disposed) return;
      syncHintText();
      cardSigs = cardSigs.map(function () { return ''; });
      requestRender();
    }

    function onVisChange() {
      if (disposed) return;
      if (!(doc && doc.hidden)) {
        dirtyWhenHidden = true;
      }
      handleVisibilityTransition();
    }

    function disposeStage() {
      if (disposed) return;
      disposed = true;
      if (pendingRaf && cancelFrame) cancelFrame(pendingRaf);
      pendingRaf = 0;
      if (extExploder && !ownedExploder && typeof extExploder.setExternalDriver === 'function') {
        extExploder.setExternalDriver(false);
      }
      if (ownedExploder) ownedExploder.dispose();
      if (detailsEl && typeof detailsEl.removeEventListener === 'function') {
        detailsEl.removeEventListener('toggle', onDetailsToggle);
      }
      if (io && typeof io.disconnect === 'function') {
        io.disconnect();
        io = null;
      }
      if (ro) ro.disconnect();
      if (win && typeof win.removeEventListener === 'function') {
        if (onWinResize) win.removeEventListener('resize', onWinResize);
        win.removeEventListener('lab:langchange', onLangOrSettings);
        win.removeEventListener('lab:settingschange', onLangOrSettings);
        win.removeEventListener('pagehide', disposeStage);
      }
      if (doc && typeof doc.removeEventListener === 'function') {
        doc.removeEventListener('visibilitychange', onVisChange);
      }
    }

    if (win && typeof win.addEventListener === 'function') {
      win.addEventListener('lab:langchange', onLangOrSettings);
      win.addEventListener('lab:settingschange', onLangOrSettings);
      win.addEventListener('pagehide', disposeStage);
    }
    if (doc && typeof doc.addEventListener === 'function') {
      doc.addEventListener('visibilitychange', onVisChange);
    }

    // 初次繪製浮標（若舞台當前可見則立即同步繪出首幀，否則標記待繪零 rAF）
    if (isStageVisible()) {
      update2DCalloutsNow();
      renderCount++;
    } else {
      dirtyWhenHidden = true;
    }

    return {
      isWebGL: function () { return false; },
      is2DStage: function () { return true; },
      isWide: function () { return isWide; },
      isVisible: isStageVisible,
      isInViewport: function () { return inViewport; },
      ready: Promise.resolve(true),
      requestRender: requestRender,
      syncCallouts: syncCallouts,
      tick: tickStage,
      dispose: disposeStage,
      _stats: function () {
        return {
          renders: renderCount,
          pending: !!pendingRaf,
          is2DStage: true,
          wide: isWide,
          inViewport: inViewport,
          dirtyWhenHidden: dirtyWhenHidden
        };
      }
    };
  }

  function rrectPath(g, x, y, w, h, r) {
    if (w < 0) { x += w; w = -w; }
    if (h < 0) { y += h; h = -h; }
    var rad = Math.max(0, Math.min(+r || 0, w / 2, h / 2));
    g.beginPath();
    if (!rad) {
      g.rect(x, y, w, h);
      return;
    }
    g.moveTo(x + rad, y);
    g.arcTo(x + w, y, x + w, y + h, rad);
    g.arcTo(x + w, y + h, x, y + h, rad);
    g.arcTo(x, y + h, x, y, rad);
    g.arcTo(x, y, x + w, y, rad);
    g.closePath();
  }

  /**
   * 解析含 ^{...}／^x／_{...}／_x 的字串為 [[文字, 上下標類型], ...]（0 一般、-1 上標、1 下標）
   */
  function parseSciRuns(str) {
    var s = String(str == null ? '' : str);
    var parts = [];
    var re = /([\^_])(\{[^}]*\}|[^\s\u00d7\u00b7\u00f7/()=,\uff0c]+)/g;
    var last = 0;
    var m;
    while ((m = re.exec(s)) !== null) {
      if (m.index > last) parts.push([s.slice(last, m.index), 0]);
      parts.push([m[2].replace(/^\{|\}$/g, ''), m[1] === '^' ? -1 : 1]);
      last = re.lastIndex;
    }
    if (last < s.length) parts.push([s.slice(last), 0]);
    if (!parts.length) parts.push(['', 0]);
    return parts;
  }

  function fontSpec(size, weight, kind, family) {
    var sz = kind ? +(size * 0.66).toFixed(2) : +size.toFixed(2);
    return weight + ' ' + sz + 'px ' + family;
  }

  function measureRuns(g, runs, size, weight, family) {
    var total = 0;
    var widths = [];
    for (var i = 0; i < runs.length; i++) {
      g.font = fontSpec(size, weight, runs[i][1], family);
      var w = g.measureText(runs[i][0]).width;
      widths.push(w);
      total += w;
    }
    return { total: total, widths: widths };
  }

  function truncateRunsToFit(g, runs, maxW, size, weight, family) {
    g.font = fontSpec(size, weight, 0, family);
    var ell = '\u2026';
    var ellW = g.measureText(ell).width;
    var budget = Math.max(0, maxW - ellW);
    var out = [];
    var used = 0;
    for (var i = 0; i < runs.length; i++) {
      var txt = runs[i][0];
      var kind = runs[i][1];
      g.font = fontSpec(size, weight, kind, family);
      var rw = g.measureText(txt).width;
      if (used + rw <= budget) {
        out.push([txt, kind]);
        used += rw;
      } else {
        var sub = '';
        for (var c = 0; c < txt.length; c++) {
          var cand = sub + txt.charAt(c);
          if (used + g.measureText(cand).width > budget) break;
          sub = cand;
        }
        if (sub) out.push([sub, kind]);
        break;
      }
    }
    out.push([ell, 0]);
    return out;
  }

  function drawFittedSciText(g, text, x, baselineY, maxW, color, baseSize, minSize, weight, family) {
    var runs = parseSciRuns(text);
    var size = baseSize;
    var m = measureRuns(g, runs, size, weight, family);
    var truncated = false;
    if (m.total > maxW && m.total > 0) {
      size = Math.max(minSize, baseSize * (maxW / m.total));
      m = measureRuns(g, runs, size, weight, family);
      if (m.total > maxW + 0.5) {
        runs = truncateRunsToFit(g, runs, maxW, size, weight, family);
        m = measureRuns(g, runs, size, weight, family);
        truncated = true;
      }
    }
    var pos = x;
    g.textAlign = 'left';
    g.fillStyle = color;
    for (var i = 0; i < runs.length; i++) {
      var t = runs[i][0];
      var k = runs[i][1];
      g.font = fontSpec(size, weight, k, family);
      var dy = k < 0 ? -size * 0.38 : (k > 0 ? size * 0.24 : 0);
      g.fillText(t, pos, baselineY + dy);
      pos += m.widths[i];
    }
    return { fontSize: +size.toFixed(2), width: +m.total.toFixed(2), rightEdge: +(x + m.total).toFixed(2), truncated: truncated };
  }

  /**
   * 繪製拆解軸線虛線導引
   */
  function drawAxisGuide(g, cx, yTop, yBot, ez, color) {
    var alpha = clamp(+ez || 0, 0, 1);
    if (alpha <= 0.001 || !g) return;
    g.save();
    g.globalAlpha = (g.globalAlpha == null ? 1 : g.globalAlpha) * 0.36 * alpha;
    g.beginPath();
    if (typeof g.setLineDash === 'function') g.setLineDash([4, 4]);
    g.strokeStyle = color || '#7ef3df';
    g.lineWidth = 1.2;
    g.moveTo(cx, yTop);
    g.lineTo(cx, yBot);
    g.stroke();
    if (typeof g.setLineDash === 'function') g.setLineDash([]);
    g.restore();
  }

  function detectCanvasDisplayWidth(g, opts) {
    var o = opts || {};
    if (o.displayWidth > 0) return o.displayWidth;
    var cv = o.canvas || (g && g.canvas) || null;
    if (!cv) return 0;
    if (typeof cv.getBoundingClientRect === 'function') {
      var r = cv.getBoundingClientRect();
      if (r && r.width > 0) return r.width;
    }
    return cv.clientWidth || 0;
  }

  /**
   * 於 460×250 畫布右側繪製隨 ez 淡入的分層構造引線與深色磨砂資訊卡
   * 支援窄螢幕（實際顯示寬度 < 500 px）自動切換「單行精簡大字模式」（邏輯字級 16px，使 390px 手機實際字高 ≥ 11.5 CSS px）
   */
  function drawCalloutRows(g, rows, ez, opts) {
    var alpha = clamp(+ez || 0, 0, 1);
    if (alpha <= 0.001 || !g || !Array.isArray(rows) || !rows.length) return [];
    var o = opts || {};
    var dispW = detectCanvasDisplayWidth(g, o);
    var compactNarrow = dispW > 0 && dispW < 500;

    var canvasW = o.canvasWidth > 0 ? o.canvasWidth : CANVAS_W;
    var rightMargin = o.rightMargin != null ? o.rightMargin : 6;
    var bx = o.bx != null ? o.bx : (compactNarrow ? 196 : 212);
    var rawBw = o.bw != null ? o.bw : (compactNarrow ? 258 : 240);
    var bw = Math.max(60, Math.min(rawBw, canvasW - bx - rightMargin));
    var defaultBh = rows.length <= 4 ? 34 : (rows.length === 5 ? 32 : Math.max(22, Math.min(28, Math.floor(224 / rows.length))));
    var bh = o.bh > 0 ? o.bh : defaultBh;
    var padX = o.padX != null ? o.padX : (compactNarrow ? 8 : 9);
    var maxTextW = Math.max(24, bw - padX * 2);
    var boost = (typeof window !== 'undefined' && window.ExamScene && window.ExamScene.kit && typeof window.ExamScene.kit.tb === 'function')
      ? window.ExamScene.kit.tb()
      : 1;
    var baseSize = (o.fontSize > 0 ? o.fontSize : (compactNarrow ? 16.0 : 13.2)) * boost;
    var minSize = o.minFontSize > 0 ? o.minFontSize : (compactNarrow ? 14.0 : 10.5);
    var weight = o.fontWeight || (compactNarrow ? '700' : '600');
    var family = o.fontFamily || 'system-ui, -apple-system, "Segoe UI", sans-serif';
    var metrics = [];

    g.save();
    g.globalAlpha = (g.globalAlpha == null ? 1 : g.globalAlpha) * alpha;

    for (var i = 0; i < rows.length; i++) {
      var item = rows[i];
      if (!item) continue;
      var isArr = Array.isArray(item);
      var ry = isArr ? item[0] : item.y;
      var x0 = isArr ? item[1] : item.x0;
      var col = (isArr ? item[2] : item.color) || '#f3f9fa';
      var rawTxt = isArr ? item[3] : item.text;
      var extra = isArr ? (item[4] || {}) : item;
      var anchorY = extra.anchorY != null ? extra.anchorY : ry;
      var hi = !!extra.highlight;
      var subLine = extra.sub || '';
      var lines = String(rawTxt == null ? '' : rawTxt).split('\n');
      var headTxt = compactNarrow && extra.shortText ? String(extra.shortText) : lines[0];
      if (!subLine && lines.length > 1) subLine = lines.slice(1).join(' ');
      var by = ry - bh / 2;

      // 1. 錨點小光點與虛線引線
      if (isFinite(x0) && isFinite(anchorY)) {
        g.save();
        g.fillStyle = col;
        g.globalAlpha *= 0.26;
        g.beginPath();
        g.arc(x0, anchorY, 4.4, 0, Math.PI * 2);
        g.fill();
        g.restore();

        g.beginPath();
        g.fillStyle = col;
        g.arc(x0, anchorY, 2.2, 0, Math.PI * 2);
        g.fill();

        g.beginPath();
        if (typeof g.setLineDash === 'function') g.setLineDash([3, 2.5]);
        g.strokeStyle = col;
        g.lineWidth = hi ? 1.45 : 1.15;
        g.moveTo(x0, anchorY);
        if (Math.abs(anchorY - ry) > 1.5) {
          var elbowX = bx - Math.min(14, Math.max(6, (bx - x0) * 0.28));
          g.lineTo(elbowX, ry);
        }
        g.lineTo(bx - 3, ry);
        g.stroke();
        if (typeof g.setLineDash === 'function') g.setLineDash([]);
      }

      // 2. 深色磨砂圓角資訊卡
      g.save();
      rrectPath(g, bx, by, bw, bh, 6);
      g.shadowColor = 'rgba(0,0,0,0.36)';
      g.shadowBlur = 8;
      g.shadowOffsetY = 2;
      g.fillStyle = hi ? 'rgba(12,42,56,0.95)' : 'rgba(8,22,34,0.92)';
      g.fill();
      g.shadowColor = 'transparent';
      g.shadowBlur = 0;
      g.shadowOffsetY = 0;
      if (typeof g.createLinearGradient === 'function') {
        var sh = g.createLinearGradient(0, by, 0, by + bh);
        sh.addColorStop(0, 'rgba(255,255,255,0.09)');
        sh.addColorStop(0.5, 'rgba(255,255,255,0.01)');
        sh.addColorStop(1, 'rgba(0,0,0,0.16)');
        g.fillStyle = sh;
        g.fill();
      }
      g.strokeStyle = col;
      g.lineWidth = hi ? 1.6 : 1.1;
      g.stroke();
      g.restore();

      // 3. 文字渲染：寬螢幕支援主副雙行；窄螢幕 (<500px) 單行精簡大字模式
      var m;
      if (!compactNarrow && subLine && bh >= 30) {
        m = drawFittedSciText(g, headTxt, bx + padX, ry - 2.5, maxTextW, col, Math.min(baseSize, 12.4 * boost), minSize, '700', family);
        drawFittedSciText(g, subLine, bx + padX, ry + 11.5, maxTextW, '#dceef5', Math.min(baseSize * 0.88, 11.4 * boost), 10.2, '500', family);
      } else {
        m = drawFittedSciText(g, headTxt, bx + padX, ry + baseSize * 0.34, maxTextW, col, baseSize, minSize, weight, family);
      }
      metrics.push({
        index: i,
        compactNarrow: compactNarrow,
        boxRight: +(bx + bw).toFixed(2),
        textRight: m.rightEdge,
        fontSize: m.fontSize,
        width: m.width,
        truncated: m.truncated
      });
    }

    g.restore();
    return metrics;
  }

  /**
   * 輔助靜態檢查：確認題目程式碼無後顧正規式、無禁用 Unicode 上下標字元，且具備雙態無障礙按鈕支援
   */
  function auditQuestionSource(codeStr) {
    var src = String(codeStr || '');
    var issues = [];
    if (LOOKBEHIND_RE.test(src)) {
      issues.push('lookbehind-regex: 不可使用正負向後顧正規式（Safari 16.3 以前不支援）');
    }
    var trackIdx = src.indexOf('/* tracks:start');
    var codePart = trackIdx >= 0 ? src.slice(0, trackIdx) : src;
    if (FORBIDDEN_SUPSUB_RE.test(codePart)) {
      issues.push('unicode-supsub: 不可使用 Unicode 上下標或組合箭頭字元，畫布請用 ^{...}/_{...}，HTML 請用 <sup>/<sub> 或 KaTeX');
    }
    var usesExploder = src.indexOf('ExamExplodeKit.bindExploder') >= 0 ||
      src.indexOf('ExamExplodeKit.mount3DStage') >= 0 ||
      src.indexOf('ExamExplodeKit.mount2DStage') >= 0 ||
      src.indexOf('aria-pressed') >= 0;
    if ((src.indexOf('explode') >= 0 || src.indexOf('exploded') >= 0) && !usesExploder) {
      issues.push('missing-aria-pressed: 拆解切換鈕必須透過 ExamExplodeKit 建立或明確維護 aria-pressed 雙態屬性');
    }
    return {
      ok: issues.length === 0,
      issues: issues
    };
  }

  var api = {
    CANVAS_WIDTH: CANVAS_W,
    WIDE_BREAKPOINT: WIDE_BREAKPOINT,
    DEFAULT_NARROW_STAGE_H: DEFAULT_NARROW_STAGE_H,
    DEFAULT_NARROW_DIST_SCALE: DEFAULT_NARROW_DIST_SCALE,
    easeInOutCubic: easeInOutCubic,
    lerp: lerp,
    strip3DText: strip3DText,
    isReducedMotion: isReducedMotion,
    bindExploder: bindExploder,
    mount3DStage: mount3DStage,
    mount2DStage: mount2DStage,
    drawAxisGuide: drawAxisGuide,
    drawCalloutRows: drawCalloutRows,
    auditQuestionSource: auditQuestionSource,
    _parseSciRuns: parseSciRuns
  };

  if (typeof window !== 'undefined') window.ExamExplodeKit = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
