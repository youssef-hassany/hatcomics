// Turns photos into comic art, in the browser: flat colours with ink lines,
// black-and-white ink, halftone dots, or thin blue lines to trace over.
import { clamp } from "./geometry";
import type { PhotoFilter } from "./types";

export const PHOTO_FILTERS: { id: PhotoFilter; label: string }[] = [
  { id: "comic", label: "Comic" },
  { id: "ink", label: "Ink" },
  { id: "halftone", label: "Halftone" },
  { id: "trace", label: "Trace lines" },
  { id: "none", label: "Photo" },
];

/** Longest side the filters work at: enough for a full page, quick on a phone. */
export const FILTER_SIZE = 1100;

/** Separable blur; three box passes come close to a gaussian. */
function blur(src: Float32Array, w: number, h: number, sigma: number): Float32Array {
  const r = Math.max(1, Math.round(sigma * 0.95));
  let a = src;
  let b = new Float32Array(src.length);
  const pass = (from: Float32Array, to: Float32Array, len: number, lines: number, step: number, jump: number) => {
    const k = 1 / (r * 2 + 1);
    for (let l = 0; l < lines; l++) {
      const o = l * jump;
      let sum = from[o] * (r + 1);
      for (let i = 0; i < r; i++) sum += from[o + Math.min(i, len - 1) * step];
      for (let i = 0; i < len; i++) {
        sum += from[o + Math.min(i + r, len - 1) * step] - from[o + Math.max(i - r - 1, 0) * step];
        to[o + i * step] = sum * k;
      }
    }
  };
  for (let n = 0; n < 2; n++) {
    pass(a, b, w, h, 1, w);
    const next = a === src ? new Float32Array(src.length) : a;
    pass(b, next, h, w, w, 1);
    a = next;
    if (n === 0) b = new Float32Array(src.length);
  }
  return a;
}

/**
 * Kuwahara filter: each pixel takes the average of whichever neighbouring
 * square is most even. Flattens skin, walls and sky while edges stay sharp.
 */
function flatten(px: Uint8ClampedArray, w: number, h: number, r: number): Uint8ClampedArray {
  const W = w + 1;
  const sum = [0, 1, 2, 3].map(() => new Float64Array(W * (h + 1)));
  for (let y = 0; y < h; y++) {
    const row = [0, 0, 0, 0];
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const l = px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
      row[0] += px[i];
      row[1] += px[i + 1];
      row[2] += px[i + 2];
      row[3] += l * l;
      const at = (y + 1) * W + x + 1;
      for (let c = 0; c < 4; c++) sum[c][at] = sum[c][at - W] + row[c];
    }
  }
  const out = new Uint8ClampedArray(px.length);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let best = Infinity;
      let R = 0;
      let G = 0;
      let B = 0;
      for (let q = 0; q < 4; q++) {
        const x0 = Math.max(0, q & 1 ? x : x - r);
        const x1 = Math.min(w, (q & 1 ? x + r : x) + 1);
        const y0 = Math.max(0, q & 2 ? y : y - r);
        const y1 = Math.min(h, (q & 2 ? y + r : y) + 1);
        const n = (x1 - x0) * (y1 - y0);
        const a = y0 * W + x0;
        const b = y0 * W + x1;
        const c = y1 * W + x0;
        const d = y1 * W + x1;
        const area = (s: Float64Array) => (s[d] - s[b] - s[c] + s[a]) / n;
        const mr = area(sum[0]);
        const mg = area(sum[1]);
        const mb = area(sum[2]);
        const m = mr * 0.299 + mg * 0.587 + mb * 0.114;
        const spread = area(sum[3]) - m * m;
        if (spread < best) {
          best = spread;
          R = mr;
          G = mg;
          B = mb;
        }
      }
      const i = (y * w + x) * 4;
      out[i] = R;
      out[i + 1] = G;
      out[i + 2] = B;
      out[i + 3] = px[i + 3];
    }
  return out;
}

const lumaOf = (px: Uint8ClampedArray, n: number) => {
  const l = new Float32Array(n);
  for (let i = 0; i < n; i++) l[i] = px[i * 4] * 0.299 + px[i * 4 + 1] * 0.587 + px[i * 4 + 2] * 0.114;
  return l;
};

/** Ink lines: where a fine blur is clearly darker than a wide one. 0 none – 1 solid. */
function lines(luma: Float32Array, w: number, h: number, fine: number, strength: number): Float32Array {
  const a = blur(luma, w, h, fine);
  const b = blur(luma, w, h, fine * 2.4);
  const out = new Float32Array(luma.length);
  for (let i = 0; i < out.length; i++) out[i] = clamp((b[i] - a[i] - 2.2) * strength, 0, 1);
  return out;
}

