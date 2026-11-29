/* 首頁離線重載只使用同站公開的靜態原檔。 */
'use strict';
const root = new URL('./', self.location.href);
const home = new URL('index.html', root).href;
const cachePrefix = 'astro-ni-home-shell-' + root.pathname + '@';
const cacheName = cachePrefix + new URL(self.location.href).searchParams.get('v');
const offlineClients = new Set();

function homeURL(url) {
  return url.origin === root.origin && (url.pathname === root.pathname || url.pathname === root.pathname + 'index.html');
}
function publicAsset(url) {
  if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname) || !/^(\?v=[\w.-]+)?$/.test(url.search)) return false;
  const file = url.pathname.slice(root.pathname.length);
  return /^(?:lab\.css|js\/(?:[\w-]+\/)*[\w-]+\.js|vendor\/katex\/(?:contrib\/)?[\w.-]+\.(?:js|css)|img\/thumbs\/[\w-]+\.webp)$/.test(file);
}
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith(cachePrefix) && key !== cacheName) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('message', event => {
  if (event.data?.type !== 'prepare-home' || !event.source?.url || !homeURL(new URL(event.source.url)) || !Array.isArray(event.data.urls)) return;
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const urls = [...new Set(event.data.urls)].map(value => new URL(value)).filter(publicAsset);
    const missing = [];
    for (const url of urls) if (!await cache.match(url.href)) missing.push(url.href);
    // 同批成功才公開首頁，快取只含靜態原檔，分頁的個人畫面與統計都不在內。
    if (missing.length || !await cache.match(home)) {
      await cache.addAll([home, ...missing].map(url => new Request(url, {credentials: 'omit', redirect: 'error'})));
    }
  })().catch(() => {}));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (request.mode === 'navigate' && homeURL(url)) {
    offlineClients.delete(event.replacesClientId);
    event.respondWith(fetch(request).catch(async () => {
      if (event.resultingClientId) offlineClients.add(event.resultingClientId);
      return await caches.match(home, {cacheName}).catch(() => null) || offlineNotice();
    }));
  } else if (publicAsset(url) && (!self.navigator.onLine || offlineClients.has(event.clientId))) {
    event.respondWith(caches.match(request, {cacheName}).then(hit => hit || fetch(request)));
  }
});

function offlineNotice() {
  return new Response(`<!doctype html>
<html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Astro Ni Lab</title><main><h1>Astro Ni Lab</h1><p>目前離線，恢復連線後即可重新開啟實驗室。</p>
<button type="button">重新載入首頁</button></main><script>
let lang = new URLSearchParams(location.search).get('lang');
try { lang = lang || JSON.parse(localStorage.getItem('lab-settings') || '{}').lang; } catch (e) {}
if (lang === 'en' || lang === 'zh-Hans') {
  document.documentElement.lang = lang;
  document.querySelector('p').textContent = lang === 'en' ? 'You are offline. Reconnect to open the lab.' : '目前离线，恢复连接后即可重新打开实验室。';
  document.querySelector('button').textContent = lang === 'en' ? 'Reload home' : '重新载入首页';
}
document.querySelector('button').onclick = () => location.reload();
</script></html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}
