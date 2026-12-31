// Saving comics as pictures, CBZ, PDF, or a file that can be opened again.
import { zip } from "fflate";
import { artFor, artFailed, artReady, loadArt } from "./art";
import { needFont } from "./fonts";
import { panelsOf } from "./elements";
import { boundsOf } from "./geometry";
import { readingOrder } from "./page-ops";
import { panelPolygon } from "./panels";
import { picturesReady, toBinaryFile } from "./pictures";
import { pageCanvas, paintPage } from "./render";
import type { BinaryFile, Comic, ComicFile, Page, PanelElement } from "./types";

/** Load every drawing, font and picture these pages use. Returns what couldn't be loaded. */
export async function readyToPaint(pages: Page[]): Promise<string[]> {
  const elements = pages.flatMap((p) => p.elements);
  const art = new Set(elements.flatMap((e) => artFor(e) ?? []));
  const jobs: Promise<unknown>[] = [...art].map((name) => (artReady(name) ? Promise.resolve() : loadArt(name)));
  for (const e of elements) if (e.type === "text" || e.type === "balloon") jobs.push(needFont(e.fontFamily, e.text));
  jobs.push(picturesReady(elements.flatMap((e) => (e.type === "image" ? [{ id: e.fileId, filter: e.filter }] : []))));
  await Promise.all(jobs);
  return [...art].filter(artFailed);
}

/** Exported pages are twice the size they're drawn at, within what browsers can handle. */
export function exportWidth(page: Page, times = 2): number {
  const most = Math.min(times, 8000 / Math.max(page.width, page.height), Math.sqrt(4e7 / (page.width * page.height)));
  return Math.round(page.width * most);
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => {
        // Give the memory back now: pages are big and phones have little.
        canvas.width = 0;
        if (b) resolve(b);
        else reject(new Error("This page is too big for this browser to export."));
      },
      type,
      quality
    )
  );

export async function pageBlob(page: Page, type: "image/png" | "image/jpeg" = "image/png", times = 2): Promise<Blob> {
  await readyToPaint([page]);
  return toBlob(pageCanvas(page, exportWidth(page, times)), type, 0.92);
}

