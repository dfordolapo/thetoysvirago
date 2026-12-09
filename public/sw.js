const CACHE_NAME = 'thetoysvirago-v11';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/products.html',
  '/blog.html',
  '/manifest.webmanifest',
  '/src/style.css',
  '/assets/logo.webp',
  '/assets/hero-collection.webp',
  '/assets/hero-device.webp',
  '/assets/product-rose.webp',
  '/assets/rose-pair-duo.webp',
  '/assets/product-wand.webp',
  '/assets/product-serum.webp',
  '/assets/african-brute.webp',
  '/assets/category-games.webp',
  '/assets/thrusting-dildo-duo.webp',
  '/assets/thrusting-dildo-black.webp',
  '/assets/thrusting-dildo-brown.webp',
  '/assets/thrusting-dildo-tan.webp',
  '/assets/sucking-rabbit.webp',
  '/assets/sucking-rabbit-box.webp',
  '/assets/plugs-vault-chest.webp',
  '/assets/plugs-lineup-all.webp',
  '/assets/plug-size-small.webp',
  '/assets/plug-size-medium.webp',
  '/assets/plug-size-large.webp',
  '/assets/rabbit-cock-ring.webp',
  '/assets/rabbit-cock-ring-gold.webp'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE).catch(err => console.log('Cache prefill notice:', err));
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Only handle GET requests
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Network first, falling back to cache
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const contentType = networkResponse.headers.get('content-type') || '';
          const isImageReq = event.request.destination === 'image';
          if (!isImageReq || contentType.startsWith('image/')) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseClone);
            });
          }
        }
        return networkResponse;
      })
      .catch(async () => {
        const cached = await caches.match(event.request);
        if (cached) return cached;

        // If it's a page navigation request that failed offline, return cached /index.html or /products.html
        if (event.request.mode === 'navigate') {
          if (url.pathname.includes('/blog')) {
            const cachedBlog = await caches.match('/blog.html');
            if (cachedBlog) return cachedBlog;
          }
          if (url.pathname.includes('/products')) {
            const cachedProducts = await caches.match('/products.html');
            if (cachedProducts) return cachedProducts;
          }
          return caches.match('/index.html') || caches.match('/');
        }
        return null;
      })
  );
});

// Push notification listener
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { title: 'TheToysVirago', body: event.data ? event.data.text() : 'New order received!' };
  }
  const title = data.title || '🛍️ New Order Placed!';
  const options = {
    body: data.body || 'A customer has placed an order. Tap to review in Admin.',
    icon: '/assets/logo.jpg',
    badge: '/assets/logo.jpg',
    vibrate: [200, 100, 200],
    data: data.url || '/admin.html'
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

// Click notification listener
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const urlToOpen = event.notification.data || '/admin.html';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes('/admin') && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});
