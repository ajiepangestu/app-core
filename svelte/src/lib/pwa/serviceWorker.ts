export interface ServiceWorkerOptions {
  version: string
  assets: string[]
  immutable: string[]
  defaultUrl?: string
}

export function createServiceWorker(options: ServiceWorkerOptions): void {
  const sw = self as unknown as ServiceWorkerGlobalScope
  const cacheName = `static-${options.version}`
  const precacheUrls = [...options.immutable, ...options.assets]

  sw.addEventListener('install', (event) => {
    event.waitUntil(
      caches
        .open(cacheName)
        .then((cache) => cache.addAll(precacheUrls))
        .then(() => sw.skipWaiting()),
    )
  })

  sw.addEventListener('activate', (event) => {
    event.waitUntil(
      caches
        .keys()
        .then((keys) => Promise.all(keys.filter((key) => key !== cacheName).map((key) => caches.delete(key))))
        .then(() => sw.clients.claim()),
    )
  })

  sw.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return
    const url = new URL(event.request.url)
    if (url.origin !== sw.location.origin) return

    // Only serve precached immutable/static assets from cache; never cache HTML/data endpoints
    if (precacheUrls.includes(url.pathname)) {
      event.respondWith(
        caches.match(event.request).then((cached) => cached ?? fetch(event.request)),
      )
    }
  })

  sw.addEventListener('push', (event) => {
    let payload: { title?: string; body?: string; icon?: string; data?: { url?: string } } = {}
    try {
      payload = event.data ? event.data.json() : {}
    } catch {
      payload = { body: event.data?.text() }
    }

    const title = payload.title || 'Notifikasi'
    const body = payload.body || ''
    const url = payload.data?.url || options.defaultUrl || '/'

    event.waitUntil(
      Promise.all([
        sw.registration.showNotification(title, {
          body,
          icon: payload.icon || '/images/logo/logo-pwa-192.png',
          data: { url },
        }),
        sw.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
          for (const client of clients) {
            client.postMessage({ type: 'PUSH_NOTIFICATION_RECEIVED', payload })
          }
        }),
      ]),
    )
  })

  sw.addEventListener('notificationclick', (event) => {
    event.notification.close()
    const targetUrl = (event.notification.data as { url?: string } | undefined)?.url || options.defaultUrl || '/'
    event.waitUntil(
      sw.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
        for (const client of clients) {
          if ('focus' in client) {
            void client.navigate(targetUrl)
            return client.focus()
          }
        }
        return sw.clients.openWindow ? sw.clients.openWindow(targetUrl) : undefined
      }),
    )
  })
}
