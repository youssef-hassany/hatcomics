/** One page of an opened comic. `load` reads its image only when it's needed. */
export type ComicPage = { name: string; load: () => Promise<Blob> };

export type ArchiveErrorCode =
  | "cb7"
  | "pdf"
  | "unknown-format"
  | "encrypted"
  | "no-images"
  | "unsupported-compression"
  | "rar-too-big"
  | "corrupt";

/** What the RAR worker sends back: every page already unpacked. */
export type WorkerResponse =
  | { ok: true; pages: { name: string; blob: Blob }[] }
  | { ok: false; code: ArchiveErrorCode };
