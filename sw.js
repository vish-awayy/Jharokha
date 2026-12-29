// Offline support: keep the app shell and map data so Jharokha opens on a plane.
// Flight lookups (/api) and the wind forecast always go to the network.
const VERSION = 'jharokha-v13';
const SHELL = ['/', '/index.html', '/flight-story.html', '/styles.css', '/engine.js', '/data.js', '/airports.js', '/app.js', '/studio.js', '/extras.js', '/story.js', '/airlines.js', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];
const CDN = [
  'https://cdnjs.cloudflare.com/ajax/libs/d3/7.8.5/d3.min.js',
  'https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/dist/topojson-client.min.js',
  'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json',
  'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all([c.addAll(SHELL), ...CDN.map(u => c.add(new Request(u, { mode: 'cors' })).catch(() => {}))])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.pathname.startsWith('/api/') || url.hostname === 'api.open-meteo.com') return;
  // Network first for the page itself (fresh when online), cache when offline
  if (req.mode === 'navigate') {
    const key = url.pathname === '/' ? '/' : url.pathname;
    e.respondWith(fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' })).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(key, copy)); } return r; }).catch(() => caches.match(key).then(h => h || caches.match('/'))));
    return;
  }
  // Our own files: network first so a new version never mixes with old code; cache only when offline
  if (url.origin === self.location.origin) {
    e.respondWith(fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return r; }).catch(() => caches.match(req, { ignoreSearch: true })));
    return;
  }
  // Libraries, fonts and map data from CDNs: cache first, refresh in the background
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req);
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
