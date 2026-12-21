import { OpenComicError } from "./errors";
import { openZip } from "./zip";
import type { OpenedComic, RarRequest, RarResponse } from "./types";

const startsWith = (bytes: Uint8Array, sig: number[]) => sig.every((b, i) => bytes[i] === b);

/** Open a RAR in its own worker, which unpacks each page when it's needed. */
async function openRar(file: File): Promise<OpenedComic> {
  const worker = new Worker(new URL("./archive.worker.ts", import.meta.url));
  type Answer = Extract<RarResponse, { ok: true }>;
  const waiting = new Map<number, { resolve: (r: Answer) => void; reject: (e: Error) => void }>();
  let nextId = 0;
  let closed = false;

  const failAll = () => {
    waiting.forEach(({ reject }) => reject(new OpenComicError("corrupt")));
    waiting.clear();
  };
  const close = () => {
    closed = true;
    worker.terminate();
    failAll();
  };
  worker.onmessage = ({ data }: MessageEvent<RarResponse>) => {
    const request = waiting.get(data.id);
    waiting.delete(data.id);
    if (data.ok) request?.resolve(data);
    else request?.reject(new OpenComicError(data.code));
  };
  worker.onerror = (e) => {
    console.error("Studio: archive worker failed", e);
    failAll();
  };

  const ask = (request: { kind: "open"; file: File } | { kind: "page"; name: string }) =>
    new Promise<Answer>((resolve, reject) => {
      if (closed) return reject(new OpenComicError("corrupt"));
      const id = nextId++;
      waiting.set(id, { resolve, reject });
      worker.postMessage({ id, ...request } satisfies RarRequest);
    });

  try {
    const { names = [] } = await ask({ kind: "open", file });
    const pages = names.map((name) => ({
      name,
      load: async () => (await ask({ kind: "page", name })).page!,
    }));
    return { pages, close };
  } catch (e) {
    close();
    throw e;
  }
}

/**
 * Open a CBZ or CBR, with its pages in reading order. The format is
 * decided by the file's first bytes, not its extension: plenty of .cbr files
 * are really zips.
 */
export async function openComic(file: File): Promise<OpenedComic> {
  if (file.size === 0) throw new OpenComicError("corrupt");
  const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());

  if (startsWith(head, [0x50, 0x4b, 0x03, 0x04])) {
    return { pages: await openZip(file), close: () => {} };
  }
  if (startsWith(head, [0x52, 0x61, 0x72, 0x21, 0x1a, 0x07])) return openRar(file);
  if (startsWith(head, [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c])) throw new OpenComicError("cb7");
  if (startsWith(head, [0x25, 0x50, 0x44, 0x46])) throw new OpenComicError("pdf");
  throw new OpenComicError("unknown-format");
}
