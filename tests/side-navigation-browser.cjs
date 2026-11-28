// node tests/side-navigation-browser.cjs [截圖資料夾]
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { launch } = require('../tools/browser.cjs');
const { server } = require('../tools/home-browser.cjs');

const shots = process.argv[2];
const sizes = [[412, 780], [844, 390], [1280, 800]];
const samples = ['election-seats', 'basketball-shot', 'cloud-formation', 'sir-epidemic', 'han-character-formation', 'packet-routing'];
const screenshotCases = new Set([
  'basketball-shot-412-en-1', 'basketball-shot-412-zh-Hant-1',
  'election-seats-844-zh-Hant-1', 'basketball-shot-1280-en-1'
]);

// 橫放操作台會依畫布另行調寬，量左欄與操作台的總寬才能獨立檢查側籤。
function layoutWidth() {
  const wrap = document.querySelector('.wrap');
  const drawer = document.querySelector('html.labdeck-drawer .labdeck');
  return wrap.getBoundingClientRect().width + (drawer?.getBoundingClientRect().width || 0);
}

function measure({ rail, checkCrumbs, election }) {
  const failures = [];
  const rect = el => el.getBoundingClientRect();
  const overlaps = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
  function textRects(node) {
    const range = document.createRange();
    range.selectNodeContents(node);
    return Array.from(range.getClientRects()).filter(r => r.width && r.height);
  }
  if (document.documentElement.scrollWidth > innerWidth + 1) failures.push('整頁左右捲動');
  if (rail) {
    const railBounds = rect(document.querySelector('.labside-rail'));
    const tabs = [...document.querySelectorAll('.labside-rail > button')].filter(b => b.offsetHeight);
    const boxes = tabs.map(rect);
    const missions = tabs.find(b => b.id === 'labside-tab-missions');
    const comments = tabs.find(b => b.matches('.fb-tab'));
    if (!missions || !comments) failures.push('缺任務或留言籤');
    if (document.documentElement.lang === 'en' && (missions?.textContent !== 'Missions' || comments?.textContent !== 'Comments'))
      failures.push('英文籤名不符');
    for (const [i, b] of tabs.entries()) {
      const r = boxes[i];
      if (r.width < 44 || r.height < 44) failures.push('側籤小於 44 px：' + b.textContent);
      if (boxes.slice(0, i).some(prev => overlaps(r, prev))) failures.push('側籤相交：' + b.textContent);
      if (r.top < 0 || r.bottom > innerHeight + 1 || r.left < 0 || r.right > innerWidth + 1) failures.push('側籤超出視窗：' + b.textContent);
      if (r.top < railBounds.top - 1 || r.bottom > railBounds.bottom + 1) failures.push('側籤被導覽列裁切：' + b.textContent);
      for (const run of textRects(b)) {
        if (run.top < r.top - 1 || run.bottom > r.bottom + 1 || run.left < r.left - 1 || run.right > r.right + 1)
          failures.push('文字超出側籤：' + b.textContent);
      }
    }
  }
  if (checkCrumbs) {
    const nav = document.querySelector('header .crumbs');
    const nodes = [...nav.childNodes].filter(n => n.textContent.trim());
    const seen = [];
    for (const n of nodes) {
      const boxes = n.nodeType === Node.TEXT_NODE ? textRects(n) : [rect(n), ...textRects(n)];
      if (boxes.some(b => seen.some(prev => overlaps(b, prev)))) failures.push('導覽文字或連結相交：' + n.textContent.trim());
      seen.push(...boxes);
      if (n.nodeName === 'A' && (rect(n).width < 44 || rect(n).height < 44)) failures.push('連結小於 44 px：' + n.textContent);
    }
    if (election) {
      const links = nav.querySelectorAll('a');
      const separators = nodes.filter(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim() === '/' && textRects(n).length);
      if (links.length !== 5 || separators.length !== 4) failures.push('缺少導覽層級或分隔線');
      if (innerWidth === 844) {
        for (const control of document.querySelectorAll('.lab-gear,.lab-account,.labdeck')) {
          if (overlaps(rect(nav), rect(control))) failures.push('導覽被其他控制項蓋住');
        }
      }
      // 捲到底後，最末連結必須整個出現在導覽列內。
      nav.scrollLeft = nav.scrollWidth;
      const last = rect(nav.querySelector('a:last-of-type'));
      if (last.left < rect(nav).left - 1 || last.right > rect(nav).right + 1) failures.push('末層連結無法完整捲入');
      nav.scrollLeft = 0;
    }
  }
  return [...new Set(failures)];
}

