// Reads a CBZ (zip) without loading it: only the table of contents at the end
// of the file is read up front, and each page's bytes are sliced out of the
// file when that page is needed. Memory use doesn't grow with the file size.
//
// Zip layout used here (all little-endian):
//   [local header + data] ... [central directory] [zip64 records?] [end record]

import { inflateSync } from "fflate";
import { OpenComicError } from "./errors";
import { byPageName, imageType } from "./imageTypes";
import type { ComicPage } from "./types";

const END = 0x06054b50; // end of central directory
const END64 = 0x06064b50; // zip64 end of central directory
const END64_LOCATOR = 0x07064b50;
const ENTRY = 0x02014b50; // central directory entry
const LOCAL = 0x04034b50; // local file header
const MAX_U16 = 0xffff;
const MAX_U32 = 0xffffffff;

type Entry = {
  name: string;
  flags: number;
  method: number;
  compressedSize: number;
  size: number;
  /** Where the entry's local header starts. */
  offset: number;
};

const corrupt = () => new OpenComicError("corrupt");

async function view(file: Blob, start: number, end: number): Promise<DataView> {
  return new DataView(await file.slice(start, end).arrayBuffer());
}

const u64 = (v: DataView, at: number) => Number(v.getBigUint64(at, true));

/** Read the central directory: every file's name, size and position. */
async function readEntries(file: Blob): Promise<Entry[]> {
  // The end record is the last 22 bytes, plus up to 64 KB of archive comment.
  const tailStart = Math.max(0, file.size - (22 + MAX_U16));
  const tail = await view(file, tailStart, file.size);
  let end = -1;
  for (let i = tail.byteLength - 22; i >= 0; i--) {
    if (tail.getUint32(i, true) === END) {
      end = i;
      break;
    }
  }
  if (end < 0) throw corrupt();

  let count = tail.getUint16(end + 10, true);
  let dirSize = tail.getUint32(end + 12, true);
  let dirOffset = tail.getUint32(end + 16, true);

  // Zip64: archives over 4 GB or with more than 65,535 files.
  if (count === MAX_U16 || dirSize === MAX_U32 || dirOffset === MAX_U32) {
    const locator = end - 20;
    if (locator < 0 || tail.getUint32(locator, true) !== END64_LOCATOR) throw corrupt();
    const at = u64(tail, locator + 8);
    const rec = await view(file, at, at + 56);
    if (rec.byteLength < 56 || rec.getUint32(0, true) !== END64) throw corrupt();
    count = u64(rec, 32);
    dirSize = u64(rec, 40);
    dirOffset = u64(rec, 48);
  }
  if (dirOffset + dirSize > file.size) throw corrupt();

  const dir = await view(file, dirOffset, dirOffset + dirSize);
  const utf8 = new TextDecoder();
  const entries: Entry[] = [];
  let p = 0;
  for (let n = 0; n < count; n++) {
    if (p + 46 > dir.byteLength || dir.getUint32(p, true) !== ENTRY) throw corrupt();
    const nameLength = dir.getUint16(p + 28, true);
    const extraLength = dir.getUint16(p + 30, true);
    const commentLength = dir.getUint16(p + 32, true);
    const entry: Entry = {
      flags: dir.getUint16(p + 8, true),
      method: dir.getUint16(p + 10, true),
      compressedSize: dir.getUint32(p + 20, true),
      size: dir.getUint32(p + 24, true),
      offset: dir.getUint32(p + 42, true),
      name: utf8.decode(new Uint8Array(dir.buffer, dir.byteOffset + p + 46, nameLength)),
    };

    // Zip64 extra field: the real values of any field stored as 0xFFFFFFFF, in this order.
    let e = p + 46 + nameLength;
    const extraEnd = e + extraLength;
    while (e + 4 <= extraEnd) {
      const id = dir.getUint16(e, true);
      const length = dir.getUint16(e + 2, true);
      if (id === 0x0001) {
        let q = e + 4;
        if (entry.size === MAX_U32) {
          entry.size = u64(dir, q);
          q += 8;
        }
        if (entry.compressedSize === MAX_U32) {
          entry.compressedSize = u64(dir, q);
          q += 8;
        }
        if (entry.offset === MAX_U32) entry.offset = u64(dir, q);
      }
      e += 4 + length;
    }

    entries.push(entry);
    p = extraEnd + commentLength;
  }
  return entries;
}

/** Decompress raw deflate data, with the browser's own decoder when it has one. */
async function inflate(data: Blob, type: string): Promise<Blob> {
  try {
    const stream = data.stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Blob([await new Response(stream).blob()], { type });
  } catch {
    // Older browsers without "deflate-raw": decode this one page in memory.
    const bytes = inflateSync(new Uint8Array(await data.arrayBuffer()));
    return new Blob([bytes as BlobPart], { type });
  }
}

async function loadEntry(file: Blob, entry: Entry, type: string): Promise<Blob> {
  // The local header repeats the name and may have a different extra field,
  // so its length has to be read before the data can be found.
  const head = await view(file, entry.offset, entry.offset + 30);
  if (head.byteLength < 30 || head.getUint32(0, true) !== LOCAL) throw corrupt();
  const start = entry.offset + 30 + head.getUint16(26, true) + head.getUint16(28, true);
  const data = file.slice(start, start + entry.compressedSize, type);
  // Stored (method 0) is how most CBZs are made: the slice *is* the image,
  // still on disk until the browser draws it.
  return entry.method === 0 ? data : inflate(data, type);
}

/** Open a CBZ: returns its pages in reading order, each loaded on demand. */
export async function openZip(file: Blob): Promise<ComicPage[]> {
  const pages = (await readEntries(file))
    .filter((e) => !e.name.endsWith("/") && imageType(e.name))
    .sort((a, b) => byPageName(a.name, b.name));

  if (pages.length === 0) throw new OpenComicError("no-images");
  if (pages.some((e) => e.flags & 1)) throw new OpenComicError("encrypted");
  if (pages.some((e) => e.method !== 0 && e.method !== 8)) {
    throw new OpenComicError("unsupported-compression");
  }

  return pages.map((entry) => ({
    name: entry.name,
    load: () => loadEntry(file, entry, imageType(entry.name)!),
  }));
}
