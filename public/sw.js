/* The Wired Leader service worker.
   - Keeps the app shell available offline.
   - Shows reminders as system notifications when the app asks it to.
   - Serves cached sleep audio when the phone is offline.
   No push server, no accounts, no analytics. */

const VERSION = 'wl-v1';
const SHELL = `${VERSION}-shell`;
const AUDIO = `${VERSION}-audio`;
const SHELL_FILES = ['/', '/index.html', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL).then((cache) => cache.addAll(SHELL_FILES)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Sleep audio: cache first, so a downloaded sound plays with no network.
  if (/\.(opus|mp3|m4a|ogg)$/i.test(url.pathname)) {
    event.respondWith((async () => {
      const cached = await caches.match(req, { ignoreVary: true });
      if (cached) return cached;
      const res = await fetch(req);
      if (res && res.status === 200) {
        const cache = await caches.open(AUDIO);
        cache.put(req.url, res.clone()).catch(() => {});
      }
      return res;
    })());
    return;
  }

  // Navigations: network first, app shell offline.
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        const cache = await caches.open(SHELL);
        cache.put('/index.html', fresh.clone()).catch(() => {});
        return fresh;
      } catch {
        return (await caches.match('/index.html')) || (await caches.match('/')) || Response.error();
      }
    })());
    return;
  }

  // Everything else same-origin: serve fast, refresh behind.
  event.respondWith((async () => {
    const cached = await caches.match(req);
    const network = fetch(req).then((res) => {
      if (res && res.status === 200 && res.type === 'basic') {
        caches.open(SHELL).then((c) => c.put(req, res.clone())).catch(() => {});
      }
      return res;
    }).catch(() => null);
    return cached || (await network) || Response.error();
  })());
});

// Messages from the app: show a reminder.
self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'WL_NOTIFY') {
    event.waitUntil(self.registration.showNotification(data.title || 'The Wired Leader', {
      body: data.body || '',
      tag: data.tag || 'wl-reminder',
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      data: { url: data.url || '/' },
      renotify: false
    }));
  }
  if (data.type === 'WL_CACHE_AUDIO' && data.urls) {
    event.waitUntil((async () => {
      const cache = await caches.open(AUDIO);
      for (const u of data.urls) {
        try {
          const res = await fetch(u, { cache: 'no-store' });
          if (res.ok) await cache.put(u, res);
        } catch {}
      }
      if (event.source) event.source.postMessage({ type: 'WL_CACHE_DONE', urls: data.urls });
    })());
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if ('focus' in c) { await c.focus(); if ('navigate' in c) c.navigate(target); return; }
    }
    await self.clients.openWindow(target);
  })());
});
