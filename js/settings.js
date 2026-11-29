/* 11/21 舊瀏覽器相容（試玩串跨瀏覽器報告，physics-lab-playtest-claude 的 報告/10-跨瀏覽器）：
 * 補上 Chrome／Edge 86、Safari／iOS 14、Firefox 79 缺的四個函式，全站每頁最先載入這支，所以放最前面。
 * 新瀏覽器本來就有，這段什麼都不做。 */
(function () {
  function def(p, k, v) { if (p && !p[k]) Object.defineProperty(p, k, { value: v, configurable: true, writable: true }); }
  def(Object, 'hasOwn', function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); });
  function at(n) { n = Math.trunc(n) || 0; if (n < 0) n += this.length; return n < 0 || n >= this.length ? undefined : this[n]; }
  def(Array.prototype, 'at', at); def(String.prototype, 'at', at);
  if (typeof Int8Array !== 'undefined') def(Object.getPrototypeOf(Int8Array.prototype), 'at', at);
  def(String.prototype, 'replaceAll', function (s, r) {
    if (s instanceof RegExp) { if (!s.global) throw new TypeError('replaceAll must be called with a global RegExp'); return this.replace(s, r); }
    return this.replace(new RegExp(String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), r);
  });
  function replaceChildren() { while (this.lastChild) this.removeChild(this.lastChild); this.append.apply(this, arguments); }
  if (typeof Element !== 'undefined') def(Element.prototype, 'replaceChildren', replaceChildren);
  if (typeof Document !== 'undefined') def(Document.prototype, 'replaceChildren', replaceChildren);
  if (typeof DocumentFragment !== 'undefined') def(DocumentFragment.prototype, 'replaceChildren', replaceChildren);
})();
/*
 * settings.js — 齒輪設定：語言（繁體／简体／English）、字體大小、外觀（淺色／深色）
 *
 * 放在每頁 <head> 裡（不要加 defer），才能在畫面出現前套用設定，避免閃爍。
 * 設定存在瀏覽器的 localStorage，換頁、下次再來都會保留。
 *
 * 語言：
 *   繁體中文 ── 原文。
 *   简体中文 ── 載入 js/hans-map.js，把頁面文字、之後更新的文字與畫布文字逐字轉成簡體，並套用物理名詞對照。
 *   English ── 元素上有 data-en（文字）、data-en-html（含公式的 HTML）、data-en-placeholder、
 *              data-en-aria-label、data-en-title 屬性時替換成英文。
 *              <body data-en-ready> 表示這頁已完整翻譯；否則在頁首顯示「尚未翻譯」提示。
 * 其他程式可用 LabSettings.lang 判斷語言、LabSettings.t('中文', 'English') 取得字串。
 */
