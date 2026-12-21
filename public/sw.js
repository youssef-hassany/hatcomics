// HatComics service worker: shows Web Push notifications and opens their
// page when clicked. It does no caching.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }

  const title = data.title || "HatComics";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      icon: "/hatcomics.png",
      badge: "/hatcomics-logo.png",
      tag: data.tag || undefined,
      renotify: Boolean(data.tag),
      data: { url: data.url || "/notifications" },
    }),
  );
});

// The page to open is also saved here, because some browsers (iPhone above all)
// bring the app forward without telling it where to go. The page picks it up
// when it becomes visible: components/common/PushLinkOpener.tsx.
const LINK_CACHE = "push-link";
const LINK_KEY = "/__push-link";

const saveLink = async (url) => {
  const cache = await caches.open(LINK_CACHE);
  await cache.put(LINK_KEY, new Response(JSON.stringify({ url, at: Date.now() })));
};

/** Asks an open page to go to the saved link. False if it doesn't answer in time. */
const askPage = (client) =>
  new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => resolve(true);
    setTimeout(() => resolve(false), 1000);
    client.postMessage({ type: "open-push-link" }, [port2]);
  });

async function openLink(target) {
  await saveLink(target).catch(() => {});

  // Reuse an open HatComics tab if there is one, the one on screen first.
  const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const client = windows.find((c) => c.visibilityState === "visible") || windows[0];
  if (client) {
    try {
      const focused = (await client.focus()) || client;
      if (await askPage(focused)) return;
      // Rejects for pages this worker doesn't control.
      if (await focused.navigate(target)) return;
    } catch {
      // Fall through to a new window.
    }
  }
  await self.clients.openWindow(target);
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/notifications", self.location.origin).href;
  event.waitUntil(openLink(target));
});
