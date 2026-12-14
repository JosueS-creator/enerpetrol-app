const CACHE_NAME = 'enerpetrol-v86'
const HTML_FALLBACK = '/index.html'

const ASSETS_ESTATICOS = [
  '/',
  HTML_FALLBACK,
  '/manifest.json',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS_ESTATICOS))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('enerpetrol-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  )
})

async function guardarRespuesta(cache, request, response) {
  if (response && response.status === 200 && response.type === 'basic') {
    await cache.put(request, response.clone()).catch(() => {})
  }
  return response
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)

  if (request.method !== 'GET' || url.origin !== self.location.origin) return

  // La navegación siempre consulta primero la versión actual del servidor.
  // Solo usa el HTML guardado si el dispositivo está sin conexión.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then(async (response) => {
          const cache = await caches.open(CACHE_NAME)
          await guardarRespuesta(cache, HTML_FALLBACK, response)
          return response
        })
        .catch(async () => {
          const cached = await caches.match(HTML_FALLBACK) || await caches.match('/')
          return cached || new Response('Enerpetrol no está disponible sin conexión.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          })
        })
    )
    return
  }

  // Los archivos generados por Vite llevan hash en su nombre: pueden
  // servirse desde caché durante esta versión y se renuevan al activar v86.
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached
        return fetch(request).then(async (response) => {
          const cache = await caches.open(CACHE_NAME)
          return guardarRespuesta(cache, request, response)
        })
      })
    )
    return
  }

  // Para el resto de recursos propios, preferir red y conservar respaldo offline.
  event.respondWith(
    fetch(request)
      .then(async (response) => {
        const cache = await caches.open(CACHE_NAME)
        return guardarRespuesta(cache, request, response)
      })
      .catch(async () => {
        const cached = await caches.match(request)
        return cached || Response.error()
      })
  )
})

// Manejar notificaciones push.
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

// Al tocar la notificación, abrir la app.
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          return client.focus()
        }
      }
      if (clients.openWindow) return clients.openWindow(event.notification.data?.url || '/')
    })
  )
})
