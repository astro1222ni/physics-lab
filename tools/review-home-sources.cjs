#!/usr/bin/env node
/* 逐張比對首頁、科目頁、目錄、任務登錄及實體頁面。 */
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert/strict');
const { ROOT, subjects, W, read, readCatalogText } = require('./home-data.cjs');
const { execFileSync } = require('child_process');
const git = (...args) => execFileSync('git', args, {cwd: ROOT, encoding: 'utf8', windowsHide: true});
const index = read('index.html'), hall = read('labs.html');
const catalog = {};
new Function('window', read('js/catalog.js'))(catalog);
const bySlug = new Map(catalog.LAB_CATALOG.map(x => [x.s, x]));
assert.equal(bySlug.size, catalog.LAB_CATALOG.length, '目錄有重複實驗');
const seen = new Set(), hallSubjects = [...hall.matchAll(/<a class="subject-card[^"]*" href="([^"]+)"/g)].map(m => m[1]);
assert.deepEqual(hallSubjects.sort(), subjects.map(s => s.page + '.html').sort());
const sitemap = read('sitemap.xml'), pages = new Set();
for (const subject of subjects) {
  const html = read(subject.page + '.html');
  assert(html.includes('CollectionPage') && html.includes('BreadcrumbList') && html.includes('hreflang="en"') && html.includes('og:image'));
  assert(sitemap.includes('https://lab.astroni.org/' + subject.page + '.html'));
  const dir = JSON.parse(read('docs/directory/' + subject.id + '.json'));
  const chapters = new Map(dir.branches.flatMap(b => b.chapters.flatMap(c => c.modules.map(m => [m, [b.id, c.id]]))));
  for (const slug of chapters.keys()) if (fs.existsSync(path.join(ROOT, slug + '.html'))) pages.add(slug);
  for (const [, href, slug, body] of html.matchAll(/<a class="module live" href="([^"]+)" data-module="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    assert(!seen.has(slug), '重複實驗 ' + slug); seen.add(slug);
    const x = bySlug.get(slug);
    assert.equal(href, slug + '.html'); assert(fs.existsSync(path.join(ROOT, href)), href);
    assert.equal(x?.d, subject.dom, slug); assert.equal(W.LAB_SUBJECT_OF(slug), subject.id, slug);
    assert.deepEqual(chapters.get(slug), [x.b, x.c], slug);
    const title = body.match(/<h4 data-en(?:-html)?="([^"]*)">([\s\S]*?)<\/h4>/);
    assert.equal(readCatalogText(title[1]), x.en, slug);
    assert.equal(readCatalogText(title[2]), x.zh, slug);
  }
}
assert.deepEqual([...seen].sort(), [...W.LAB_LIVE_MODULES].sort());
assert.deepEqual([...seen].sort(), [...bySlug.keys()].sort());
assert(index.includes('id="entry-labs"') && index.includes('id="entry-learn"'));
assert(Buffer.byteLength(index) < 60 * 1024);
for (const f of fs.readdirSync(ROOT).filter(f => f.endsWith('.html'))) assert(!/href=(?:"|&quot;)index\.html#/.test(read(f)), '殘留舊連結 ' + f);
const latest = [...index.matchAll(/<a class="entry-card(?: entry-learn)?" href="([^"]+)"([^>]*)>([\s\S]*?)<\/a>/g)].map(([, href, attrs, body]) => {
  const unit = attrs.match(/data-learn-unit="([^"]+)"/)?.[1];
  const slug = href.replace(/\.html$/, ''), date = body.match(/data-listed="(\d{4}-\d{2}-\d{2})"/)?.[1];
  assert(date, href);
  if (unit) {
    const registered = W.LAB_LEARN_UNITS.find(u => u.id === unit || u.file === unit);
    assert(registered, unit);
    assert.equal(href, registered.file === unit ? 'learn.html?view=exam' : registered.href, unit);
  } else assert.equal(bySlug.get(slug)?.l, date, slug);
  return { key: unit || slug, date };
});
assert.equal(latest.length, 10); assert.equal(new Set(latest.map(x => x.key)).size, 10);
assert(latest.every((x, i) => !i || latest[i-1].date >= x.date));
// 再核對本次首頁分支有沒有連帶更動科學內容、任務清單或資料庫規則。
const head = git('rev-parse', 'HEAD').trim();
const base = process.env.HOME_REVIEW_BASE
  ? git('rev-parse', '--verify', '--end-of-options', process.env.HOME_REVIEW_BASE + '^{commit}').trim()
  : git('merge-base', 'HEAD', 'origin/main').trim();
assert.notEqual(base, head, '比對基準等於 HEAD。請用 HOME_REVIEW_BASE 指定這批改動發布前的 commit。');
const verification = /<meta name="google-site-verification" content="[^"]+"[^>]*>/;
assert.match(index, verification);
assert.equal(index.match(verification)[0], git('show', base + ':index.html').match(verification)[0]);
const changed = new Set(git('diff', '--name-only', base, '--', '.', ':(exclude)tools/page-updated.json').trim().split(/\r?\n/));
for (const f of ['firebase/database.rules.json', 'js/missions/index.js', 'js/chapter-map.js']) assert(!changed.has(f), '首頁分支連帶更動 ' + f);
const clean = html => html.replace(/\s*<!-- SEO-BEGIN[\s\S]*?<!-- SEO-END -->/, '').replace(/<nav class="crumbs"[\s\S]*?<\/nav>/, '')
  .replace(/^[ \t]*<meta name="lab-updated" content="[^"]*">\r?\n/gm, '')
  .replace(/(\b(?:href|src)=["'](?:[\w.-]+\/)*[\w.-]+\.(?:css|js))\?v=[\w-]+(?=["'])/g, '$1');
let comparedPages = 0;
for (const slug of pages) {
  const f = slug + '.html';
  if (changed.has(f)) {
    assert.equal(clean(read(f)), clean(git('show', base + ':' + f)), '實驗頁有非導覽或 SEO 變動 ' + f);
    comparedPages++;
  }
}
const files = Object.fromEntries(['index', 'labs', ...subjects.map(s => s.page)].map(slug => [slug + '.html', Buffer.byteLength(read(slug + '.html'))]));
const out = process.env.HOME_REVIEW_OUT || path.join(ROOT, '.shots/home-v2-r2');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'source-audit.json'), JSON.stringify({at: new Date().toISOString(), head, base, comparedPages, subjects: subjects.length, labs: seen.size, moduleHTMLPages: pages.size,
  extraModules: [...pages].filter(s => !seen.has(s)), latest, files}, null, 2));
console.log('來源稽核通過：' + subjects.length + ' 科，' + seen.size + ' 張實驗卡，最新上架 ' + latest.length + ' 張。');
