// Makes the app work offline. Own files: newest from the network, saved copy if there is none.
// Other sites (chess rules, fonts) have fixed versions, so the saved copy wins.
const CACHE = 'openings-1';

addEventListener('install', () => skipWaiting());
addEventListener('activate', (e) => e.waitUntil(clients.claim()));

// the page sends the list of files it loaded, so there is no list to keep up to date here
addEventListener('message', (e) => e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(e.data.map((url) => c.add(url))))));

addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const own = new URL(e.request.url).origin === location.origin;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(e.request, { ignoreSearch: own });
    if (saved && !own) return saved;
    try {
      const fresh = await fetch(e.request);
      if (fresh.ok) cache.put(e.request, fresh.clone());
      return fresh;
    } catch (err) {
      if (saved) return saved;
      throw err;
    }
  })());
});
