// Custom Push & Notification click handlers imported into the Workbox Service Worker
self.addEventListener('push', (event) => {
  if (!event.data) return;
  let payload = { title: 'TORESCO', body: 'Nueva novedad en el cafecito ☕', url: '/', tag: 'toresco-alert' };
  try {
    const parsed = event.data.json();
    payload = { ...payload, ...parsed };
  } catch {
    payload.body = event.data.text();
  }

  const options = {
    body: payload.body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: payload.tag || 'toresco-alert',
    renotify: true,
    data: {
      url: payload.url || '/',
      itemId: payload.itemId || null,
    },
  };

  if (payload.image && typeof payload.image === 'string' && payload.image.startsWith('/')) {
    options.image = payload.image;
  }

  event.waitUntil(self.registration.showNotification(payload.title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          if ('navigate' in client) {
            return client.navigate(targetUrl);
          }
          return client;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
