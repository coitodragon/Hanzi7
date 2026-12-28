// Офлайн-режим: приложение кешируется при первом открытии.
const CACHE = 'hanzi7-v14';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './maskable-512.png', './apple-touch-icon.png', './data/more.js', './data/scenes.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(res => {
      if (res.ok && new URL(e.request.url).origin === location.origin) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});

// ---- Update check (added): compares server files with the cached copy.
// If anything changed, the new files are cached and open pages get "update-ready",
// the page then shows "Доступна новая версия" with a button to reload.
let __updChecking = null;
async function __checkForUpdate(cacheName, files) {
  const fresh = [];
  for (const f of files) {
    const res = await fetch(f, { cache: 'no-cache' });
    if (!res.ok) throw new Error('fetch ' + f);
    fresh.push([f, res]);
  }
  const cache = await caches.open(cacheName);
  let changed = false;
  for (const [f, res] of fresh) {
    const old = await cache.match(f, { ignoreSearch: true });
    const a = new Uint8Array(await res.clone().arrayBuffer());
    const b = old ? new Uint8Array(await old.arrayBuffer()) : null;
    if (!b || a.length !== b.length || a.some((v, i) => v !== b[i])) { changed = true; break; }
  }
  if (!changed) return false;
  for (const [f, res] of fresh) await cache.put(f, res);
  return true;
}
self.addEventListener('message', e => {
  if (e.data !== 'check-update') return;
  if (!__updChecking) __updChecking = __checkForUpdate(CACHE, FILES).catch(() => false).finally(() => { __updChecking = null; });
  e.waitUntil(__updChecking.then(async changed => {
    if (!changed) return;
    const list = await self.clients.matchAll({ type: 'window' });
    list.forEach(c => c.postMessage('update-ready'));
  }));
});
