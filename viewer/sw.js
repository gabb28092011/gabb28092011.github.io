/* Service worker della app "Vicino a lei": gestisce solo le notifiche push. Nessuna cache. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) {}
  const silent = !!d.silent;
  e.waitUntil(self.registration.showNotification(d.title || "Maria Francesca", {
    body: d.body || "",
    tag: d.tag || "mf-help",
    renotify: !silent,          // renotify + silent insieme non sono ammessi
    silent: silent,
    requireInteraction: !!d.urgent,
    icon: "icon-192.png",
    badge: "icon-192.png",
    data: { go: "aiuto" }
  }));
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of list) {
      if (c.url.startsWith(self.registration.scope)) {
        c.postMessage({ go: "aiuto" });
        return c.focus();
      }
    }
    return self.clients.openWindow(new URL("./#aiuto", self.registration.scope).href);
  })());
});
