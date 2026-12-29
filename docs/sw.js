// Офлайн-режим: приложение кешируется при первом открытии.
const CACHE = 'hanzi7-v28';
const AUDIO = 'hanzi7-audio';   // sounds stay cached across updates (never deleted by an update)
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './maskable-512.png', './apple-touch-icon.png', './data/more.js', './data/scenes.js', './data/msu.js', './data/emo.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== AUDIO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(res => {
      const u = new URL(e.request.url);
      if (res.ok && u.origin === location.origin) {
        const copy = res.clone();
        caches.open((u.pathname.indexOf('/audio/') >= 0 || u.pathname.indexOf('/emo/') >= 0) ? AUDIO : CACHE).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});

// ---- Update check: downloads only sw.js (≈3 KB) and compares the version string.
// A new version is installed by the browser itself (registration.update()); the page then shows "new version".
let __updChecking = null;
async function __checkForUpdate() {
  const res = await fetch('./sw.js', { cache: 'no-cache' });
  if (!res.ok) return false;
  const m = /const CACHE = '([^']+)'/.exec(await res.text());
  return !!m && m[1] !== CACHE;
}
self.addEventListener('message', e => {
  if (e.data !== 'check-update') return;
  if (!__updChecking) __updChecking = __checkForUpdate().catch(() => false).finally(() => { __updChecking = null; });
  e.waitUntil(__updChecking.then(async changed => {
    if (!changed) return;
    const list = await self.clients.matchAll({ type: 'window' });
    list.forEach(c => c.postMessage('update-ready'));
  }));
});
