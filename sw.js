// Tuner service worker: offline-first.
// RELEASE RULE: bump VERSION whenever any file below changes. The page is served
// from this cache, so a new version only reaches people through a new VERSION.
const VERSION = 'app-v197';
const SOUNDS_VERSION = 'sounds-v3';

// App shell (re-fetched on every VERSION bump) and audio shell (cached separately in SOUNDS_VERSION
// so code updates don't re-download ~6 MB of unchanged MP3s). Every path here must exist, or install fails.
// (Helpers are in music.js, rarely used parts in lazy/*.js, practice.js, band.js and bass-*.js, other JS and CSS are inline in index.html; fonts are system fonts; recorded sounds are in sounds/.)
const APP_SHELL = [
  './',                          // = manifest start_url
  './index.html',
  './music.js', './practice.js', './band.js',
  './bass-theory.js', './bass-data.js', './bass-audio.js',
  './lazy/rhythm.js', './lazy/cajon.js', './lazy/egit.js', './lazy/impro.js', './lazy/editor.js',   // loaded on first open
  './manifest.webmanifest', './liederbuch.webmanifest',
  './icons/liederbuch-32.png', './icons/liederbuch-180.png',
  './icons/liederbuch-192.png', './icons/liederbuch-512.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-192.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
  './icons/hands-piano.webp',   // piano hands, every combination of pressed fingers
];
const SOUND_SHELL = [
  // electric bass (CC0 1.0, Karoryfer Black And Blue Basses)
  './sounds/bass-23.mp3', './sounds/bass-26.mp3', './sounds/bass-29.mp3',
  './sounds/bass-32.mp3', './sounds/bass-35.mp3', './sounds/bass-38.mp3',
  './sounds/bass-41.mp3', './sounds/bass-44.mp3', './sounds/bass-47.mp3',
  './sounds/bass-50.mp3', './sounds/bass-53.mp3', './sounds/bass-56.mp3',
  './sounds/bass-m28.mp3', './sounds/bass-m38.mp3', './sounds/bass-ghost.mp3',
  './sounds/violin-G3.mp3',       // real violin reference tones (CC0, VSCO 2 CE)
  './sounds/violin-D4.mp3',
  './sounds/violin-A4.mp3',
  './sounds/violin-E5.mp3',
  // recorded strings and winds (CC0, VSCO 2 CE)
  './sounds/bassoon-41.mp3',
  './sounds/bassoon-45.mp3',
  './sounds/bassoon-48.mp3',
  './sounds/cello-36.mp3',
  './sounds/cello-40.mp3',
  './sounds/cello-43.mp3',
  './sounds/cello-50.mp3',
  './sounds/cello-53.mp3',
  './sounds/cello-57.mp3',
  './sounds/clarinet-53.mp3',
  './sounds/clarinet-58.mp3',
  './sounds/clarinet-62.mp3',
  './sounds/clarinet-65.mp3',
  './sounds/clarinet-70.mp3',
  './sounds/clarinet-74.mp3',
  './sounds/contrabass-28.mp3',
  './sounds/contrabass-30.mp3',
  './sounds/contrabass-34.mp3',
  './sounds/contrabass-36.mp3',
  './sounds/contrabass-38.mp3',
  './sounds/contrabass-40.mp3',
  './sounds/contrabass-44.mp3',
  './sounds/contrabass-45.mp3',
  './sounds/flute-69.mp3',
  './sounds/flute-72.mp3',
  './sounds/flute-76.mp3',
  './sounds/flute-81.mp3',
  './sounds/flute-84.mp3',
  './sounds/flute-88.mp3',
  './sounds/horn-53.mp3',
  './sounds/horn-57.mp3',
  './sounds/horn-60.mp3',
  './sounds/oboe-65.mp3',
  './sounds/oboe-70.mp3',
  './sounds/oboe-74.mp3',
  './sounds/oboe-77.mp3',
  './sounds/trombone-41.mp3',
  './sounds/trombone-46.mp3',
  './sounds/trombone-50.mp3',
  './sounds/trombone-53.mp3',
  './sounds/trombone-60.mp3',
  './sounds/trombone-63.mp3',
  './sounds/trumpet-63.mp3',
  './sounds/trumpet-67.mp3',
  './sounds/trumpet-70.mp3',
  './sounds/trumpet-74.mp3',
  './sounds/tuba-29.mp3',
  './sounds/tuba-34.mp3',
  './sounds/tuba-39.mp3',
  './sounds/tuba-41.mp3',
  './sounds/tuba-46.mp3',
  './sounds/tuba-50.mp3',
  './sounds/viola-48.mp3',
  './sounds/viola-55.mp3',
  './sounds/viola-62.mp3',
  './sounds/viola-69.mp3',
  // recorded drum kit for the accompaniment grooves
  './sounds/bell-127-1.mp3',
  './sounds/bell-127-2.mp3',
  './sounds/bell-85-1.mp3',
  './sounds/bell-85-2.mp3',
  './sounds/hat-127-1.mp3',
  './sounds/hat-127-2.mp3',
  './sounds/hat-35-1.mp3',
  './sounds/hat-35-2.mp3',
  './sounds/hat-60-1.mp3',
  './sounds/hat-60-2.mp3',
  './sounds/hat-95-1.mp3',
  './sounds/hat-95-2.mp3',
  './sounds/kick-127-1.mp3',
  './sounds/kick-127-2.mp3',
  './sounds/kick-45-1.mp3',
  './sounds/kick-45-2.mp3',
  './sounds/kick-85-1.mp3',
  './sounds/kick-85-2.mp3',
  './sounds/open-127-1.mp3',
  './sounds/open-127-2.mp3',
  './sounds/pedal-127-1.mp3',
  './sounds/pedal-127-2.mp3',
  './sounds/pedal-60-1.mp3',
  './sounds/pedal-60-2.mp3',
  './sounds/ride-127-1.mp3',
  './sounds/ride-127-2.mp3',
  './sounds/ride-50-1.mp3',
  './sounds/ride-50-2.mp3',
  './sounds/ride-90-1.mp3',
  './sounds/ride-90-2.mp3',
  './sounds/rideb-127-1.mp3',
  './sounds/rideb-127-2.mp3',
  './sounds/rideb-60-1.mp3',
  './sounds/rideb-60-2.mp3',
  './sounds/rideb-90-1.mp3',
  './sounds/rideb-90-2.mp3',
  './sounds/rim-127-1.mp3',
  './sounds/rim-127-2.mp3',
  './sounds/rim-50-1.mp3',
  './sounds/rim-50-2.mp3',
  './sounds/rim-90-1.mp3',
  './sounds/rim-90-2.mp3',
  './sounds/snare-127-1.mp3',
  './sounds/snare-127-2.mp3',
  './sounds/snare-30-1.mp3',
  './sounds/snare-30-2.mp3',
  './sounds/snare-60-1.mp3',
  './sounds/snare-60-2.mp3',
  './sounds/snare-95-1.mp3',
  './sounds/snare-95-2.mp3',
  // recorded cajon for Üben › Cajon (CC0, FreePats World Percussion)
  './sounds/cajon-bass-1.mp3',
  './sounds/cajon-bass-2.mp3',
  './sounds/cajon-ghost-1.mp3',
  './sounds/cajon-ghost-2.mp3',
  './sounds/cajon-slap-1.mp3',
  './sounds/cajon-slap-2.mp3',
  './sounds/cajon-tone-1.mp3',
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
  ...Array.from({ length: 23 }, (_, i) => `./sounds/egit-${40 + 2 * i}.mp3`),
  ...Array.from({ length: 14 }, (_, i) => `./sounds/egit-m${40 + 2 * i}.mp3`),
];
const SHELL = [...APP_SHELL, ...SOUND_SHELL];

