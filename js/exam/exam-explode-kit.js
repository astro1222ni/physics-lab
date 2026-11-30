/*
 * exam-explode-kit.js — 三年度（113／114／115）物理學測互動詳解共用「一鍵分層拆解與三語引線標示」底座套件
 *
 * 對齊 114-Q27 標竿規格（純 ES2019 相容語法，無後顧正規式與 Unicode 上下標字元）：
 *   1. ExamExplodeKit.bindExploder({ s, btn, T, render, root, id, labels, duration, autoLoop, onToggle })
 *      - 初始化 s.exploded = false、s.explodeK = 0
 *      - 建立 ≥ 44×44 px 無障礙雙態按鈕（aria-pressed="false"，支援繁／簡／英三語即時切換與 lab:langchange 同步）
 *      - 內建 easeInOutCubic 平滑緩動（預設 0.56 s）與 prefers-reduced-motion 一步到位支援
 *      - 支援按需 requestAnimationFrame 過渡（靜止時 0 CPU 消耗）或由外部既有動畫迴圈呼叫 step(dt)
 *   2. ExamExplodeKit.drawCalloutRows(g, rows, ez, opts)
 *      - 於 460×250 邏輯畫布繪製隨拆解進度 ez 淡入的高對比深色磨砂圓角資訊卡＋虛線引線＋錨點光點
 *      - 支援 ^{...}／^x／_{...}／_x 真上下標渲染，並內建 measureText 防溢字保護（超寬自動微縮字級至下限 10.5 px 或安全裁整，絕不超出 460 px 右緣）
 *   3. ExamExplodeKit.drawAxisGuide(g, cx, yTop, yBot, ez, color)
 *      - 繪製拆解層間的對齊虛線軸
 *   4. ExamExplodeKit.auditQuestionSource(codeStr)
 *      - 靜態檢查題目原始碼是否誤用後顧正規式、禁用 Unicode 上下標字元或缺少無障礙雙態屬性
 */
