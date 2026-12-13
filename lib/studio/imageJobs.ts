import type { Box } from "./panels";
import type { ComicPage } from "./types";
import type { ImageJob, ImageResult } from "./image.worker";

let worker: Worker | null = null;
let nextId = 0;
const pending = new Map<number, (r: ImageResult) => void>();

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL("./image.worker.ts", import.meta.url));
    worker.onmessage = (e: MessageEvent<ImageResult>) => {
      pending.get(e.data.id)?.(e.data);
      pending.delete(e.data.id);
    };
    worker.onerror = (e) => {
      console.error("Studio: image worker crashed", e);
      // Fallbacks for everything in flight; the next job starts a fresh worker.
      pending.forEach((resolve, id) => resolve({ id, boxes: [], thumb: null }));
      pending.clear();
      worker?.terminate();
      worker = null;
    };
  }
  return worker;
}

function run(kind: ImageJob["kind"], blob: Blob): Promise<ImageResult> {
  return new Promise((resolve) => {
    const id = nextId++;
    pending.set(id, resolve);
    getWorker().postMessage({ id, kind, blob } satisfies ImageJob);
  });
}

// Keyed by page, so results last as long as the opened file.
const panelCache = new WeakMap<ComicPage, Promise<Box[]>>();

/** Detected panels for a page (unordered, 0–1 coordinates). [] = whole page. */
export function detectPanels(page: ComicPage): Promise<Box[]> {
  let result = panelCache.get(page);
  if (!result) {
    result = page
      .load()
      .then((blob) => run("panels", blob))
      .then((r) => r.boxes ?? [])
      .catch(() => []);
    panelCache.set(page, result);
  }
  return result;
}

/** A small JPEG of the page for the page grid, or null if it couldn't be made. */
export function makeThumbnail(page: ComicPage): Promise<Blob | null> {
  return page
    .load()
    .then((blob) => run("thumb", blob))
    .then((r) => r.thumb ?? null)
    .catch(() => null);
}