const NET_TIMEOUT_MS = 3000;

// sw.js?lite=1: registered by a shared sing link (#mitsingen/…) on a phone that does not use the app.
// It keeps only the page, so guests don't download the sounds; opening the app itself later installs the full shell.
const LITE = /[?&]lite=1\b/.test(self.location.search);
const PREFIX = 'musikwerkzeug:' + encodeURIComponent(self.registration.scope) + ':';
const CACHE = PREFIX + VERSION + (LITE ? ':lite' : ':full');
const SOUNDS_CACHE = PREFIX + SOUNDS_VERSION;
const GRAND_CACHE = PREFIX + 'grand-v1';
const LITE_SHELL = ['./', './index.html', './music.js', './practice.js', './band.js', './manifest.webmanifest', './icons/icon-192.png', './icons/favicon-32.png'];

self.addEventListener('install', (event) => {
  // cache: 'reload' skips the browser's HTTP cache so the shell matches this VERSION.
  // No skipWaiting here: an update waits until the person taps "update".
  event.waitUntil((async () => {
    const appCache = await caches.open(CACHE);
    await appCache.addAll((LITE ? LITE_SHELL : APP_SHELL).map((u) => new Request(u, { cache: 'reload' })));
    if (LITE) return;
    const soundCache = await caches.open(SOUNDS_CACHE);
    const have = new Set((await soundCache.keys()).map((r) => r.url));
    const missing = SOUND_SHELL.filter((u) => !have.has(new URL(u, self.registration.scope).href));
    if (missing.length) await soundCache.addAll(missing.map((u) => new Request(u, { cache: 'reload' })));
  })());
});

