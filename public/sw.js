// Run Smart 서비스 워커: 푸시 알림을 보여주고, 알림을 누르면 앱을 연다.
// 서버(api/push-dispatch.ts)가 보내는 JSON { title, body, url, tag }를 그대로 쓴다.

const DEFAULT_TITLE = 'Run Smart';
const ICON_PATH = '/icon-192.png';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (error) {
    data = {};
  }
  event.waitUntil(
    self.registration.showNotification(data.title || DEFAULT_TITLE, {
      body: data.body || '',
      icon: ICON_PATH,
      badge: ICON_PATH,
      tag: data.tag,
      data: { url: data.url || '/' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (windows) => {
      const existing = windows[0];
      if (!existing) return self.clients.openWindow(targetUrl);
      await existing.focus();
      // 이미 열려 있는 앱은 주소만 바꿔 해당 시각을 고르게 한다 (navigate가 없으면 새 창으로 연다)
      return existing.navigate ? existing.navigate(targetUrl) : self.clients.openWindow(targetUrl);
    }),
  );
});
