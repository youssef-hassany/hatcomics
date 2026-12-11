"use client";

import { useCallback, useEffect, useState } from "react";

export type PushStatus =
  | "loading"
  | "not-configured" // site was built without NEXT_PUBLIC_VAPID_PUBLIC_KEY
  | "insecure" // page not served over HTTPS (e.g. dev server over LAN)
  | "unsupported" // browser has no Web Push
  | "ios-install" // iPhone/iPad: push only works from the home-screen app
  | "denied" // user blocked notifications for the site
  | "off"
  | "on";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

const isIos = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  // iPadOS reports itself as a Mac
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

async function saveSubscription(subscription: PushSubscription) {
  const response = await fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(subscription.toJSON()),
  });
  if (!response.ok) throw new Error("Couldn't save push subscription");
}

export function usePushNotifications() {
  const [status, setStatus] = useState<PushStatus>("loading");
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      if (!VAPID_PUBLIC_KEY) {
        console.error(
          "Push is off: NEXT_PUBLIC_VAPID_PUBLIC_KEY was not set when the site was built.",
        );
        if (!cancelled) setStatus("not-configured");
        return;
      }
      if (!window.isSecureContext) {
        if (!cancelled) setStatus("insecure");
        return;
      }

      const supported =
        "serviceWorker" in navigator &&
        "PushManager" in window &&
        "Notification" in window;

      if (!supported) {
        if (!cancelled) {
          setStatus(isIos() && !isStandalone() ? "ios-install" : "unsupported");
        }
        return;
      }
      if (Notification.permission === "denied") {
        if (!cancelled) setStatus("denied");
        return;
      }

      try {
        const registration = await navigator.serviceWorker.register("/sw.js");
        const subscription = await registration.pushManager.getSubscription();
        // Re-save on each visit so the subscription follows whoever is
        // signed in on this browser now.
        if (subscription) await saveSubscription(subscription);
        if (!cancelled) setStatus(subscription ? "on" : "off");
      } catch (err) {
        console.error(err);
        if (!cancelled) setStatus("off");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  /** Resolves true once this device is subscribed. */
  const enable = useCallback(async (): Promise<boolean> => {
    setError(null);
    setIsPending(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "denied" : "off");
        return false;
      }

      const registration = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY!),
        }));

      await saveSubscription(subscription);
      setStatus("on");
      return true;
    } catch (err) {
      console.error(err);
      setError("Couldn't turn on push notifications. Try again.");
      return false;
    } finally {
      setIsPending(false);
    }
  }, []);

  const disable = useCallback(async () => {
    setError(null);
    setIsPending(true);
    try {
      const registration = await navigator.serviceWorker.getRegistration("/sw.js");
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        });
        await subscription.unsubscribe();
      }
      setStatus("off");
    } catch (err) {
      console.error(err);
      setError("Couldn't turn off push notifications. Try again.");
    } finally {
      setIsPending(false);
    }
  }, []);

  return { status, isPending, error, enable, disable };
}
