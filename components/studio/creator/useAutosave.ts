"use client";

import { useEffect, useState } from "react";
import { coverBlob } from "@/lib/studio/creator/export";
import { forgetRasters } from "@/lib/studio/creator/render";
import { isFull, saveComic } from "@/lib/studio/creator/storage";
import { close, useCreator } from "@/lib/studio/creator/store";
import type { Comic, Page } from "@/lib/studio/creator/types";

export type SaveState = "saved" | "saving" | "full" | "failed";

const PAUSE = 800;

/** Saves the open comic a moment after each change, and closes it on the way out. */
export function useAutosave(ready: boolean): SaveState {
  const [state, setState] = useState<SaveState>("saved");
  useEffect(() => {
    if (!ready) return;
    let saved: Comic | null = useCreator.getState().comic;
    let pictured: Page | null = null;
    let timer = 0;
    let busy = false;
    let gone = false;

    /** `quick` skips the cover: for when the page is going away. */
    const save = async (quick = false) => {
      clearTimeout(timer);
      const { comic } = useCreator.getState();
      if (!comic || comic === saved || (busy && !quick)) return;
      busy = true;
      const first = comic.pages[0];
      try {
        const cover = quick || first === pictured ? undefined : await coverBlob(first).catch(() => undefined);
        await saveComic(comic, cover);
        saved = comic;
        if (cover) pictured = first;
        if (!gone) setState(useCreator.getState().comic === comic ? "saved" : "saving");
      } catch (e) {
        if (!gone) setState(isFull(e) ? "full" : "failed");
      }
      busy = false;
      // Something changed while that was being written.
      if (!gone && useCreator.getState().comic !== comic) later();
    };
    const later = () => {
      clearTimeout(timer);
      timer = window.setTimeout(save, PAUSE);
    };

    const off = useCreator.subscribe((s, was) => {
      if ((s.comic === was.comic && s.gesture === was.gesture) || s.comic === saved || !s.comic) return;
      if (s.gesture && !s.typing) return; // wait for the drag to end
      setState("saving");
      later();
    });
    const leaving = () => {
      if (document.visibilityState === "hidden") void save(true);
    };
    const unload = () => void save(true);
    document.addEventListener("visibilitychange", leaving);
    window.addEventListener("pagehide", unload);
    return () => {
      gone = true;
      off();
      document.removeEventListener("visibilitychange", leaving);
      window.removeEventListener("pagehide", unload);
      const { comic } = useCreator.getState();
      clearTimeout(timer);
      if (comic && comic !== saved) {
        const first = comic.pages[0];
        void saveComic(comic)
          .then(() => (first === pictured ? null : coverBlob(first).then((c) => saveComic(comic, c))))
          .catch(() => {});
      }
      close();
      forgetRasters();
    };
  }, [ready]);
  return state;
}
