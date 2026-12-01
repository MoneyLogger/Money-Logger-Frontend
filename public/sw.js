/* Money Logger service worker: lets the app open and run with no or poor network.
 *
 * - Pages (navigations): network first with a short timeout, falling back to the
 *   cached app shell, so a slow network never leaves a blank screen.
 * - Built files under /assets/ (hashed, never change): cache first.
 * - Icons, fonts and other static files: served from cache, refreshed in the background.
 * - API calls are NOT handled here; the app caches reads and queues writes itself.
 */
const VERSION = 'v1';
const SHELL = `ml-shell-${VERSION}`;
const ASSETS = `ml-assets-${VERSION}`;
const STATIC = `ml-static-${VERSION}`;
const NAV_TIMEOUT_MS = 4000;

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL);
      const res = await fetch('/index.html', { cache: 'no-store' });
      await cache.put('/index.html', res.clone());
      // Pre-cache the scripts and styles the shell loads, so the first offline open works.
      const html = await res.text();
      const urls = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
      const assets = await caches.open(ASSETS);
      await Promise.all(urls.map((u) => assets.add(u).catch(() => {})));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([SHELL, ASSETS, STATIC]);
      for (const key of await caches.keys()) if (!keep.has(key)) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

const isApiPath = (path) => /^\/(api|accounts|ledger|notes|savings|admin)\//.test(path);

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  const isFont = url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com';
  if (url.origin !== self.location.origin && !isFont) return;

  if (req.mode === 'navigate') {
    // App routes such as /admin/users are pages, not API calls.
    event.respondWith(networkFirstShell(req));
  } else if (url.origin === self.location.origin && isApiPath(url.pathname)) {
    return; // never cache API responses here
  } else if (url.pathname.startsWith('/assets/')) {
    event.respondWith(cacheFirst(req, ASSETS));
  } else {
    event.respondWith(staleWhileRevalidate(req, STATIC));
  }
});

async function networkFirstShell(req) {
  const cache = await caches.open(SHELL);
  try {
    const res = await Promise.race([
      fetch(req),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), NAV_TIMEOUT_MS)),
    ]);
    if (res.ok && (res.headers.get('content-type') || '').includes('text/html')) {
      await cache.put('/index.html', res.clone());
    }
    return res;
  } catch {
    const cached = await cache.match('/index.html');
    if (cached) return cached;
    return fetch(req);
  }
}

async function cacheFirst(req, name) {
  const cache = await caches.open(name);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

async function staleWhileRevalidate(req, name) {
  const cache = await caches.open(name);
  const hit = await cache.match(req);
  const refresh = fetch(req)
    .then((res) => {
      if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
      return res;
    })
    .catch(() => hit);
  return hit || refresh;
}
