const CACHE_NAME = 'enerpetrol-v88-chunk-recovery'
// Mantener la caché de la versión publicada anterior únicamente para archivos
// con hash que pueda necesitar una pestaña que siga abierta durante el cambio.
const PREVIOUS_CACHE = 'enerpetrol-v87-performance'
const SHELL = ['/', '/manifest.json']
const ESTATICOS = new Set(['/manifest.json', '/icon-192.png', '/icon-512.png'])
const ASSET_HASH = /^\/assets\/[^/]+-[A-Za-z0-9_-]{8,}\.(?:js|css|webp|png|jpg|jpeg|svg|woff2?|avif)$/i

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME)
    await cache.addAll(SHELL.map(path => new Request(path, { cache: 'reload' })))
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys
      .filter(key => key.startsWith('enerpetrol-') && key !== CACHE_NAME && key !== PREVIOUS_CACHE)
      .map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})

async function guardar(cache, request, response) {
  if (response.ok && response.type === 'basic') {
    try { await cache.put(request, response.clone()) } catch { /* cuota o caché no disponible */ }
  }
  return response
}

async function navegacion(request, url) {
  // Nunca guardar callbacks de autenticación o rutas con parámetros.
  const shellPublico = !url.search && (url.pathname === '/' || url.pathname === '/index.html')
  if (!shellPublico) return fetch(request)
  try {
    const response = await fetch(request, { cache: 'no-cache' })
    if (response.ok && response.headers.get('content-type')?.includes('text/html')) {
      try { await guardar(await caches.open(CACHE_NAME), '/', response) } catch { /* caché no disponible */ }
    }
    return response
  } catch (error) {
    const offline = await caches.match('/', { cacheName: CACHE_NAME }).catch(() => undefined)
    if (offline) return offline
    throw error
  }
}

async function assetEstatico(request, url) {
  let cache
  try {
    cache = await caches.open(CACHE_NAME)
    const cached = await cache.match(request)
    if (cached) return cached
    if (ASSET_HASH.test(url.pathname)) {
      const anterior = await caches.match(request, { cacheName: PREVIOUS_CACHE })
      if (anterior) return anterior
    }
  } catch { /* un error de almacenamiento no impide cargar desde la red */ }
  const response = await fetch(request)
  // No guardar respuestas HTML de un rewrite bajo el nombre de un archivo JS.
  if (cache && !response.headers.get('content-type')?.includes('text/html')) {
    await guardar(cache, request, response)
  }
  return response
}

self.addEventListener('fetch', event => {
  const request = event.request
  const url = new URL(request.url)
  // No interceptar APIs, otros orígenes, peticiones con credenciales HTTP o escrituras.
  if (request.method !== 'GET' || url.origin !== self.location.origin ||
      request.headers.has('authorization') || request.headers.has('range')) return
  if (request.mode === 'navigate') {
    event.respondWith(navegacion(request, url))
  } else if (!url.search && (ASSET_HASH.test(url.pathname) || ESTATICOS.has(url.pathname))) {
    event.respondWith(assetEstatico(request, url))
  }
})

// Manejar notificaciones push
self.addEventListener('push', (event) => {
  if (!event.data) return

  const data = event.data.json()
  const opciones = {
    body: data.body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    vibrate: [200, 100, 200],
    data: { url: data.url || '/' },
    actions: data.actions || [],
  }

  event.waitUntil(
    self.registration.showNotification(data.title || 'Enerpetrol', opciones)
  )
})

// Al tocar la notificación, abrir la app
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          return client.focus()
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(event.notification.data?.url || '/')
      }
    })
  )
})
