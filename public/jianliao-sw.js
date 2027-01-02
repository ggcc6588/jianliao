self.addEventListener("push", event => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch { payload = { body: event.data?.text() || "你有一条新消息" }; }
  const title = payload.title || "简聊";
  const options = {
    body: payload.body || "你收到了一条新消息",
    icon: "/jianliao/jianliao-icon.svg",
    badge: "/jianliao/jianliao-icon.svg",
    data: { url: payload.url || "/jianliao/" }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/jianliao/", self.location.origin).href;
  event.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(windows => {
    const existing = windows.find(client => client.url.startsWith(self.location.origin + "/jianliao/"));
    if (existing) return existing.focus();
    return clients.openWindow(target);
  }));
});
