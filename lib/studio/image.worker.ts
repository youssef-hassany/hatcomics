/// <reference lib="webworker" />
// Image work off the main thread: finding panels and making grid thumbnails.
// Jobs run one at a time, so at most one full-size page is decoded here at once.

import { findPanels, type Box } from "./panels";

/** Width pages are shrunk to before scanning for panels; plenty to see gutters. */
const SCAN_WIDTH = 600;
/** Thumbnail width: sharp in a ~150 px grid cell on a 2x screen, ~20 KB each. */
const THUMB_WIDTH = 300;

export type ImageJob = { id: number; kind: "panels" | "thumb"; blob: Blob };
export type ImageResult = { id: number; boxes?: Box[]; thumb?: Blob | null };

function shrink(bitmap: ImageBitmap, maxWidth: number) {
  const width = Math.min(maxWidth, bitmap.width);
  const height = Math.max(1, Math.round((bitmap.height * width) / bitmap.width));
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("No 2D canvas in worker");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);
  return { canvas, ctx, width, height };
}

async function run({ id, kind, blob }: ImageJob): Promise<ImageResult> {
  const bitmap = await createImageBitmap(blob);
  try {
    if (kind === "thumb") {
      const { canvas } = shrink(bitmap, THUMB_WIDTH);
      return { id, thumb: await canvas.convertToBlob({ type: "image/jpeg", quality: 0.75 }) };
    }
    const { ctx, width, height } = shrink(bitmap, SCAN_WIDTH);
    const { data } = ctx.getImageData(0, 0, width, height);
    const lum = new Uint8Array(width * height);
    for (let i = 0, j = 0; i < lum.length; i++, j += 4) {
      lum[i] = (data[j] * 77 + data[j + 1] * 150 + data[j + 2] * 29) >> 8;
    }
    return { id, boxes: findPanels(lum, width, height) };
  } finally {
    bitmap.close();
  }
}

let queue = Promise.resolve();

self.onmessage = (event: MessageEvent<ImageJob>) => {
  const job = event.data;
  queue = queue.then(async () => {
    let result: ImageResult;
    try {
      result = await run(job);
    } catch (e) {
      // The reader falls back to the whole page / a plain placeholder.
      console.error(`Studio: ${job.kind} failed`, e);
      result = { id: job.id, boxes: [], thumb: null };
    }
    self.postMessage(result);
  });
};
