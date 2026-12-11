"use client";

import { useEffect } from "react";
import { useAuth } from "@clerk/nextjs";

/**
 * When nobody is signed in, drop this browser's push subscription so the
 * previous account's notifications stop arriving here. Covers signing out
 * from the user menu, from another tab, and an expired session.
 */
export default function PushSignOutCleanup() {
  const { isLoaded, isSignedIn } = useAuth();

  useEffect(() => {
    if (!isLoaded || isSignedIn) return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;

    (async () => {
      const registration = await navigator.serviceWorker.getRegistration("/sw.js");
      const subscription = await registration?.pushManager.getSubscription();
      if (!subscription) return;

      await fetch("/api/push/subscribe", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: subscription.endpoint }),
      }).catch(() => {});
      // Even if the request failed, unsubscribing makes the endpoint dead;
      // the server deletes it the next time a push to it comes back 410.
      await subscription.unsubscribe();
    })().catch((error) => console.error("Push cleanup failed:", error));
  }, [isLoaded, isSignedIn]);

  return null;
}
