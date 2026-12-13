const IMAGE_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
  avif: "image/avif",
  bmp: "image/bmp",
};

/** MIME type for a page image, or null for anything that isn't one
 * (ComicInfo.xml, macOS resource forks, hidden files, folders). */
export function imageType(path: string): string | null {
  const parts = path.split(/[\\/]/);
  if (parts.some((p) => p === "__MACOSX")) return null;
  const base = parts[parts.length - 1];
  if (!base || base.startsWith(".")) return null;
  const ext = base.split(".").pop()?.toLowerCase() ?? "";
  return IMAGE_TYPES[ext] ?? null;
}

/** Natural order, so "page2" comes before "page10". */
export const byPageName = (a: string, b: string) =>
  a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
