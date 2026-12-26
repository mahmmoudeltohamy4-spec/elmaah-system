// إشعارات الموبايل
addEventListener('install', () => skipWaiting());
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('push', e => {
  let d = {}; try { d = e.data.json() } catch {}
  e.waitUntil(registration.showNotification(d.title || 'سيستم إلماح', { body: d.body || '', tag: d.tag, icon: 'app192.png', badge: 'badge.png', dir: 'rtl', lang: 'ar' }))
});
addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const w = (await clients.matchAll({ type: 'window', includeUncontrolled: true })).find(c => c.url.startsWith(registration.scope) && !c.url.includes('demo.html'));
    if (w) { await w.focus(); w.postMessage('bell') } else await clients.openWindow('./#bell')
  })())
});
