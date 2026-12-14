/*
 * The worker of TheLever in the browser: it only shows the notices of the daily reminder, which the
 * room server sends as { title, body, url }, and opens the app at that url when one is touched. It
 * keeps nothing and answers no request of the page.
 */

self.addEventListener('install', () => {
  void self.skipWaiting();
});

self.addEventListener('push', (event) => {
  const notice = event.data ? event.data.json() : {};
  event.waitUntil(
    self.registration.showNotification(notice.title ?? 'TheLever', {
      body: notice.body ?? '',
      icon: '/icons/icon-192.png',
      // A new notice takes the place of the one of the day before, if it is still there.
      tag: 'daily-dilemma',
      data: { url: notice.url ?? '/app' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url ?? '/app', self.location.origin).href;
  event.waitUntil(self.clients.openWindow(url));
});
