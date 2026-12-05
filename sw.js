// Tuner service worker: offline-first.
// RELEASE RULE: bump VERSION whenever any file below changes. The page is served
// from this cache, so a new version only reaches people through a new VERSION.
const VERSION = 'app-v95';

// The whole app shell. Every path here must exist, or install fails.
// (CSS, JS and images are inline in index.html; fonts are system fonts; recorded sounds are in sounds/.)
const SHELL = [
  './',                          // = manifest start_url
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-192.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
  './sounds/violin-G3.mp3',       // real violin reference tones (CC0, VSCO 2 CE)
  './sounds/violin-D4.mp3',
  './sounds/violin-A4.mp3',
  './sounds/violin-E5.mp3',
  // recorded drum kit for the accompaniment grooves
  './sounds/bell-127.mp3',
  './sounds/bell-85.mp3',
  './sounds/hat-127-1.mp3',
  './sounds/hat-127-2.mp3',
  './sounds/hat-63-1.mp3',
  './sounds/hat-63-2.mp3',
  './sounds/kick-127-1.mp3',
  './sounds/kick-127-2.mp3',
  './sounds/kick-31-1.mp3',
  './sounds/kick-31-2.mp3',
  './sounds/kick-63-1.mp3',
  './sounds/kick-63-2.mp3',
  './sounds/open-95.mp3',
  './sounds/pedal-127-1.mp3',
  './sounds/pedal-127-2.mp3',
  './sounds/pedal-85-1.mp3',
  './sounds/pedal-85-2.mp3',
  './sounds/ride-127-1.mp3',
  './sounds/ride-127-2.mp3',
  './sounds/ride-42-1.mp3',
  './sounds/ride-42-2.mp3',
  './sounds/ride-85-1.mp3',
  './sounds/ride-85-2.mp3',
  './sounds/rim-111.mp3',
  './sounds/rim-63.mp3',
  './sounds/shaker-100-1.mp3',
  './sounds/shaker-100-2.mp3',
  './sounds/snare-109.mp3',
  './sounds/snare-127.mp3',
  './sounds/snare-27.mp3',
  './sounds/snare-55.mp3',
  './sounds/snare-84.mp3',
  './sounds/swish-100.mp3',
  // upright piano for the Klavier view (CC0, VSCO 2 CE), one recording every major third
  './sounds/piano-33.mp3',
  './sounds/piano-37.mp3',
  './sounds/piano-41.mp3',
  './sounds/piano-45.mp3',
  './sounds/piano-49.mp3',
  './sounds/piano-53.mp3',
  './sounds/piano-57.mp3',
  './sounds/piano-61.mp3',
  './sounds/piano-65.mp3',
  './sounds/piano-69.mp3',
  './sounds/piano-73.mp3',
  './sounds/piano-77.mp3',
  './sounds/piano-81.mp3',
  './sounds/piano-85.mp3',
  './sounds/piano-89.mp3',
  './sounds/piano-93.mp3',
  './sounds/piano-97.mp3',
];

const NET_TIMEOUT_MS = 3000;

self.addEventListener('install', (event) => {
  // cache: 'reload' skips the browser's HTTP cache so the shell matches this VERSION.
  // No skipWaiting here: an update waits until the person taps "update".
  event.waitUntil(
    caches.open(VERSION).then((cache) => cache.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())         // first load is controlled straight away
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

function fetchWithTimeout(request, ms) {
  return new Promise((resolve, reject) => {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = setTimeout(() => { if (ctrl) ctrl.abort(); reject(new Error('timeout')); }, ms);
    fetch(request, ctrl ? { signal: ctrl.signal } : undefined)
      .then((res) => { clearTimeout(timer); resolve(res); }, (err) => { clearTimeout(timer); reject(err); });
  });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // the app makes no cross-origin requests

  // Any navigation inside the app (any hash, any query): the cached page, immediately.
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html').then((hit) => hit ||
        fetchWithTimeout(req, NET_TIMEOUT_MS).catch(() => caches.match('./')))
    );
    return;
  }

  // Static assets: cache first, then network (with timeout), saving what comes back.
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetchWithTimeout(req, NET_TIMEOUT_MS).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
        }
        return res;
      });
    })
  );
});