async function run() {
  const browser = await launch();
  const { srv, base } = await server();
  if (shots) fs.mkdirSync(shots, { recursive: true });
  let failures = 0;
  async function check(slug, width, height, lang, rail, fsScale = 1) {
    const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: width < 1000,
      isMobile: width < 1000, colorScheme: 'light', reducedMotion: 'reduce', serviceWorkers: 'block' });
    try {
      await ctx.route(url => !url.href.startsWith(base), route => route.abort());
      await ctx.routeWebSocket('**/*', ws => ws.close());
      await ctx.addInitScript({ path: require.resolve('../tools/mock-backend.js') });
      await ctx.addInitScript(scale => {
        localStorage.setItem('lab-welcome-v1', 'skip');
        localStorage.setItem('lab-settings', JSON.stringify({ fs: scale }));
      }, fsScale);
      const page = await ctx.newPage();
      await page.goto(base + slug + '.html?mode=lab&lang=' + lang);
      const election = slug === 'election-seats';
      const checkCrumbs = !rail || election;
      await page.locator('html:not(.lab-converting)').waitFor({ state: 'attached' });
      if (!rail || election) await page.locator('header .crumbs a').first().waitFor();
      if (width === 844) await page.locator('html.labdeck-drawer').waitFor({ state: 'attached' });
      let foldedWidth;
      if (rail) {
        await page.locator('.labside-rail .fb-tab').waitFor({ state: 'attached' });
        foldedWidth = await page.evaluate(layoutWidth);
        await page.locator('.labside-edge').click();
        await page.locator('.labside-rail .fb-tab').waitFor();
      }
      await page.evaluate(() => document.fonts.ready);
      const errors = await page.evaluate(measure, { rail, checkCrumbs, election });
      if (await page.locator('html').getAttribute('lang') !== lang) errors.push('語言未套用');
      if (rail && Math.abs(await page.evaluate(layoutWidth) - foldedWidth) > 1)
        errors.push('拉出側籤改變內容寬度');
      const label = [slug, width, lang, fsScale].join('-');
      if (shots && screenshotCases.has(label)) {
        await page.screenshot({ path: path.join(shots, label + '.png') });
      }
      if (rail) {
        await page.locator('.labside-fold').click();
        await page.locator('.labside-edge').waitFor();
      }
      console.log(label, errors.length ? errors.join('、') : '通過');
      failures += errors.length;
    } finally { await ctx.close(); }
  }
  try {
    for (const slug of samples) await check(slug, 844, 390, 'zh-Hant', false);
    await check('election-seats', 412, 780, 'zh-Hant', false);
    await check('election-seats', 1280, 800, 'zh-Hant', false);
    for (const [w, h] of sizes) {
      for (const lang of ['en', 'zh-Hant', 'zh-Hans']) {
        for (const scale of [1, 1.3]) await check('basketball-shot', w, h, lang, true, scale);
      }
    }
    for (const slug of ['election-seats', 'han-character-formation', 'sexagenary-cycle']) {
      await check(slug, 844, 390, 'en', true, 1.3);
    }
  } finally { srv.close(); await browser.close(); }
  if (failures) process.exitCode = 1;
}
run().catch(e => { console.error(e); process.exitCode = 1; });