/** Applies a filter to pixels in place. */
export function comicFilter(image: ImageData, filter: PhotoFilter) {
  if (filter === "none") return;
  const { width: w, height: h, data } = image;
  const n = w * h;
  const size = Math.max(w, h);
  const k = size / 1000;
  const smooth = flatten(data, w, h, Math.max(2, Math.round((filter === "comic" ? 5 : 3) * k)));
  const luma = lumaOf(smooth, n);

  // Stretch dull photos to full contrast first.
  const hist = new Uint32Array(256);
  for (let i = 0; i < n; i++) hist[Math.round(luma[i])]++;
  let lo = 0;
  let hi = 255;
  for (let sum = 0; lo < 120 && (sum += hist[lo]) < n * 0.02; ) lo++;
  for (let sum = 0; hi > 135 && (sum += hist[hi]) < n * 0.02; ) hi--;
  const stretch = (v: number) => clamp(((v - lo) / (hi - lo)) * 255, 0, 255);
  const ink = lines(luma, w, h, Math.max(0.9, 1.15 * k), 0.16);

  if (filter === "comic") {
    const levels = 6;
    for (let i = 0; i < n; i++) {
      const j = i * 4;
      const l = stretch(luma[i]);
      // Snap brightness to a few steps, keep the hue, and push the colour.
      // Steps have a soft edge, or a clear sky gets a jagged one across it.
      const at = (l / 255) * (levels - 1);
      const t = clamp((at - Math.floor(at) - 0.3) / 0.4, 0, 1);
      const step = (Math.floor(at) + t * t * (3 - 2 * t)) / (levels - 1);
      const soft = l / 255 + (step - l / 255) * 0.85;
      const lift = (0.08 + soft * 0.95) * 255;
      const s = 1.45;
      const x = (i % w) / (5.5 * k);
      const y = Math.floor(i / w) / (5.5 * k);
      // Halftone shading in the darker middle tones.
      const dot = l > 40 && l < 118 && Math.hypot(((x + y) % 2) - 1, ((((x - y) % 2) + 2) % 2) - 1) < 0.62 ? 0.8 : 1;
      const dark = l < 34 ? 0.25 : 1;
      for (let c = 0; c < 3; c++) {
        const v = lift + (smooth[j + c] - luma[i]) * s;
        data[j + c] = clamp(v * dot * dark, 0, 255) * (1 - ink[i]) + 17 * ink[i];
      }
    }
    return;
  }

  if (filter === "ink") {
    for (let i = 0; i < n; i++) {
      const j = i * 4;
      const l = stretch(luma[i]);
      const x = i % w;
      const y = Math.floor(i / w);
      // Solid blacks, then hatching where it's getting dark.
      const gap = 7 * k;
      const hatch = l < 104 && (x + y) % gap < gap * clamp((104 - l) / 90, 0.12, 0.6) ? 1 : 0;
      const v = Math.max(l < 52 ? 1 : 0, hatch, ink[i]);
      const c = 255 - v * 238;
      data[j] = data[j + 1] = data[j + 2] = c;
    }
    return;
  }

  if (filter === "halftone") {
    const cell = Math.max(4, 8.5 * k);
    const cos = Math.SQRT1_2;
    for (let i = 0; i < n; i++) {
      const j = i * 4;
      const x = i % w;
      const y = Math.floor(i / w);
      const u = ((x + y) * cos) / cell;
      const v = ((x - y) * cos) / cell;
      const d = Math.hypot(u - Math.round(u), v - Math.round(v));
      const shade = 1 - stretch(luma[i]) / 255;
      const r = Math.sqrt(shade) * (0.62 + 0.12 * shade * shade);
      const cover = clamp((r - d) * cell + 0.5, 0, 1);
      const c = 255 - Math.max(cover, ink[i] * 0.9) * 238;
      data[j] = data[j + 1] = data[j + 2] = c;
    }
    return;
  }

  // "trace": blue pencil lines on nothing.
  const pencil = lines(luma, w, h, Math.max(1, 1.5 * k), 0.24);
  for (let i = 0; i < n; i++) {
    const j = i * 4;
    data[j] = 74;
    data[j + 1] = 163;
    data[j + 2] = 223;
    data[j + 3] = Math.round(clamp(pencil[i] * 1.2, 0, 1) * 255 * (data[j + 3] / 255));
  }
}
