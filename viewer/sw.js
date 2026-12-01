/* Service worker della app "Vicino a lei": gestisce solo le notifiche push. Nessuna cache. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

/* Legge il payload in ogni formato: JSON, testo semplice o vuoto. Non lancia mai errori. */
function readPush(e) {
  if (!e.data) return {};
  try { return e.data.json(); } catch (_) {}
  try { const t = e.data.text(); return t ? { body: t } : {}; } catch (_) {}
  return {};
}

self.addEventListener("push", e => {
  const d = readPush(e);
  const opts = {
    body: d.body || "",
    tag: d.tag || "mf-help",
    icon: "icon-192.png",
    badge: "icon-192.png",
    timestamp: Date.now(),
    data: { go: "aiuto" }
  };
  /* renotify e silent insieme non sono ammessi: o l'uno o l'altro */
  if (d.silent) {
    opts.silent = true;
  } else {
    opts.renotify = true;
    if (d.urgent) {
      opts.requireInteraction = true;
      opts.vibrate = [200, 100, 200, 100, 400];
    }
  }
  /* Su iPhone ogni push DEVE mostrare una notifica, altrimenti dopo poche volte il sistema
     revoca l'iscrizione. Se le opzioni fanno fallire la prima chiamata, ne mostro una semplice. */
  e.waitUntil(
    self.registration.showNotification(d.title || "Maria Francesca", opts)
      .catch(() => self.registration.showNotification("Maria Francesca", {
        body: d.body || "",
        tag: "mf-help",
        data: { go: "aiuto" }
      }))
  );
});

/* Se il sistema cambia o scade l'iscrizione, avviso l'app: appena aperta può reiscriversi */
self.addEventListener("pushsubscriptionchange", e => {
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of list) c.postMessage({ resub: true });
  })());
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of list) {
      if (c.url.startsWith(self.registration.scope)) {
        c.postMessage({ go: "aiuto" });
        if ("focus" in c) return c.focus();
      }
    }
    return self.clients.openWindow(new URL("./#aiuto", self.registration.scope).href);
  })());
});
