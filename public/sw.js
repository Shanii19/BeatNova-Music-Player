/* ═══════════════════════════════════════════════════════════
   Antigravity Player — Service Worker (Offline Support)
   ═══════════════════════════════════════════════════════════ */

const CACHE_NAME = 'antigravity-v1'
const STATIC_ASSETS = ['/', '/index.html', '/manifest.json']

/* ── Install: pre-cache static shell ─────────────────────── */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  )
  self.skipWaiting()
})

/* ── Activate: purge old caches ──────────────────────────── */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  )
  self.clients.claim()
})

/* ── Fetch: strategy per request type ────────────────────── */
self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  // Skip non-GET and cross-origin
  if (request.method !== 'GET' || url.origin !== location.origin) return

  // Audio files — network only (don't cache large blobs)
  if (/\.(mp3|wav|ogg|flac|aac|m4a|webm)$/i.test(url.pathname)) return

  // Navigation (HTML) — network first, fallback to cache
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((resp) => {
          const clone = resp.clone()
          caches.open(CACHE_NAME).then((c) => c.put(request, clone))
          return resp
        })
        .catch(() => caches.match('/index.html'))
    )
    return
  }

  // Static assets (JS, CSS, images, fonts) — cache first
  if (/\.(js|css|png|jpg|jpeg|svg|woff2?|ttf|ico|webp)$/i.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((resp) => {
            const clone = resp.clone()
            caches.open(CACHE_NAME).then((c) => c.put(request, clone))
            return resp
          })
      )
    )
    return
  }

  // All others — network first
  event.respondWith(
    fetch(request)
      .then((resp) => {
        const clone = resp.clone()
        caches.open(CACHE_NAME).then((c) => c.put(request, clone))
        return resp
      })
      .catch(() => caches.match(request))
  )
})
