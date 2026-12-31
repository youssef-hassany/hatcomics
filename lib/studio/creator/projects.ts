// Making, copying and opening whole comics. They're saved right away, so the
// editor can load them by id.
import { newId } from "./elements";
import { exampleComic, layoutPage } from "./example";
import type { Layout, PageSize } from "./panels";
import { restoreComicFile } from "./restore";
import { loadComic, saveComic, saveFile } from "./storage";
import type { Comic } from "./types";

export async function newComic(options: { title: string; size: PageSize; layout: Layout | null; direction: Comic["direction"] }): Promise<string> {
  const { title, size, layout, direction } = options;
  const now = Date.now();
  const comic: Comic = {
    id: newId(),
    title: title.trim() || "Untitled comic",
    direction,
    pages: [layoutPage({ width: size.width, height: size.height }, layout, direction === "rtl")],
    created: now,
    updated: now,
  };
  await saveComic(comic, null);
  return comic.id;
}

export async function newExample(): Promise<string> {
  const comic = await exampleComic();
  await saveComic(comic, null);
  return comic.id;
}

/** Open a saved comic, or an Excalidraw drawing, as a new comic. */
export async function openFile(file: Blob): Promise<string> {
  const { file: saved, files } = restoreComicFile(await file.text());
  for (const [id, blob] of files) await saveFile(id, blob);
  const now = Date.now();
  const comic: Comic = { id: newId(), title: saved.title, direction: saved.direction, pages: saved.pages, created: now, updated: now };
  await saveComic(comic, null);
  return comic.id;
}

export async function copyComic(id: string, cover: Blob | null): Promise<void> {
  const comic = await loadComic(id);
  if (!comic) return;
  const now = Date.now();
  await saveComic({ ...comic, id: newId(), title: `${comic.title} (copy)`.slice(0, 120), created: now, updated: now }, cover);
}
