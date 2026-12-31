"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import ComicReader from "@/components/studio/ComicReader";
import { PageLock } from "@/components/studio/PageLock";
import { cn, ComicButton, display } from "@/components/ui/comic";
import { pageBlob, readerPanels } from "@/lib/studio/creator/export";
import { setPictureSource } from "@/lib/studio/creator/pictures";
import type { Stage } from "@/lib/studio/creator/stage";
import { loadComic, loadFile } from "@/lib/studio/creator/storage";
import { close, currentPage, fitView, open, setDrawer, setSide, stopTyping, useCreator } from "@/lib/studio/creator/store";
import type { Comic } from "@/lib/studio/creator/types";
import ExportDialog from "./ExportDialog";
import { Drawer, Rail } from "./Rail";
import ShortcutsDialog from "./ShortcutsDialog";
import SidePanel from "./SidePanel";
import StageView from "./StageView";
import Toolbar from "./Toolbar";
import TopBar, { PageNav } from "./TopBar";
import { useAutosave } from "./useAutosave";
import { usePhone, useWide } from "./useLayout";
import { useShortcuts } from "./useShortcuts";

type Loading = "loading" | "ready" | "missing" | "blocked";

/** Two tabs on the same comic would undo each other's work: say so. */
function useOneTab(id: string, ready: boolean) {
  useEffect(() => {
    if (!ready || !navigator.locks) return;
    let free = () => {};
    const held = new Promise<void>((done) => (free = done));
    void navigator.locks.request(`studio:${id}`, { ifAvailable: true }, (lock) => {
      if (lock) return held;
      toast.warning("This comic is open in another tab. Work in one of them: the last tab to save wins.", { duration: 9000 });
    });
    return () => free();
  }, [id, ready]);
}

function Message({ title, text }: { title: string; text: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 px-6 text-center">
      <h1 className={cn(display.className, "text-4xl tracking-wide")}>{title}</h1>
      <p className="max-w-md text-lg font-medium text-zinc-300">{text}</p>
      <ComicButton href="/studio/creator" size="sm" shadow="light">
        Your comics
      </ComicButton>
    </div>
  );
}

/** The comic as the reader wants it. Pages are drawn when they're turned to. */
function Reading({ comic, onClose }: { comic: Comic; onClose: () => void }) {
  const [startAt] = useState(() => Math.max(0, comic.pages.findIndex((p) => p.id === currentPage().id)));
  const pages = useMemo(() => comic.pages.map((p, i) => ({ name: `${i + 1}.jpg`, load: () => pageBlob(p, "image/jpeg") })), [comic]);
  const panels = useMemo(() => comic.pages.map(readerPanels), [comic]);
  return <ComicReader title={comic.title} pages={pages} panels={panels} rtl={comic.direction === "rtl"} startAt={startAt} fileKey={`creator:${comic.id}`} onClose={onClose} />;
}

/** The comic creator, full screen. */
export default function Editor({ id }: { id: string }) {
  const [state, setState] = useState<Loading>("loading");
  const ready = state === "ready";
  // Its clean-up saves; the one below then closes the comic. Keep them in this order.
  const saving = useAutosave(ready);
  const phone = usePhone();
  const wide = useWide();
  // On a phone the quick actions take the page number's place.
  const picked = useCreator((s) => s.selection.length > 0);
  const stage = useRef<Stage | null>(null);
  const [reading, setReading] = useState<Comic | null>(null);
  const [dialog, setDialog] = useState<"export" | "keys" | null>(null);
  const pageId = useCreator((s) => s.pageId);

  useEffect(() => {
    let live = true;
    setPictureSource(loadFile);
    loadComic(id).then(
      (comic) => {
        if (!live) return;
        if (comic) open(comic);
        setState(comic ? "ready" : "missing");
      },
      () => live && setState("blocked")
    );
    return () => {
      live = false;
      close();
    };
  }, [id]);
  useOneTab(id, ready);

  // Without room for both, the library and the settings take turns: whichever was opened last stays.
  // Phones and tablets held upright start with just the page.
  useLayoutEffect(() => {
    if (!ready || wide) return;
    setSide(null);
    if (phone || window.innerWidth < 1024) setDrawer(null);
    return useCreator.subscribe((s, was) => {
      if (!s.drawer || !s.side) return;
      if (s.side === was.side) setSide(null);
      else setDrawer(null);
    });
  }, [ready, phone, wide]);

  useEffect(() => {
    if (ready) fitView();
  }, [ready, pageId]);

  const showKeys = useCallback(() => setDialog("keys"), []);
  useShortcuts(ready && !reading && !dialog, stage, showKeys);

  const read = () => {
    stopTyping();
    setReading(useCreator.getState().comic);
  };

  return (
    <div className="fixed inset-0 z-[60] flex touch-pan-x touch-pan-y flex-col overflow-hidden bg-black text-zinc-100">
      <PageLock />
      {state === "loading" && <p className="flex flex-1 items-center justify-center text-lg font-semibold text-zinc-400">Opening your comic…</p>}
      {state === "missing" && <Message title="This comic isn't here" text="Comics are kept in the browser they were made in. It may have been made in another browser, or deleted." />}
      {state === "blocked" && <Message title="This browser won't let the studio save" text="Private windows and some privacy settings block it. Try a normal window, or another browser." />}
      {ready && (
        <>
          <TopBar saving={saving} onRead={read} onExport={() => (stopTyping(), setDialog("export"))} onKeys={showKeys} />
          <div className="relative flex min-h-0 flex-1 max-md:flex-col-reverse">
            <Rail />
            {!phone && <Drawer />}
            <main className="relative flex min-h-0 min-w-0 flex-1 flex-col">
              <StageView stage={stage} />
              {phone && !picked && <PageNav className="absolute left-1/2 top-2 z-10 -translate-x-1/2 border-2 border-zinc-800 bg-black/90" />}
              <Toolbar />
              {phone && <Drawer />}
              {phone && <SidePanel />}
            </main>
            {!phone && <SidePanel />}
          </div>
          <ExportDialog open={dialog === "export"} onClose={() => setDialog(null)} />
          <ShortcutsDialog open={dialog === "keys"} onClose={() => setDialog(null)} />
          {reading && <Reading comic={reading} onClose={() => setReading(null)} />}
        </>
      )}
    </div>
  );
}

