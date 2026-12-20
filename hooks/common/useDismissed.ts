import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";

/**
 * Whether this account closed something on this device, remembered in localStorage.
 * Reads as dismissed until storage has been checked, so it never flashes up first.
 */
export const useDismissed = (key: string) => {
  const { userId } = useAuth();
  const storageKey = `hc-dismissed:${key}:${userId ?? "guest"}`;
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      setDismissed(localStorage.getItem(storageKey) !== null);
    } catch {
      setDismissed(false);
    }
  }, [storageKey]);

  const dismiss = useCallback(() => {
    try {
      localStorage.setItem(storageKey, String(Date.now()));
    } catch {
      // storage blocked (private mode): just hide for this visit
    }
    setDismissed(true);
  }, [storageKey]);

  return [dismissed, dismiss] as const;
};