(function () {
  'use strict';

  var CANVAS_W = 460;
  var DEFAULT_DURATION = 0.56;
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
    var offPair = labels.off || ['拆解內部構造', 'Explode layers', '拆解内部构造'];
    var onPair = labels.on || ['組回原狀', 'Reassemble', '组回原状'];

    s.exploded = !!o.initialExploded;
    var rawK = s.exploded ? 1 : 0;
    s.explodeK = rawK;

    var rafId = 0;
    var prevTs = null;
    var disposed = false;
    var useAutoLoop = o.autoLoop !== false;
    var reqFrame = (win && typeof win.requestAnimationFrame === 'function')
      ? win.requestAnimationFrame.bind(win)
      : (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : null);
    var cancelFrame = (win && typeof win.cancelAnimationFrame === 'function')
      ? win.cancelAnimationFrame.bind(win)
      : (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame : null);

    function labelFor(isOn) {
      return pickLabelPair(isOn ? onPair : offPair, tr, win);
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
        rawK = tgt;
        s.explodeK = tgt;
        return false;
      }
      var safeDt = isFinite(dt) && dt > 0 ? Math.min(0.1, dt) : 0;
      if (Math.abs(rawK - tgt) <= 1e-4) {
        rawK = tgt;
        s.explodeK = tgt;
        return false;
      }
      if (safeDt > 0) {
        rawK = clamp(rawK + (tgt > rawK ? 1 : -1) * (safeDt / duration), 0, 1);
        s.explodeK = Math.abs(rawK - tgt) <= 1e-4 ? tgt : easeInOutCubic(rawK);
      }
      return Math.abs(rawK - tgt) > 1e-4;
    }

    function tickAuto(now) {
      rafId = 0;
      if (disposed) return;
      if (isContainerPaused()) {
        prevTs = null;
        return;
      }
      var dt = prevTs === null ? (1 / 60) : Math.min(0.1, Math.max(0, (now - prevTs) / 1000));
      prevTs = now;
      var moving = step(dt);
      render();
      if (moving && reqFrame && !disposed) {
        rafId = reqFrame(tickAuto);
      } else {
        prevTs = null;
      }
    }

    function ensureAutoLoop() {
      if (!useAutoLoop || disposed || !reqFrame) return;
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

    function setExploded(next, immediate) {
      if (disposed) return;
      s.exploded = !!next;
      syncButtonText();
      if (immediate || isReducedMotion(win)) {
        stopAnim();
        rawK = s.exploded ? 1 : 0;
        s.explodeK = rawK;
      } else {
        ensureAutoLoop();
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

    return {
      button: button,
      step: function (dt) {
        // 外部自帶每幀動畫迴圈呼叫 step(dt) 時，自動停用內建 rAF 避免重複推進
        if (rafId) stopAnim();
        useAutoLoop = false;
        return step(dt);
      },
      setExploded: setExploded,
      toggle: function () { setExploded(!s.exploded, false); },
      isExploded: function () { return !!s.exploded; },
      progress: function () { return s.explodeK; },
      relabel: onLangChange,
      dispose: function () {
        disposed = true;
        stopAnim();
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

  /**
   * 於 460×250 畫布右側繪製隨 ez 淡入的分層構造引線與深色磨砂資訊卡（含防溢字保護）
   */
  function drawCalloutRows(g, rows, ez, opts) {
    var alpha = clamp(+ez || 0, 0, 1);
    if (alpha <= 0.001 || !g || !Array.isArray(rows) || !rows.length) return [];
    var o = opts || {};
    var canvasW = o.canvasWidth > 0 ? o.canvasWidth : CANVAS_W;
    var rightMargin = o.rightMargin != null ? o.rightMargin : 6;
    var bx = o.bx != null ? o.bx : 212;
    var rawBw = o.bw != null ? o.bw : 240;
    var bw = Math.max(60, Math.min(rawBw, canvasW - bx - rightMargin));
    var defaultBh = rows.length <= 4 ? 34 : (rows.length === 5 ? 32 : Math.max(22, Math.min(28, Math.floor(224 / rows.length))));
    var bh = o.bh > 0 ? o.bh : defaultBh;
    var padX = o.padX != null ? o.padX : 9;
    var maxTextW = Math.max(24, bw - padX * 2);
    var boost = (typeof window !== 'undefined' && window.ExamScene && window.ExamScene.kit && typeof window.ExamScene.kit.tb === 'function')
      ? window.ExamScene.kit.tb()
      : 1;
    var baseSize = (o.fontSize > 0 ? o.fontSize : 13.2) * boost;
    var minSize = o.minFontSize > 0 ? o.minFontSize : 10.5;
    var weight = o.fontWeight || '600';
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
      var txt = isArr ? item[3] : item.text;
      var extra = isArr ? (item[4] || {}) : item;
      var anchorY = extra.anchorY != null ? extra.anchorY : ry;
      var hi = !!extra.highlight;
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

      // 3. 防溢字與真上下標文字渲染
      var m = drawFittedSciText(g, txt, bx + padX, ry + baseSize * 0.34, maxTextW, col, baseSize, minSize, weight, family);
      metrics.push({
        index: i,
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
      issues.push('unicode-supsub: 不可使用 Unicode 上下標或組合箭頭字元，畫布請用 ^{...}/_{...}，HTML 請用 <sup>/<sub>');
    }
    var usesExploder = src.indexOf('ExamExplodeKit.bindExploder') >= 0 || src.indexOf('aria-pressed') >= 0;
    if ((src.indexOf('explode') >= 0 || src.indexOf('exploded') >= 0) && !usesExploder) {
      issues.push('missing-aria-pressed: 拆解切換鈕必須透過 ExamExplodeKit.bindExploder 建立或明確維護 aria-pressed 雙態屬性');
    }
    return {
      ok: issues.length === 0,
      issues: issues
    };
  }

  var api = {
    CANVAS_WIDTH: CANVAS_W,
    easeInOutCubic: easeInOutCubic,
    lerp: lerp,
    isReducedMotion: isReducedMotion,
    bindExploder: bindExploder,
    drawAxisGuide: drawAxisGuide,
    drawCalloutRows: drawCalloutRows,
    auditQuestionSource: auditQuestionSource,
    _parseSciRuns: parseSciRuns
  };

  if (typeof window !== 'undefined') window.ExamExplodeKit = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
