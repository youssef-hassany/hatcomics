"use client";

import { useState } from "react";
import { BookOpen, FileJson, FileText, Grid2x2, ImageIcon, Images, Loader2, type LucideIcon } from "lucide-react";
import { cn, display, FormMessage } from "@/components/ui/comic";
import { Modal } from "@/components/ui/modal";
import { download, fileName, pageBlob, toCbz, toComicFile, toPdf, toPictures } from "@/lib/studio/creator/export";
import { currentPage, useCreator } from "@/lib/studio/creator/store";
import type { Comic } from "@/lib/studio/creator/types";

type Progress = (done: number, total: number) => void;
type Way = { id: string; label: string; hint: string; Icon: LucideIcon; make: (comic: Comic, progress: Progress) => Promise<[Blob, string]> };

const pageNumber = (comic: Comic) => comic.pages.findIndex((p) => p.id === currentPage().id) + 1;

const WAYS: Way[] = [
  { id: "page", label: "This page", hint: "PNG picture, to post anywhere", Icon: ImageIcon, make: async (c) => [await pageBlob(currentPage()), `${fileName(c.title)} - page ${pageNumber(c)}.png`] },
  { id: "pages", label: "Every page", hint: "PNG pictures in a zip", Icon: Images, make: async (c, p) => [await toPictures(c, "pages", p), `${fileName(c.title)} - pages.zip`] },
  { id: "panels", label: "Every panel", hint: "One picture each, for swipe-through posts", Icon: Grid2x2, make: async (c, p) => [await toPictures(c, "panels", p), `${fileName(c.title)} - panels.zip`] },
  { id: "cbz", label: "Comic book (CBZ)", hint: "Opens in the Studio reader and other comic apps", Icon: BookOpen, make: async (c, p) => [await toCbz(c, p), `${fileName(c.title)}.cbz`] },
  { id: "pdf", label: "PDF", hint: "To print or send", Icon: FileText, make: async (c, p) => [await toPdf(c, p), `${fileName(c.title)}.pdf`] },
  { id: "file", label: "Studio file", hint: "To keep a copy, or carry on in another browser", Icon: FileJson, make: async (c) => [await toComicFile(c), `${fileName(c.title)}.hatcomic.json`] },
];

/** Take the comic out of the studio. */
export default function ExportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [busy, setBusy] = useState<{ id: string; done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (way: Way) => {
    const { comic } = useCreator.getState();
    if (!comic || busy) return;
    setError(null);
    setBusy({ id: way.id, done: 0, total: 0 });
    try {
      const [blob, name] = await way.make(comic, (done, total) => setBusy({ id: way.id, done, total }));
      download(blob, name);
    } catch (e) {
      setError((e as Error).message || "This couldn't be made. Try again.");
    }
    setBusy(null);
  };

  return (
    <Modal isOpen={open} onClose={onClose} title="Export" onTop>
      <div className="grid gap-3 sm:grid-cols-2">
        {WAYS.map((way) => {
          const { id, label, hint, Icon } = way;
          const now = busy?.id === id ? busy : null;
          return (
            <button
              key={id}
              type="button"
              disabled={!!busy}
              onClick={() => void run(way)}
              className={cn(
                "flex cursor-pointer items-start gap-3 border-2 border-zinc-600 bg-zinc-950 p-3 text-left transition-colors hover:border-orange-500 motion-reduce:transition-none disabled:cursor-default",
                "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300",
                busy && !now && "opacity-40"
              )}
            >
              {now ? <Loader2 className="mt-0.5 h-6 w-6 shrink-0 animate-spin text-orange-500 motion-reduce:animate-none" aria-hidden="true" /> : <Icon className="mt-0.5 h-6 w-6 shrink-0 text-orange-500" aria-hidden="true" />}
              <span className="min-w-0">
                <span className={cn(display.className, "block text-xl leading-tight tracking-wide text-white")}>{label}</span>
                <span className="block text-sm font-medium text-zinc-400" aria-live="polite">
                  {now ? (now.total > 1 ? `Page ${Math.min(now.done + 1, now.total)} of ${now.total}…` : "Getting it ready…") : hint}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {error && (
        <div className="mt-4">
          <FormMessage tone="error">{error}</FormMessage>
        </div>
      )}
      <p className="mt-4 text-sm font-medium text-zinc-400">Everything is made in your browser. Blue pencil guides are left out. Pictures come out at twice the page’s size.</p>
    </Modal>
  );
}
