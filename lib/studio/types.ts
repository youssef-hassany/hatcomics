/** One page of an opened comic. `load` reads its image only when it's needed. */
export type ComicPage = { name: string; load: () => Promise<Blob> };

/** An opened comic. Call `close` when done with it; its pages can't be loaded afterwards. */
export type OpenedComic = { pages: ComicPage[]; close: () => void };

export type ArchiveErrorCode =
  | "cb7"
  | "pdf"
  | "unknown-format"
  | "encrypted"
  | "no-images"
  | "unsupported-compression"
  | "rar-too-big"
  | "corrupt";

/** What the RAR worker is asked: open the archive once, then unpack pages by name. */
export type RarRequest = { id: number } & (
  | { kind: "open"; file: File }
  | { kind: "page"; name: string }
);

/** Its answer: page names (for "open") or the page's image (for "page"). */
export type RarResponse = { id: number } & (
  | { ok: true; names?: string[]; page?: Blob }
  | { ok: false; code: ArchiveErrorCode }
);
