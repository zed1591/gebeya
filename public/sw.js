// Gebeya service worker — basic offline shell + asset caching.
const CACHE = 'gebeya-cache-v2'
const APP_SHELL = ['/', '/index.html', '/products', '/about', '/contact']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(APP_SHELL).catch(() => {}))
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  )
  self.clients.claim()
})

// Network-first for navigations, cache-first for static assets.
self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  // Never cache API/auth requests or cross-origin content. Caching only the
  // same-origin app shell prevents accidental persistence of private data.
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/') || url.pathname.startsWith('/auth/')) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (!response.ok) return response
          const copy = response.clone()
          caches.open(CACHE).then(cache => cache.put(request, copy))
          return response
        })
        .catch(() => caches.match(request).then(r => r || caches.match('/index.html')))
    )
    return
  }

  event.respondWith(
    caches.match(request).then(cached =>
      cached || fetch(request).then(response => {
        if (!response.ok) return response
        const copy = response.clone()
        caches.open(CACHE).then(cache => cache.put(request, copy))
        return response
      }).catch(() => cached)
    )
  )
})
