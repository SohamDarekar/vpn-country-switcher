// VPN Switcher service worker.
// Rule: /api/* is never cached (status must always be live). Static files: network first, cache as offline fallback.
const CACHE = "vpn-switcher-v3";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname === "/healthz") return; // network only, never cached

  const isPage = event.request.mode === "navigate";
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res.ok && (isPage || url.pathname.startsWith("/static/"))) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(isPage ? "/" : event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(isPage ? "/" : event.request))
  );
});

// Web Push: every push shows a notification (iOS revokes permission for silent pushes).
// One tag per switch: Firefox and Chrome replace the previous stage. Safari on iOS does not reliably
// replace by tag, so we also try to close the older notification of the same switch (best effort).
self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (_) { data = {}; }
  const title = data.title || "VPN Switcher";
  const tag = data.tag || "vpn-switcher";
  const options = {
    body: data.body || "Open the app for details.",
    tag,
    renotify: true,
    requireInteraction: !!data.urgent,
    icon: "/static/icons/icon-192.png",
    badge: "/static/icons/icon-192.png",
    data: { url: data.url || "/" },
  };
  event.waitUntil(
    self.registration.getNotifications({ tag })
      .then((old) => old.forEach((n) => n.close()))
      .catch(() => undefined)
      .then(() => self.registration.showNotification(title, options))
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((wins) => {
      for (const w of wins) {
        if (w.url.startsWith(self.location.origin) && "navigate" in w) {
          return w.navigate(target).then((c) => (c || w).focus());
        }
      }
      return self.clients.openWindow(target);
    })
  );
});
