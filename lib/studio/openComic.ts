import { OpenComicError } from "./errors";
import { MAX_RAR_BYTES } from "./limits";
import { openZip } from "./zip";
import type { ComicPage, WorkerResponse } from "./types";

const startsWith = (bytes: Uint8Array, sig: number[]) => sig.every((b, i) => bytes[i] === b);

/** Unpack a whole RAR in a worker; its pages are already in memory afterwards. */
function openRar(file: File): Promise<ComicPage[]> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./archive.worker.ts", import.meta.url));
    worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
      worker.terminate();
      if (!e.data.ok) return reject(new OpenComicError(e.data.code));
      resolve(e.data.pages.map(({ name, blob }) => ({ name, load: () => Promise.resolve(blob) })));
    };
    worker.onerror = (e) => {
      worker.terminate();
      console.error("Studio worker failed", e);
      reject(new OpenComicError("corrupt"));
    };
    worker.postMessage(file);
  });
}

/**
 * Open a CBZ or CBR and return its pages in reading order. The format is
 * decided by the file's first bytes, not its extension: plenty of .cbr files
 * are really zips.
 */
export async function openComic(file: File): Promise<ComicPage[]> {
  if (file.size === 0) throw new OpenComicError("corrupt");
  const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());

  if (startsWith(head, [0x50, 0x4b, 0x03, 0x04])) return openZip(file);
  if (startsWith(head, [0x52, 0x61, 0x72, 0x21, 0x1a, 0x07])) {
    if (file.size > MAX_RAR_BYTES) throw new OpenComicError("rar-too-big");
    return openRar(file);
  }
  if (startsWith(head, [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c])) throw new OpenComicError("cb7");
  if (startsWith(head, [0x25, 0x50, 0x44, 0x46])) throw new OpenComicError("pdf");
  throw new OpenComicError("unknown-format");
}