(function () {
  'use strict';

  // 目錄與任務文字在畫面上只允許無屬性的上下標。建置工具也用同一份轉換。
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' };
  const asText = value => String(value == null ? '' : value);
  function formulaHTML(value) {
    return asText(value).replace(/[&<>"']/g, ch => entities[ch])
      .replace(/&lt;(\/?(?:sub|sup))&gt;/g, '<$1>');
  }
  const catalogText = {
    html: formulaHTML,
    plain: value => asText(value).replace(/<!--[\s\S]*?-->|<\/?[a-z][\w:-]*(?=[\s/>])(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi, ''),
    render: function (el, value) { el.innerHTML = formulaHTML(value); return el; }
  };
  if (typeof module === 'object' && module.exports) { module.exports = catalogText; return; }
  window.LabCatalogText = catalogText;

  const KEY = 'lab-settings';
  // 分享連結的設定碼（#s=…）：頁面程式可能會改寫網址的 #，先在這裡記下來給 classroom.js 還原
  window.LAB_SHARE_HASH = /^#s=[\w-]+/.test(location.hash) ? location.hash : '';
  // 嵌入模式（?embed=1，放進老師的網頁或簡報）：只留實驗本身，載入時就先標記，避免畫面閃一下
  if (/[?&]embed=1(?:&|$)/.test(location.search)) document.documentElement.classList.add('lab-embed');
  const DEFAULTS = { lang: 'zh-Hant', theme: 'auto', fs: 1, sound: false, volume: 1 };
  const FONT_STEPS = [
    { v: 0.9, zh: '小', en: 'S' },
    { v: 1, zh: '標準', en: 'M' },
    { v: 1.15, zh: '大', en: 'L' },
    { v: 1.3, zh: '特大', en: 'XL' }
  ];
  const html = document.documentElement;

  function load() {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { s = {}; }
    const out = Object.assign({}, DEFAULTS, s);
    if (['zh-Hant', 'zh-Hans', 'en'].indexOf(out.lang) < 0) out.lang = DEFAULTS.lang;
    if (['auto', 'light', 'dark'].indexOf(out.theme) < 0) out.theme = DEFAULTS.theme;
    if (!FONT_STEPS.some(function (f) { return f.v === out.fs; })) out.fs = DEFAULTS.fs;
    out.sound = out.sound === true;
    if ([0.3, 0.6, 1].indexOf(out.volume) < 0) out.volume = DEFAULTS.volume;
    return out;
  }
  function save() {
    // 網址指定的語言（?lang=）只在這次瀏覽套用，不蓋掉使用者自己存的語言
    const o = Object.assign({}, st, urlLang && st.lang === urlLang && hadStored ? { lang: savedLang } : {});
    try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* 私密瀏覽等情況忽略 */ }
  }

  const st = load();
  // 可分享的語言網址：?lang=en、?lang=zh-Hans、?lang=zh-Hant（國外老師、搜尋引擎直接看到 English 版）
  let hadStored = false;
  let hasStoredTheme = false;
  try {
    const rawStr = localStorage.getItem(KEY);
    hadStored = !!rawStr;
    if (rawStr) {
      const rawObj = JSON.parse(rawStr) || {};
      hasStoredTheme = rawObj.theme === 'light' || rawObj.theme === 'dark' || rawObj.theme === 'auto';
    }
  } catch (e) { /* 忽略 */ }
  const savedLang = st.lang;
  const urlLang = (function () {
    let v = null;
    try { v = new URLSearchParams(location.search).get('lang'); } catch (e) { return null; }
    if (!v) return null;
    v = v.toLowerCase();
    if (v === 'en' || v.indexOf('en-') === 0) return 'en';
    if (v === 'zh-hans' || v === 'zh-cn' || v === 'zh-sg') return 'zh-Hans';
    if (v === 'zh-hant' || v === 'zh-tw' || v === 'zh-hk' || v === 'zh') return 'zh-Hant';
    return null;
  })();
  if (urlLang) {
    st.lang = urlLang;
    if (!hadStored) save(); // 第一次來的訪客：照網址的語言記住，換頁也維持
  }

  // ---------- 立即套用（在畫面出現前） ----------
  function syncColorScheme() {
    let m = document.querySelector && document.querySelector('meta[name="color-scheme"]');
    if (!m && document.head) {
      m = document.createElement('meta');
      m.name = 'color-scheme';
      document.head.insertBefore(m, document.head.firstChild);
    }
    const cur = html.getAttribute('data-theme');
    const val = cur === 'dark' ? 'dark' : (cur === 'light' ? 'only light' : 'dark light');
    if (m) m.content = val;
    html.style.colorScheme = cur === 'dark' ? 'dark' : (cur === 'light' ? 'only light' : '');
  }
  window.LabSyncColorScheme = syncColorScheme;
  function applyTheme() {
    if (html.hasAttribute('data-default-dark')) {
      if (!hasStoredTheme && st.theme === 'auto') {
        html.setAttribute('data-theme', 'dark');
      } else if (st.theme === 'auto') {
        const sysLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
        html.setAttribute('data-theme', sysLight ? 'light' : 'dark');
      } else {
        html.setAttribute('data-theme', st.theme);
      }
    } else {
      if (st.theme === 'auto') html.removeAttribute('data-theme');
      else html.setAttribute('data-theme', st.theme);
    }
    syncColorScheme();
  }
  if (window.matchMedia) {
    const schemeMq = window.matchMedia('(prefers-color-scheme: light)');
    const onScheme = function () {
      if (st.theme === 'auto' && html.hasAttribute('data-default-dark')) {
        applyTheme();
        window.dispatchEvent(new Event('lab:themechange'));
      }
    };
    if (schemeMq.addEventListener) schemeMq.addEventListener('change', onScheme);
    else if (schemeMq.addListener) schemeMq.addListener(onScheme);
  }
  function applyFont() { html.style.setProperty('--fs', String(st.fs)); }
  applyTheme();
  applyFont();
  html.lang = st.lang;
  if (st.lang === 'zh-Hans') html.classList.add('lab-converting'); // 轉換完成前先隱藏，避免繁簡閃爍

  const isEn = st.lang === 'en';
  function notify(name, value) {
    let ev;
    try { ev = new CustomEvent('lab:settingschange', { detail: { name: name, value: value } }); }
    catch (e) { ev = document.createEvent('CustomEvent'); ev.initCustomEvent('lab:settingschange', false, false, { name: name, value: value }); }
    window.dispatchEvent(ev);
  }
  function setSetting(name, value) {
    st[name] = value;
    if (name === 'theme') hasStoredTheme = true;
    save();
    document.querySelectorAll('[data-set="' + name + '"]').forEach(function (x) {
      x.setAttribute('aria-pressed', String(x.getAttribute('data-val') === String(value)));
    });
    if (name === 'lang') {
      if (urlLang) {
        try { const u = new URL(location.href); u.searchParams.delete('lang'); location.replace(u.href); return; } catch (e) {}
      }
      location.reload();
      return;
    }
    if (name === 'theme') applyTheme();
    if (name === 'fs') applyFont();
    notify(name, value);
    if (name === 'theme' || name === 'fs') {
      window.dispatchEvent(new Event('lab:themechange'));
      window.dispatchEvent(new Event('resize'));
    }
  }
  window.LabSettings = {
    lang: st.lang,
    t: function (zh, en) { return isEn && typeof en === 'string' ? en : zh; }, // 英文可以是空字串
    get: function (name) { return st[name]; },
    set: function (name, value) {
      if (name === 'sound') value = !!value;
      else if (name === 'theme') {
        if (!['light', 'dark', 'auto'].includes(value)) return;
      } else if (name === 'fs') {
        if (!FONT_STEPS.some(f => f.v === value)) return;
      } else return;
      setSetting(name, value);
    }
  };

  // ---------- 畫布文字：隨字體大小縮放；簡體模式下轉成簡體 ----------
  function canvasScale() { return 1 + (st.fs - 1) * 0.7; }
  let toHans = null; // 簡體對照載入後才會有
  (function patchCanvas() {
    const P = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
    if (!P) return;
    const desc = Object.getOwnPropertyDescriptor(P, 'font');
    if (desc && desc.set) {
      const original = new WeakMap();
      Object.defineProperty(P, 'font', {
        configurable: true,
        get: function () { return original.has(this) ? original.get(this) : desc.get.call(this); },
        set: function (v) {
          original.set(this, v);
          const k = canvasScale();
          desc.set.call(this, k === 1 ? v : String(v).replace(/(\d+(?:\.\d+)?)px/, function (m, n) {
            return (n * k).toFixed(1) + 'px';
          }));
        }
      });
    }
    ['fillText', 'strokeText', 'measureText'].forEach(function (name) {
      const fn = P[name];
      P[name] = function (text) {
        if (toHans && typeof text === 'string') {
          const args = Array.prototype.slice.call(arguments);
          args[0] = toHans(text);
          return fn.apply(this, args);
        }
        return fn.apply(this, arguments);
      };
    });
  })();

  // ---------- 簡體轉換 ----------
  function buildHans(data) {
    const map = {};
    const chars = Array.from(data.chars);
    for (let i = 0; i + 1 < chars.length; i += 2) map[chars[i]] = chars[i + 1];
    // 依科目覆寫（例如數學頁面的「向量」不轉成物理用的「矢量」）
    const page = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
    const bySub = data.bySubject || {};
    function make(phrases) {
      const keys = Object.keys(phrases).sort(function (a, b) { return b.length - a.length; });
      const re = new RegExp(keys.map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|'), 'g');
      return function (s) { return s.replace(re, function (m) { return phrases[m]; }); };
    }
    const phrases = Object.assign({}, data.phrases);
    Object.keys(bySub).forEach(function (k) { if (bySub[k].pages.indexOf(page) >= 0) Object.assign(phrases, bySub[k].phrases); });
    const base = make(phrases);
    // 首頁等跨科頁面：標了 data-hans-subject="<科目>" 的區塊（例如首頁的資訊科區）改用該科的名詞（11/13 資訊科上線時加）
    const scoped = {};
    function forSubject(sub) {
      if (!sub || !bySub[sub]) return base;
      if (!scoped[sub]) scoped[sub] = make(Object.assign({}, phrases, bySub[sub].phrases));
      return scoped[sub];
    }
    const hasHan = /[㐀-鿿豈-﫿「」『』]/;
    return function (s, sub) {
      if (!s || !hasHan.test(s)) return s;
      s = forSubject(sub)(s);
      let out = '';
      for (const ch of s) out += map[ch] || ch;
      return out;
    };
  }
  function subjOf(node) {
    const el = node.nodeType === 1 ? node : node.parentElement;
    const box = el && el.closest('[data-hans-subject]');
    return box ? box.getAttribute('data-hans-subject') : null;
  }

  const SKIP = /^(SCRIPT|STYLE|TEXTAREA|CODE|PRE|NOSCRIPT)$/;
  const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  function convertTree(root) {
    if (root.nodeType === 3) {
      const v = toHans(root.nodeValue, subjOf(root));
      if (v !== root.nodeValue) root.nodeValue = v;
      return;
    }
    if (root.nodeType !== 1 || SKIP.test(root.tagName) || root.closest('[data-no-convert]')) return;
    ATTRS.forEach(function (a) {
      if (root.hasAttribute(a)) {
        const v = toHans(root.getAttribute(a), subjOf(root));
        if (v !== root.getAttribute(a)) root.setAttribute(a, v);
      }
    });
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: function (n) {
        if (n.nodeType === 1) return SKIP.test(n.tagName) || n.hasAttribute('data-no-convert') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let n;
    while ((n = walker.nextNode())) {
      const v = toHans(n.nodeValue, subjOf(n));
      if (v !== n.nodeValue) n.nodeValue = v;
    }
    root.querySelectorAll('[' + ATTRS.join('],[') + ']').forEach(function (el) {
      ATTRS.forEach(function (a) {
        if (el.hasAttribute(a)) {
          const v = toHans(el.getAttribute(a), subjOf(el));
          if (v !== el.getAttribute(a)) el.setAttribute(a, v);
        }
      });
    });
  }

  // 簡體對照表沿用本檔的版本號（?v=…），更新對照表後不會讀到舊快取
  const HANS_VER = (((document.currentScript || {}).src || '').match(/\?v=\d+/) || [''])[0];
  function startHans() {
    const done = function () { html.classList.remove('lab-converting'); };
    setTimeout(done, 2500); // 萬一對照表載入失敗，也不要讓畫面一直隱藏
    const s = document.createElement('script');
    s.src = 'js/hans-map.js' + HANS_VER;
    s.onerror = done;
    s.onload = function () {
      if (!window.LAB_HANS) { done(); return; }
      toHans = buildHans(window.LAB_HANS);
      window.LabSettings.toHans = toHans;
      document.title = toHans(document.title);
      convertTree(document.body);
      new MutationObserver(function (records) {
        records.forEach(function (r) {
          if (r.type === 'characterData') convertTree(r.target);
          else if (r.type === 'attributes') convertTree(r.target);
          else r.addedNodes.forEach(convertTree);
        });
      }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
      window.dispatchEvent(new Event('lab:themechange')); // 讓畫布用簡體重畫
      done();
    };
    document.head.appendChild(s);
  }

  // ---------- 英文 ----------
  function applyEnglish() {
    document.querySelectorAll('[data-en]').forEach(function (el) { el.textContent = el.getAttribute('data-en'); });
    document.querySelectorAll('[data-en-html]').forEach(function (el) { el.innerHTML = el.getAttribute('data-en-html'); });
    ['placeholder', 'aria-label', 'title'].forEach(function (a) {
      document.querySelectorAll('[data-en-' + a + ']').forEach(function (el) { el.setAttribute(a, el.getAttribute('data-en-' + a)); });
    });
    if (window.renderMathInElement) {
      document.querySelectorAll('[data-en-html]').forEach(function (el) {
        window.renderMathInElement(el, { delimiters: [{ left: '\\[', right: '\\]', display: true }, { left: '\\(', right: '\\)', display: false }], throwOnError: false });
      });
    }
    if (!document.body.hasAttribute('data-en-ready')) {
      const note = document.createElement('div');
      note.className = 'lab-en-note';
      note.textContent = 'This experiment has not been translated into English yet — the controls below are in Chinese. The English version is on its way.';
      const top = document.querySelector('header.top');
      if (top) top.insertAdjacentElement('afterend', note);
    }
  }

  // ---------- 齒輪按鈕與設定面板 ----------
  const T = isEn ? {
    gear: 'Settings', title: 'Settings', lang: 'Display language (text)', font: 'Text size', theme: 'Appearance',
    auto: 'System', light: 'Light', dark: 'Dark', reset: 'Reset to defaults', close: 'Close', preview: 'Sample text · Science',
    sound: 'Sound effects', on: 'On', off: 'Off', volume: 'Volume', vS: 'Low', vM: 'Medium', vL: 'High'
  } : {
    gear: '設定', title: '設定', lang: '顯示語言（文字）Display language', font: '字體大小', theme: '外觀',
    auto: '跟隨系統', light: '淺色', dark: '深色', reset: '恢復預設值', close: '關閉', preview: '範例文字 Physics',
    sound: '音效', on: '開', off: '關', volume: '音量', vS: '小', vM: '中', vL: '大'
  };

  const GEAR_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19.14 12.94a7.6 7.6 0 0 0 .05-.94 7.6 7.6 0 0 0-.05-.94l2.03-1.58a.5.5 0 0 0 .12-.63l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.1 7.1 0 0 0-1.62-.94l-.36-2.54a.5.5 0 0 0-.5-.42h-3.84a.5.5 0 0 0-.49.42l-.36 2.54a7.4 7.4 0 0 0-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.67 8.85a.5.5 0 0 0 .12.63l2.03 1.58a7.8 7.8 0 0 0 0 1.88l-2.03 1.58a.5.5 0 0 0-.12.63l1.92 3.32c.13.22.39.3.6.22l2.39-.96c.5.38 1.04.7 1.63.94l.36 2.54c.04.24.25.42.49.42h3.84c.25 0 .46-.18.5-.42l.36-2.54a7.1 7.1 0 0 0 1.62-.94l2.39.96c.22.08.47 0 .6-.22l1.92-3.32a.5.5 0 0 0-.12-.63l-2.03-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z"/></svg>';

  function group(label, name, options, current) {
    return '<fieldset class="lab-set-group"><legend>' + label + '</legend><div class="lab-seg">' +
      options.map(function (o) {
        return '<button type="button" data-set="' + name + '" data-val="' + o.v + '" aria-pressed="' + (String(o.v) === String(current)) + '"' +
          (o.lang ? ' lang="' + o.lang + '" data-no-convert' : '') + '>' + o.label + '</button>';
      }).join('') + '</div></fieldset>';
  }

  function buildUI() {
    const wrap = document.querySelector('.wrap') || document.body;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lab-gear';
    btn.setAttribute('aria-label', T.gear);
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'lab-settings');
    btn.innerHTML = GEAR_SVG;

    const panel = document.createElement('div');
    panel.id = 'lab-settings';
    panel.className = 'lab-settings';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', T.title);
    panel.hidden = true;
    panel.innerHTML =
      '<div class="lab-set-head"><strong>' + T.title + '</strong><button type="button" class="lab-set-close" aria-label="' + T.close + '">✕</button></div>' +
      group(T.lang, 'lang', [
        { v: 'zh-Hant', label: '繁體中文', lang: 'zh-Hant' },
        { v: 'zh-Hans', label: '简体中文', lang: 'zh-Hans' },
        { v: 'en', label: 'English', lang: 'en' }
      ], st.lang) +
      group(T.font, 'fs', FONT_STEPS.map(function (f) { return { v: f.v, label: isEn ? f.en : f.zh }; }), st.fs) +
      '<p class="lab-set-preview">' + T.preview + '</p>' +
      group(T.theme, 'theme', [
        { v: 'auto', label: T.auto }, { v: 'light', label: T.light }, { v: 'dark', label: T.dark }
      ], st.theme) +
      group(T.sound, 'sound', [{ v: false, label: T.off }, { v: true, label: T.on }], st.sound) +
      group(T.volume, 'volume', [{ v: 0.3, label: T.vS }, { v: 0.6, label: T.vM }, { v: 1, label: T.vL }], st.volume) +
      '<button type="button" class="lab-set-reset">' + T.reset + '</button>';

    wrap.appendChild(btn);
    wrap.appendChild(panel);

    function open(show) {
      panel.hidden = !show;
      btn.setAttribute('aria-expanded', String(show));
      if (show) { const first = panel.querySelector('[aria-pressed="true"]'); if (first) first.focus(); }
    }
    btn.addEventListener('click', function () { open(panel.hidden); });
    panel.querySelector('.lab-set-close').addEventListener('click', function () { open(false); btn.focus(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { open(false); btn.focus(); } });
    document.addEventListener('pointerdown', function (e) {
      if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) open(false);
    });

    panel.addEventListener('click', function (e) {
      const b = e.target.closest('[data-set]');
      if (b) {
        const name = b.getAttribute('data-set');
        const raw = b.getAttribute('data-val');
        const val = (name === 'fs' || name === 'volume') ? parseFloat(raw) : name === 'sound' ? raw === 'true' : raw;
        if (st[name] === val && (name !== 'theme' || hasStoredTheme)) return;
        setSetting(name, val);
      } else if (e.target.closest('.lab-set-reset')) {
        Object.assign(st, DEFAULTS);
        save();
        location.reload();
      }
    });
  }

  // 上課工具（投影模式、分享目前設定與 QR code、試試看提示）：每頁自動載入，不必改 HTML
  function loadClassroom() {
    const s = document.createElement('script');
    s.src = 'js/classroom.js' + HANS_VER;
    document.head.appendChild(s);
  }

  // 實驗台版面平衡：面板很長時把尾端卡片搬到畫布下方（js/lab-layout.js），只在有 .lab 的頁面載入
  function loadLayout() {
    if (!document.querySelector('.lab')) return;
    const s = document.createElement('script');
    s.src = 'js/lab-layout.js' + HANS_VER;
    document.head.appendChild(s);
  }

  function onReady() {
    if (st.lang === 'en') applyEnglish();
    buildUI();
    loadClassroom();
    loadLayout();
    if (st.lang === 'zh-Hans') startHans();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onReady);
  else onReady();
})();

/* App 內建瀏覽器的登入（11/13）：LINE、Facebook、Instagram 的內建瀏覽器擋登入小視窗，改整頁跳轉時
 * 又因暫存被隔開而失敗（"missing initial state"）。LINE 支援 openExternalBrowser=1，按登入時改用手機的瀏覽器開同一頁；
 * IG、臉書：跳出頁內小視窗，按鈕用 intent://（Android→Chrome）或 x-safari-https://（iPhone→Safari），另附複製網址。escape() 回傳 true 表示已處理，登入程式就不要再呼叫 Firebase。 */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;
  const ua = navigator.userAgent || '';
  function kind() {
    if (/\bLine\//i.test(ua)) return 'line';
    if (/FBAN|FBAV|FB_IAB|FBIOS|Instagram/i.test(ua)) return 'meta';
    return '';
  }
  function t(zh, en) { return window.LabSettings ? LabSettings.t(zh, en) : zh; }
  /* IG、臉書（11/14 第二版）：程式自動跳 intent:// 會被 App 擋下（站長 S26 實測），
   * 改成頁內小視窗，放一顆真的連結按鈕讓學生自己按（使用者親手點的 intent 連結 App 才放行），再附複製網址與選單說明。 */
  function sheet() {
    const old = document.querySelector('.lab-iab'); if (old) old.remove();
    const here = location.href.split('#')[0];
    const isAndroid = /Android/i.test(ua), isIOS = /iPhone|iPad|iPod/i.test(ua);
    const href = isAndroid ? 'intent://' + here.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end'
      : isIOS ? 'x-safari-' + here : '';
    const box = document.createElement('div');
    box.className = 'lab-iab';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    const card = document.createElement('div'); card.className = 'lab-iab-card';
    const h = document.createElement('h2'); h.textContent = t('請改用瀏覽器登入', 'Please sign in from your browser');
    const p = document.createElement('p');
    p.textContent = t('Instagram、Facebook 裡的內建瀏覽器不能用 Google 登入。按下面的按鈕，用手機的瀏覽器打開這一頁再登入。',
      'Google sign-in does not work inside Instagram or Facebook. Tap the button below to open this page in your phone’s browser, then sign in.');
    card.append(h, p);
    if (href) {
      const go = document.createElement('a');
      go.className = 'lab-iab-go'; go.href = href; go.rel = 'noopener';
      go.textContent = isAndroid ? t('用 Chrome 開啟這一頁', 'Open this page in Chrome') : t('用 Safari 開啟這一頁', 'Open this page in Safari');
      card.append(go);
    }
    const copy = document.createElement('button');
    copy.type = 'button'; copy.className = 'lab-iab-copy'; copy.textContent = t('複製網址', 'Copy link');
    const url = document.createElement('input');
    url.type = 'text'; url.readOnly = true; url.value = here; url.className = 'lab-iab-url'; url.setAttribute('aria-label', t('這一頁的網址', 'Page link'));
    const msg = document.createElement('p'); msg.className = 'lab-iab-msg'; msg.setAttribute('aria-live', 'polite');
    copy.addEventListener('click', function () {
      const done = function () { msg.textContent = t('已複製，貼到瀏覽器的網址列就能打開。', 'Copied. Paste it into your browser’s address bar.'); };
      const pick = function () { url.focus(); url.select(); try { if (document.execCommand('copy')) { done(); return; } } catch (e) {} msg.textContent = t('請長按上面的網址自己複製。', 'Press and hold the link above to copy it.'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(here).then(done, pick); else pick();
    });
    const hint = document.createElement('p'); hint.className = 'lab-iab-hint';
    hint.textContent = isIOS
      ? t('按鈕沒反應的話：按右上角「⋯」，選「在外部瀏覽器開啟」。', 'If nothing happens: tap “⋯” at the top right and choose “Open in external browser”.')
      : t('按鈕沒反應的話：按右上角「⋮」，選「用瀏覽器開啟」或「在外部瀏覽器開啟」。', 'If nothing happens: tap “⋮” at the top right and choose “Open in browser”.');
    const close = document.createElement('button');
    close.type = 'button'; close.className = 'lab-iab-close'; close.textContent = t('先不要', 'Not now');
    const shut = function () { box.remove(); document.removeEventListener('keydown', esc); };
    const esc = function (e) { if (e.key === 'Escape') shut(); };
    close.addEventListener('click', shut);
    box.addEventListener('click', function (e) { if (e.target === box) shut(); });
    document.addEventListener('keydown', esc);
    card.append(url, copy, msg, hint, close);
    box.append(card);
    document.body.append(box);
    (card.querySelector('.lab-iab-go') || copy).focus();
  }
  window.LabInApp = {
    kind: kind,
    escape: function () {
      const k = kind();
      if (k === 'line') {
        const u = new URL(location.href);
        u.searchParams.set('openExternalBrowser', '1');
        location.href = u.toString();
        return true;
      }
      if (k === 'meta') { sheet(); return true; }
      return false;
    }
  };

  // ---------- 三星網際網路（SamsungBrowser）私有反色濾鏡光柵 PNG 護盾 ----------
  // 三星瀏覽器無視 W3C color-scheme 並強行反轉 CSS linear-gradient 與純色（如琥珀金變豬肝暗紅、冷灰變草綠），
  // 但不會反轉 >= 128×128 之 image/png 光柵點陣貼圖。偵測到 SamsungBrowser（或 ?sb=1）時：
  // 1) 完全尊重並保留使用者已儲存之深／淺／跟隨系統偏好（絕不覆寫既有設定）；
  // 2) 以離屏 canvas 合成 6 張 128×128 深色光柵貼圖供 data-theme="dark" 使用；淺色模式保持標準亮底深字不介入。
  (function initSamsungOpticalShield() {
    if (typeof document === 'undefined' || !document.documentElement || !document.createElement) return;
    const root = document.documentElement;
    const isSB = /\bSamsungBrowser\//i.test(ua) || /[?&]sb=1(?:&|$)/.test(location.search);
    if (!isSB) return;
    root.setAttribute('data-samsung-browser', '1');
    try {
      const W = 128, H = 128;
      const cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      const g = cv.getContext && cv.getContext('2d');
      if (!g) return;
      function tex(stops, topRim, glow) {
        g.clearRect(0, 0, W, H);
        const lg = g.createLinearGradient(0, 0, W * 0.35, H);
        for (let i = 0; i < stops.length; i++) lg.addColorStop(stops[i][0], stops[i][1]);
        g.fillStyle = lg;
        g.fillRect(0, 0, W, H);
        if (glow) {
          const rg = g.createRadialGradient(W * 0.2, 0, 2, W * 0.2, 0, W * 0.9);
          rg.addColorStop(0, glow);
          rg.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = rg;
          g.fillRect(0, 0, W, H);
        }
        if (topRim) { g.fillStyle = topRim; g.fillRect(0, 0, W, 2); }
        return 'url("' + cv.toDataURL('image/png') + '")';
      }
      const vars = {
        '--sb-dark-bg': tex([[0, '#07121c'], [0.5, '#05090e'], [1, '#04070b']], null, 'rgba(45,212,191,0.14)'),
        '--sb-dark-card': tex([[0, '#162430'], [0.58, '#0b131a'], [1, '#101c26']], 'rgba(255,255,255,0.22)', 'rgba(63,227,188,0.12)'),
        '--sb-dark-card-gold': tex([[0, '#2e2412'], [0.58, '#120f0a'], [1, '#20180c']], 'rgba(255,232,175,0.26)', 'rgba(246,196,79,0.14)'),
        '--sb-btn-emerald': tex([[0, '#149e7e'], [0.56, '#0b745c'], [1, '#075241']], 'rgba(190,255,240,0.50)', null),
        '--sb-btn-gold': tex([[0, '#b36808'], [0.56, '#864c04'], [1, '#613602']], 'rgba(255,242,195,0.54)', null),
        '--sb-dark-chip': tex([[0, '#153847'], [0.55, '#0e2834'], [1, '#0a1e28']], 'rgba(170,245,235,0.34)', 'rgba(63,227,188,0.16)')
      };
      Object.keys(vars).forEach(function (k) { root.style.setProperty(k, vars[k]); });
    } catch (e) { /* 無 canvas 環境略過 */ }
  })();
})();
