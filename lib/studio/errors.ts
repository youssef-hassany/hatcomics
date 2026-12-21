import { MAX_SOLID_RAR_MB } from "./limits";
import type { ArchiveErrorCode } from "./types";

/** What to tell the reader for each failure: what went wrong and what to try. */
const MESSAGES: Record<ArchiveErrorCode, string> = {
  cb7: "This is a CB7 (7-Zip) file. Studio reads CBZ and CBR for now.",
  pdf: "This is a PDF. Studio reads CBZ and CBR files.",
  "unknown-format": "This isn't a CBZ or CBR archive. Check that you picked the right file.",
  encrypted: "This archive is password-protected. Remove the password and try again.",
  "no-images": "There are no page images (JPG, PNG, WebP, GIF, AVIF) inside this archive.",
  "unsupported-compression":
    "This CBZ was packed with a compression method Studio can't read. Repack it as a normal zip and try again.",
  "rar-too-big": `This CBR is packed as one solid block, and those are limited to ${MAX_SOLID_RAR_MB} MB. A CBZ copy of this comic will open at any size.`,
  corrupt: "This file couldn't be read. It may be damaged or only partly downloaded.",
};

export class OpenComicError extends Error {
  code: ArchiveErrorCode;
  constructor(code: ArchiveErrorCode, message = MESSAGES[code]) {
    super(message);
    this.code = code;
  }
}
