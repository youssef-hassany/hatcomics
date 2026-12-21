"use client";

import { useEffect, useRef, useState } from "react";
import { FileArchive, Loader2 } from "lucide-react";
import { ComicButton, ComicPanel, FormMessage, cn, display } from "@/components/ui/comic";
import ComicReader from "./ComicReader";
import { openComic } from "@/lib/studio/openComic";
import { OpenComicError } from "@/lib/studio/errors";
import type { OpenedComic } from "@/lib/studio/types";

const ACCEPT = ".cbz,.cbr,.zip,.rar,application/vnd.comicbook+zip,application/vnd.comicbook-rar";

/**
 * iOS doesn't know .cbz/.cbr, so with an `accept` filter its file picker greys
 * those files out. iPhone and iPad get no filter; the file's bytes are checked
 * after picking anyway. (iPadOS reports itself as a Mac, hence the touch check.)
 */
const isAppleMobile = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

type State =
  | { kind: "idle"; error?: string }
  | { kind: "loading"; name: string }
  | { kind: "reading"; title: string; comic: OpenedComic; fileKey: string };

const titleOf = (name: string) => name.replace(/\.(cbz|cbr|zip|rar)$/i, "");

/** Pick or drop a CBZ/CBR, unpack it in the browser, then open the reader. */
export default function StudioOpener() {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [dragging, setDragging] = useState(false);
  // Decided after mount: the server render can't know the device.
  const [accept, setAccept] = useState<string | undefined>(ACCEPT);
  useEffect(() => {
    if (isAppleMobile()) setAccept(undefined);
  }, []);
  // Leaving the page or the reader lets go of the file.
  const comic = state.kind === "reading" ? state.comic : null;
  useEffect(() => () => comic?.close(), [comic]);
  const inputRef = useRef<HTMLInputElement>(null);

  const open = async (file: File | undefined) => {
    if (!file || state.kind === "loading") return;
    setState({ kind: "loading", name: file.name });
    try {
      const comic = await openComic(file);
      setState({
        kind: "reading",
        title: titleOf(file.name),
        comic,
        fileKey: `${file.name}:${file.size}`,
      });
    } catch (e) {
      const error = e instanceof OpenComicError ? e.message : "Something went wrong opening this file. Try again.";
      setState({ kind: "idle", error });
    }
  };

  const loading = state.kind === "loading";

  return (
    <>
      <ComicPanel
        fill="white"
        padding="lg"
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          open(e.dataTransfer.files[0]);
        }}
        className={cn(
          "flex flex-col items-center gap-5 border-dashed text-center transition-colors",
          dragging && "bg-yellow-300"
        )}
      >
        <div className="flex h-16 w-16 -rotate-3 items-center justify-center border-4 border-black bg-orange-600 text-white">
          {loading ? (
            <Loader2 className="h-8 w-8 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            <FileArchive className="h-8 w-8" aria-hidden="true" />
          )}
        </div>

        <div aria-live="polite">
          <h2 className={`${display.className} text-3xl tracking-wide`}>
            {loading ? "Opening…" : "Drop a CBZ or CBR file here"}
          </h2>
          <p className="mt-1 text-lg font-medium text-zinc-700">
            {loading ? state.name : "or pick one from your device"}
          </p>
        </div>

        <ComicButton onClick={() => inputRef.current?.click()} disabled={loading}>
          Choose file
        </ComicButton>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            open(e.target.files?.[0]);
            e.target.value = ""; // so picking the same file again still fires
          }}
        />

        {state.kind === "idle" && state.error && (
          <FormMessage tone="error">{state.error}</FormMessage>
        )}
      </ComicPanel>

      {state.kind === "reading" && (
        <ComicReader
          title={state.title}
          pages={state.comic.pages}
          fileKey={state.fileKey}
          onClose={() => setState({ kind: "idle" })}
        />
      )}
    </>
  );
}
