"use client";

import { useSyncExternalStore } from "react";
import { SMALL, WIDE } from "@/lib/studio/creator/screen";

function watch(query: string) {
  const subscribe = (fn: () => void) => {
    const m = window.matchMedia(query);
    m.addEventListener("change", fn);
    return () => m.removeEventListener("change", fn);
  };
  const now = () => window.matchMedia(query).matches;
  return () => useSyncExternalStore(subscribe, now, () => false);
}

/** True on phones and narrow windows, where the library and the settings are sheets over the page. */
export const usePhone = watch(SMALL);
/** True when both fit beside the page. In between they take turns. */
export const useWide = watch(WIDE);
