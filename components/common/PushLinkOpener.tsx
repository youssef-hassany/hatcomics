"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Both must match public/sw.js.
const LINK_CACHE = "push-link";
const LINK_KEY = "/__push-link";

/** Older links are from a click that already opened its page some other way. */
const MAX_AGE_MS = 60_000;

/** Reads the link saved by the service worker and removes it, so it opens once. */
async function takeLink(): Promise<string | null> {
  const cache = await caches.open(LINK_CACHE);
  const saved = await cache.match(LINK_KEY);
  // Only the caller that removes it gets to use it.
  if (!saved || !(await cache.delete(LINK_KEY))) return null;
  const { url, at } = await saved.json();
  return Date.now() - at < MAX_AGE_MS ? url : null;
}

/**
 * Goes to the page of a clicked push notification. The service worker saves the
 * link and brings HatComics forward; this opens it when the worker asks, and
 * when the app starts or returns to the screen in case the message is missed.
 */
export default function PushLinkOpener() {
  const router = useRouter();

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("caches" in window)) return;

    const open = async () => {
      const link = await takeLink();
      if (!link || link === window.location.href) return;
      const url = new URL(link);
      if (url.origin === window.location.origin) {
        router.push(url.pathname + url.search + url.hash);
      } else {
        window.location.assign(link);
      }
    };
    const tryOpen = () => open().catch((error) => console.error("Push link failed:", error));

    const onMessage = (event: MessageEvent) => {
      if (event.data?.type !== "open-push-link") return;
      event.ports[0]?.postMessage("ok");
      tryOpen();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") tryOpen();
    };

    tryOpen();
    navigator.serviceWorker.addEventListener("message", onMessage);
    navigator.serviceWorker.startMessages();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      navigator.serviceWorker.removeEventListener("message", onMessage);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router]);

  return null;
}
