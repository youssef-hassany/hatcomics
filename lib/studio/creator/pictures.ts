// The photos in a comic: keeps them decoded, filtered and saved on this device.
import { comicFilter, FILTER_SIZE } from "./photo";
import type { BinaryFile, PhotoFilter } from "./types";

type Drawable = HTMLCanvasElement | ImageBitmap;

const blobs = new Map<string, Blob>();
const ready = new Map<string, Drawable>();
const busy = new Set<string>();
const broken = new Set<string>();
const listeners = new Set<() => void>();
let fetcher: ((id: string) => Promise<Blob | undefined>) | null = null;

/** Where pictures not in memory are read from (the device's database). */
export const setPictureSource = (fn: typeof fetcher) => {
  fetcher = fn;
};

export function onPictureReady(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export const addPicture = (id: string, blob: Blob) => {
  blobs.set(id, blob);
  broken.delete(id);
};

export async function pictureBlob(id: string): Promise<Blob | undefined> {
  const known = blobs.get(id);
  if (known) return known;
  const blob = await fetcher?.(id);
  if (blob) blobs.set(id, blob);
  return blob;
}

async function prepare(id: string, filter: PhotoFilter, key: string) {
  try {
    const blob = await pictureBlob(id);
    if (!blob) throw new Error("missing picture");
    const bitmap = await createImageBitmap(blob);
    if (filter === "none") ready.set(key, bitmap);
    else {
      const k = Math.min(1, FILTER_SIZE / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * k));
      canvas.height = Math.max(1, Math.round(bitmap.height * k));
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
      comicFilter(image, filter);
      ctx.putImageData(image, 0, 0);
      ready.set(key, canvas);
    }
  } catch {
    broken.add(key);
  } finally {
    busy.delete(key);
    listeners.forEach((fn) => fn());
  }
}

/** The picture if it's ready to draw; otherwise starts preparing it. */
export function picture(id: string, filter: PhotoFilter): Drawable | null {
  const key = `${id}:${filter}`;
  const known = ready.get(key);
  if (known) return known;
  if (!busy.has(key) && !broken.has(key)) {
    busy.add(key);
    void prepare(id, filter, key);
  }
  return null;
}

export const pictureBroken = (id: string, filter: PhotoFilter) => broken.has(`${id}:${filter}`);

/** Wait until every picture is ready, for exporting. */
export async function picturesReady(list: { id: string; filter: PhotoFilter }[]) {
  for (const { id, filter } of list) picture(id, filter);
  const left = () => list.some(({ id, filter }) => busy.has(`${id}:${filter}`));
  while (left()) await new Promise((r) => setTimeout(r, 40));
}

const MAX_SIDE = 2200;

/** Shrink a photo from a camera to what a page can use. Returns its size and data. */
export async function readPhoto(file: Blob): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;
  const k = Math.min(1, MAX_SIDE / Math.max(width, height));
  const keep = k === 1 && /^image\/(png|jpeg|webp|gif)$/.test(file.type) && file.size < 4_000_000;
  if (keep) {
    bitmap.close();
    return { blob: file, width, height };
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * k);
  canvas.height = Math.round(height * k);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  // Drawings with see-through parts stay PNG; photos are far smaller as JPEG.
  const png = file.type === "image/png" || file.type === "image/webp" || file.type === "image/svg+xml";
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, png ? "image/png" : "image/jpeg", 0.9));
  if (!blob) throw new Error("This picture couldn't be read.");
  return { blob, width: canvas.width, height: canvas.height };
}

export const toDataURL = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });

const IMAGE_DATA = /^data:(image\/(?:png|jpeg|webp|gif));base64,([a-z0-9+/=\s]+)$/i;

/** Pictures inside comic files are base64 text. Anything that isn't a plain picture is refused. */
export function fromDataURL(url: string): Blob | null {
  const m = IMAGE_DATA.exec(url);
  if (!m) return null;
  try {
    const bytes = Uint8Array.from(atob(m[2].replace(/\s/g, "")), (c) => c.charCodeAt(0));
    return new Blob([bytes], { type: m[1].toLowerCase() });
  } catch {
    return null;
  }
}

export async function toBinaryFile(id: string): Promise<BinaryFile | null> {
  const blob = await pictureBlob(id);
  return blob ? { id, mimeType: blob.type, dataURL: await toDataURL(blob), created: Date.now() } : null;
}
