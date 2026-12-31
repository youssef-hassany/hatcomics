// Copying and pasting. What's copied is plain JSON text, like Excalidraw's, so
// it can be pasted into another tab, a chat, or the data panel. Excalidraw's own
// clipboard is understood too.
import { copyElements, withChildren } from "./elements";
import { filesFor } from "./export";
import { restoreElements, restoreFiles } from "./restore";
import type { ComicClipboard, ComicElement } from "./types";

/** The elements with everything inside copied panels. */
export async function toClipboard(all: readonly ComicElement[], ids: Iterable<string>): Promise<ComicClipboard> {
  const picked = withChildren(all, ids);
  const elements = all.filter((e) => picked.has(e.id));
  return { type: "hatcomics/clipboard", elements, files: await filesFor([{ elements }]) };
}

/**
 * Put text on the clipboard. Call it straight from a click or key press: Safari
 * refuses any later moment, so text that takes a while follows as a promise.
 */
export async function writeClipboard(text: Promise<string>): Promise<void> {
  if (typeof ClipboardItem === "undefined") return navigator.clipboard.writeText(await text);
  await navigator.clipboard.write([new ClipboardItem({ "text/plain": text.then((t) => new Blob([t], { type: "text/plain" })) })]);
}

const KINDS = ["hatcomics/clipboard", "hatcomics/comic", "excalidraw/clipboard", "excalidraw"];

/** Elements in pasted text, or `null` if it's just text. */
export function fromClipboard(text: string): { elements: ComicElement[]; files: Map<string, Blob> } | null {
  if (!text.trimStart().startsWith("{") && !text.trimStart().startsWith("[")) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  const list = Array.isArray(raw) ? { elements: raw } : (raw as { type?: string; elements?: unknown; pages?: { elements?: unknown }[]; files?: unknown });
  if (!Array.isArray(raw) && !KINDS.includes(list.type ?? "")) return null;
  const elements = restoreElements("pages" in list && Array.isArray(list.pages) ? list.pages[0]?.elements : list.elements);
  return elements.length ? { elements: copyElements(elements, 0, 0), files: restoreFiles("files" in list ? list.files : null) } : null;
}