async function removeOldCache(name) {
  if (name.startsWith(PREFIX)) {
    if (name !== CACHE && name !== GRAND_CACHE && (LITE || name !== SOUNDS_CACHE)) await caches.delete(name);
    return;
  }
  // Older releases used generic names shared by all projects on this origin.
  if (LITE || !/^app-v\d+$/.test(name) || Number(name.slice(5)) > 128) return;
  const scope = self.registration.scope;
  const cache = await caches.open(name);
  const manifest = await cache.match(new URL('manifest.webmanifest', scope).href);
  if (!manifest) return;
  const metadata = await manifest.json().catch(() => null);
  if (metadata?.name !== 'Musikwerkzeug') return;
  const requests = await cache.keys();
  if (requests.every(request => request.url.startsWith(scope))) await caches.delete(name);
}

// Deleting the old version's cache can take seconds on a phone. A page reload after "update" waits
// for activate, so activate only takes control; the clean-up runs afterwards, once the new page asks (CLEANUP).
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());         // first load is controlled straight away
});

let cleaned = null;
function cleanUp() {
  if (!cleaned) cleaned = caches.keys().then((keys) => Promise.allSettled(keys.map(removeOldCache)));
  return cleaned;
}

self.addEventListener('message', (event) => {
  if (event.data === 'OFFLINE_STATUS' && event.ports[0]) {
    event.waitUntil(checkOffline().then(ready => event.ports[0].postMessage(ready)));
  }
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
  if (event.data === 'CLEANUP') event.waitUntil(cleanUp());
});

async function checkOffline() {
  if (LITE) return false;
  const [appCache, soundCache] = await Promise.all([caches.open(CACHE), caches.open(SOUNDS_CACHE)]);
  const [appKeys, soundKeys] = await Promise.all([appCache.keys(), soundCache.keys()]);
  const appUrls = new Set(appKeys.map(request => request.url));
  const soundUrls = new Set(soundKeys.map(request => request.url));
  return APP_SHELL.every(path => appUrls.has(new URL(path, self.registration.scope).href))
      && SOUND_SHELL.every(path => soundUrls.has(new URL(path, self.registration.scope).href));
}

async function matchCurrent(request, options) {
  const hit = await caches.match(request, { ...options, cacheName: CACHE });
  if (hit || LITE) return hit;
  return caches.match(request, { ...options, cacheName: SOUNDS_CACHE });
}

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
  if (url.origin !== self.location.origin) return;   // Live sessions always use the network

  // The optional grand is fetched only by the piano player, never during installation.
  if (url.href.startsWith(new URL('sounds/grand/', self.registration.scope).href)) {
    event.respondWith((async () => {
      const cache = await caches.open(GRAND_CACHE);
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetchWithTimeout(req, 30000);
      if (res.ok && res.status === 200) {
        try { await cache.put(req, res.clone()); } catch {} // storage full: still play
      }
      return res;
    })());
    return;
  }

  // The presentation demo/ is its own page (not the app): network first, a saved copy only when offline.
  if (req.mode === 'navigate' && /\/demo\/(index\.html)?$/.test(url.pathname)) {
    event.respondWith(fetchWithTimeout(req, NET_TIMEOUT_MS).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => matchCurrent(req, { ignoreSearch: true }).then((hit) => hit || matchCurrent('./index.html'))));
    return;
  }
  // Any navigation inside the app (any hash, any query): the cached page, immediately.
  if (req.mode === 'navigate') {
    event.respondWith(
      matchCurrent('./index.html').then((hit) => hit ||
        fetchWithTimeout(req, NET_TIMEOUT_MS).catch(() => matchCurrent('./')))
    );
    return;
  }

  // Static assets: cache first, then network (with timeout), saving what comes back.
  event.respondWith(
    matchCurrent(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetchWithTimeout(req, NET_TIMEOUT_MS).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      });
    })
  );
});
