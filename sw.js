const CACHE_VERSION = 'v3';
const CACHE_NAME = 'reset-sos-' + CACHE_VERSION;

// Tous les fichiers à précacher au premier lancement (offline garanti)
const STATIC_ASSETS = [
  '/reset-sos/',
  '/reset-sos/index.html',
  '/reset-sos/manifest.json',
];

// Les 20 fichiers audio (phrases SOS + accompagnateur)
const AUDIO_ASSETS = [
  '/reset-sos/assets/audio/phrase_01.mp3',
  '/reset-sos/assets/audio/phrase_02.mp3',
  '/reset-sos/assets/audio/phrase_03.mp3',
  '/reset-sos/assets/audio/phrase_04.mp3',
  '/reset-sos/assets/audio/phrase_05.mp3',
  '/reset-sos/assets/audio/phrase_06.mp3',
  '/reset-sos/assets/audio/phrase_07.mp3',
  '/reset-sos/assets/audio/phrase_08.mp3',
  '/reset-sos/assets/audio/phrase_09.mp3',
  '/reset-sos/assets/audio/phrase_10.mp3',
  '/reset-sos/assets/audio/phrase_11.mp3',
  '/reset-sos/assets/audio/phrase_12.mp3',
  '/reset-sos/assets/audio/companion_01.mp3',
  '/reset-sos/assets/audio/companion_02.mp3',
  '/reset-sos/assets/audio/companion_03.mp3',
  '/reset-sos/assets/audio/companion_04.mp3',
  '/reset-sos/assets/audio/companion_05.mp3',
  '/reset-sos/assets/audio/companion_06.mp3',
  '/reset-sos/assets/audio/companion_07.mp3',
  '/reset-sos/assets/audio/companion_08.mp3',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // Précache les assets statiques (HTML, manifest)
      cache.addAll(STATIC_ASSETS).catch(() => {});
      // Précache les audios silencieusement (ne bloque pas l'install si un fichier manque)
      AUDIO_ASSETS.forEach(url => {
        cache.add(url).catch(() => {});
      });
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

// Stratégie : réseau d'abord, cache en fallback
// Pour les audios : cache d'abord (évite le délai réseau pendant une séance)
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  const isAudio = url.pathname.includes('/assets/audio/');

  if (isAudio) {
    // Cache-first pour les fichiers audio
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          return response;
        });
      })
    );
  } else {
    // Network-first pour tout le reste
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          return response;
        })
        .catch(() => caches.match(event.request))
    );
  }
});
