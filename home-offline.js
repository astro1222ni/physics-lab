/* 僅在首頁導覽斷線時提供可以重試的離線頁。 */
'use strict';
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.mode !== 'navigate' || request.method !== 'GET') return;
  const url = new URL(request.url);
  const home = new URL('./', self.location.href);
  if (url.origin !== home.origin || ![home.pathname, home.pathname + 'index.html'].includes(url.pathname)) return;
  event.respondWith(fetch(request).catch(() => new Response(`<!doctype html>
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
</script></html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } })));
});
