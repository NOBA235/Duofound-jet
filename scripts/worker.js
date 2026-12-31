self.addEventListener('install', (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName)
      await cache.addAll(files.map((url) => new Request(url, { cache: 'reload' })))
    })(),
  ),
)
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith('duo-found-') && key !== cacheName) await caches.delete(key)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('message', (e) => {
  if (e.data !== 'verify' || !e.ports.length) return
  e.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName)
      for (const file of files) if (!(await cache.match(file))) return e.ports[0].postMessage(false)
      e.ports[0].postMessage(true)
    })(),
  )
})
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (url.origin !== location.origin || e.request.method !== 'GET') return
  const file = url.pathname === '/' ? '/index.html' : url.pathname
  if (files.includes(file))
    e.respondWith(
      caches.open(cacheName).then(async (cache) => (await cache.match(file)) || fetch(e.request)),
    )
})
