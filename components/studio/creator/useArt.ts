"use client";

import { useEffect, useState } from "react";
import { artReady, loadArt } from "@/lib/studio/creator/art";

/** Fetches art files and says when they're all here. */
export function useArtReady(...names: string[]): boolean {
  const key = names.join();
  const [ready, setReady] = useState(() => names.every(artReady));
  useEffect(() => {
    const list = key.split(",");
    if (list.every(artReady)) {
      setReady(true);
      return;
    }
    let live = true;
    setReady(false);
    void Promise.all(list.map(loadArt)).then(() => live && setReady(list.every(artReady)));
    return () => {
      live = false;
    };
  }, [key]);
  return ready;
}