/** One panel on its own, for posts with one picture per panel. */
export async function panelBlob(page: Page, panel: PanelElement, times = 2): Promise<Blob> {
  await readyToPaint([page]);
  const pad = panel.strokeWidth;
  const k = Math.min(times, 4000 / Math.max(panel.width, panel.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round((panel.width + pad * 2) * k);
  canvas.height = Math.round((panel.height + pad * 2) * k);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(k, k);
  ctx.translate(-panel.x + pad, -panel.y + pad);
  paintPage(ctx, page, { scale: k, guides: false, cache: false });
  return toBlob(canvas, "image/png");
}

// ---------------------------------------------------------------------------
// Names
// ---------------------------------------------------------------------------

/** A file name every system accepts. Arabic titles stay as they are. */
export const fileName = (title: string) => title.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) || "comic";

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// ---------------------------------------------------------------------------
// CBZ
// ---------------------------------------------------------------------------

const xml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
type Progress = (done: number, total: number) => void;

const bytes = async (b: Blob) => new Uint8Array(await b.arrayBuffer());

/** Several files in one download. They're compressed already: only packed together. */
async function pack(files: Record<string, Uint8Array>, type: string): Promise<Blob> {
  const data = await new Promise<Uint8Array>((resolve, reject) => zip(files, { level: 0 }, (e, d) => (e ? reject(e) : resolve(d))));
  return new Blob([data as Uint8Array<ArrayBuffer>], { type });
}

/** Every page, or every panel, as its own picture. */
export async function toPictures(comic: Comic, what: "pages" | "panels", progress?: Progress): Promise<Blob> {
  const files: Record<string, Uint8Array> = {};
  const n = (i: number) => String(i + 1).padStart(2, "0");
  for (const [i, page] of comic.pages.entries()) {
    if (what === "pages") files[`page-${n(i)}.png`] = await bytes(await pageBlob(page));
    else for (const [j, panel] of readingOrder(panelsOf(page), comic.direction === "rtl").entries()) files[`page-${n(i)}-panel-${n(j)}.png`] = await bytes(await panelBlob(page, panel));
    progress?.(i + 1, comic.pages.length);
  }
  return pack(files, "application/zip");
}

/** First page, small: what the list of comics shows. */
export async function coverBlob(page: Page): Promise<Blob> {
  await readyToPaint([page]);
  return toBlob(pageCanvas(page, 360), "image/jpeg", 0.82);
}

/** A comic archive any reader opens, the studio's own included. */
export async function toCbz(comic: Comic, progress?: Progress): Promise<Blob> {
  const files: Record<string, Uint8Array> = {};
  const digits = Math.max(3, String(comic.pages.length).length);
  for (const [i, page] of comic.pages.entries()) {
    files[`${String(i + 1).padStart(digits, "0")}.png`] = await bytes(await pageBlob(page));
    progress?.(i + 1, comic.pages.length);
  }
  files["ComicInfo.xml"] = new TextEncoder().encode(
    `<?xml version="1.0" encoding="utf-8"?>\n<ComicInfo xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">\n  <Title>${xml(comic.title)}</Title>\n  <PageCount>${comic.pages.length}</PageCount>\n${comic.direction === "rtl" ? "  <Manga>YesAndRightToLeft</Manga>\n" : ""}</ComicInfo>\n`
  );
  return pack(files, "application/vnd.comicbook+zip");
}

// ---------------------------------------------------------------------------
// PDF
// ---------------------------------------------------------------------------

/** A small PDF: one full-page picture per page. */
export async function toPdf(comic: Comic, progress?: Progress): Promise<Blob> {
  const parts: (string | Uint8Array)[] = [];
  let at = 0;
  const offsets: number[] = [];
  const text = new TextEncoder();
  const push = (p: string | Uint8Array) => {
    const b = typeof p === "string" ? text.encode(p) : p;
    parts.push(b);
    at += b.length;
  };
  const object = (n: number, body: () => void) => {
    offsets[n] = at;
    push(`${n} 0 obj\n`);
    body();
    push("\nendobj\n");
  };
  /** PDF text strings are UTF-16 in hex, so any title works. */
  const hex = (s: string) => `<FEFF${Array.from({ length: s.length }, (_, i) => s.charCodeAt(i).toString(16).padStart(4, "0")).join("")}>`;
  push("%PDF-1.4\n");
  push(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
  const n = comic.pages.length;
  const pageId = (i: number) => 4 + i * 3;
  object(1, () => push(`<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /Direction /${comic.direction === "rtl" ? "R2L" : "L2R"} >> >>`));
  object(2, () => push(`<< /Type /Pages /Count ${n} /Kids [${comic.pages.map((_, i) => `${pageId(i)} 0 R`).join(" ")}] >>`));
  object(3, () => push(`<< /Title ${hex(comic.title)} /Creator (HatComics Studio) >>`));
  for (const [i, page] of comic.pages.entries()) {
    const jpg = await bytes(await pageBlob(page, "image/jpeg"));
    // 7 inches on the short side: close to a printed comic book.
    const k = 504 / Math.min(page.width, page.height);
    const w = (page.width * k).toFixed(2);
    const h = (page.height * k).toFixed(2);
    const px = exportWidth(page);
    const id = pageId(i);
    object(id, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /P ${id + 1} 0 R >> >> /Contents ${id + 2} 0 R >>`));
    object(id + 1, () => {
      push(`<< /Type /XObject /Subtype /Image /Width ${px} /Height ${Math.round((page.height * px) / page.width)} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`);
      push(jpg);
      push("\nendstream");
    });
    const draw = `q ${w} 0 0 ${h} 0 0 cm /P Do Q`;
    object(id + 2, () => push(`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`));
    progress?.(i + 1, n);
  }
  const start = at;
  const count = 4 + n * 3;
  push(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let i = 1; i < count; i++) push(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size ${count} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(parts as BlobPart[], { type: "application/pdf" });
}

// ---------------------------------------------------------------------------
// The comic itself
// ---------------------------------------------------------------------------

/** Pictures used on these pages, as data URLs. */
export async function filesFor(pages: Pick<Page, "elements">[]): Promise<Record<string, BinaryFile>> {
  const ids = new Set(pages.flatMap((p) => p.elements.flatMap((e) => (e.type === "image" ? [e.fileId] : []))));
  const out: Record<string, BinaryFile> = {};
  for (const id of ids) {
    const file = await toBinaryFile(id);
    if (file) out[id] = file;
  }
  return out;
}

export async function toComicFile(comic: Comic): Promise<Blob> {
  const file: ComicFile = {
    type: "hatcomics/comic",
    version: 1,
    source: "HatComics Studio",
    title: comic.title,
    direction: comic.direction,
    pages: comic.pages,
    files: await filesFor(comic.pages),
  };
  return new Blob([JSON.stringify(file)], { type: "application/json" });
}

/** Panels as the reader wants them: boxes in shares of the page, in reading order. */
export const readerPanels = (page: Page) =>
  panelsOf(page).map((p) => {
    const b = boundsOf(panelPolygon(p));
    const x = Math.max(0, b.x / page.width);
    const y = Math.max(0, b.y / page.height);
    return { x, y, w: Math.min(1 - x, b.width / page.width), h: Math.min(1 - y, b.height / page.height) };
  });
