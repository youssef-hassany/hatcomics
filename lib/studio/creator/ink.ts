// Drawn lines: brushes, steadying a shaky hand, and rubbing out.
import { getStroke } from "perfect-freehand";
import { clamp, dist, lerp, linePath, segmentDistance, simplifyIndexes } from "./geometry";
import type { BrushId, FreedrawElement, Point } from "./types";

export type Brush = {
  id: BrushId;
  label: string;
  hint: string;
  /** How much pressure (or speed) changes the width, 0–1. */
  variability: number;
  /** Line width compared with the size picked. */
  size: number;
  /** Pointed ends, in line widths. */
  taper: number;
  opacity: number;
};

export const BRUSHES: Brush[] = [
  { id: "pen", label: "Ink pen", hint: "Clean outlines", variability: 0.45, size: 1.25, taper: 2.2, opacity: 100 },
  { id: "brush", label: "Ink brush", hint: "Thick and thin", variability: 0.8, size: 2.1, taper: 7, opacity: 100 },
  { id: "marker", label: "Marker", hint: "Same width all the way", variability: 0, size: 1.2, taper: 0, opacity: 100 },
  { id: "pencil", label: "Pencil", hint: "Soft grey sketching", variability: 0.35, size: 0.9, taper: 1, opacity: 75 },
  { id: "shade", label: "Shadow", hint: "See-through, darkens what's under it", variability: 0, size: 5, taper: 0, opacity: 28 },
];

export const brushOf = (id: BrushId) => BRUSHES.find((b) => b.id === id) ?? BRUSHES[0];

/** Outline of a drawn line, relative to its element. */
export function strokeOutline(
  points: readonly Point[],
  pressures: readonly number[],
  opts: { brush: BrushId; width: number; variability: number; simulatePressure: boolean; done: boolean }
): Point[] {
  const brush = brushOf(opts.brush);
  const size = opts.width * brush.size;
  const taper = opts.done ? size * brush.taper : 0;
  const input = opts.simulatePressure ? points : points.map((p, i) => [p[0], p[1], pressures[i] ?? 0.5]);
  return getStroke(input as number[][], {
    size,
    thinning: opts.variability,
    smoothing: 0.55,
    // The points were already steadied, so the ink follows them closely.
    streamline: opts.done ? 0.15 : 0.35,
    simulatePressure: opts.simulatePressure,
    easing: (t) => Math.sin((t * Math.PI) / 2),
    start: { taper, cap: true },
    end: { taper, cap: true },
    last: opts.done,
  }) as Point[];
}

/** Turn an outline polygon into a smooth closed path. */
export function outlinePath(outline: readonly Point[]): string {
  if (outline.length < 4) return linePath(outline, true);
  const f = (n: number) => n.toFixed(2);
  let d = `M${f(outline[0][0])} ${f(outline[0][1])}Q`;
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i];
    const b = outline[(i + 1) % outline.length];
    d += `${f(a[0])} ${f(a[1])} ${f((a[0] + b[0]) / 2)} ${f((a[1] + b[1]) / 2)} `;
  }
  return `${d}Z`;
}

export const freedrawPath = (el: FreedrawElement) =>
  outlinePath(
    strokeOutline(el.points, el.pressures, {
      brush: el.brush,
      width: el.strokeWidth,
      variability: el.strokeOptions.variability,
      simulatePressure: el.simulatePressure,
      done: true,
    })
  );

// ---------------------------------------------------------------------------
// Steady hand
// ---------------------------------------------------------------------------

type Sample = [x: number, y: number, pressure: number];

function evenly(points: readonly Point[], pressures: readonly number[], step: number): Sample[] {
  const out: Sample[] = [[points[0][0], points[0][1], pressures[0] ?? 0.5]];
  let left = step;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const len = dist(a, b);
    let at = left;
    while (at <= len) {
      const t = at / len;
      out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(pressures[i - 1] ?? 0.5, pressures[i] ?? 0.5, t)]);
      at += step;
    }
    left = at - len;
  }
  const end = points[points.length - 1];
  const tail = out[out.length - 1];
  if (Math.hypot(end[0] - tail[0], end[1] - tail[1]) > step * 0.2)
    out.push([end[0], end[1], pressures[points.length - 1] ?? 0.5]);
  return out;
}

/** Places where the line turns sharply on purpose; smoothing must not round them off. */
function corners(s: Sample[], reach: number): Set<number> {
  const turn = s.map((p, i) => {
    if (i < reach || i >= s.length - reach) return 0;
    const a = s[i - reach];
    const b = s[i + reach];
    const v = Math.atan2(p[1] - a[1], p[0] - a[0]);
    const w = Math.atan2(b[1] - p[1], b[0] - p[0]);
    const d = Math.abs(w - v);
    return Math.min(d, Math.PI * 2 - d);
  });
  const out = new Set<number>();
  turn.forEach((t, i) => {
    if (t < 1.05) return;
    for (let j = i - reach; j <= i + reach; j++) if ((turn[j] ?? 0) > t || (turn[j] === t && j < i)) return;
    out.add(i);
  });
  return out;
}

/**
 * Take the shake out of a finished line. `amount` 0 keeps every wobble, 1 gives
 * long clean curves. Corners and both ends stay where they were drawn.
 */
export function steady(points: readonly Point[], pressures: readonly number[], amount: number, scale: number) {
  const plain = { points: points.map((p) => [...p] as Point), pressures: [...pressures] };
  if (points.length < 4) return plain;
  const step = Math.max(1.2 / scale, 0.8);
  let s = evenly(points, pressures, step);
  if (s.length < 6) return plain;
  if (s.length > 3000) s = evenly(points, pressures, step * (s.length / 3000));

  if (amount > 0) {
    const fixed = corners(s, 7);
    fixed.add(0);
    fixed.add(s.length - 1);
    const marks = [...fixed].sort((a, b) => a - b);
    const sigma = 1.5 + amount * 17;
    const out = s.map((p) => [...p] as Sample);
    for (let m = 0; m + 1 < marks.length; m++) {
      const lo = marks[m];
      const hi = marks[m + 1];
      for (let i = lo + 1; i < hi; i++) {
        // Narrower near corners and ends, so the line still reaches them.
        const near = Math.min(i - lo, hi - i);
        const sg = Math.min(sigma, near / 2.2, (hi - lo) / 5);
        if (sg < 0.4) continue;
        const r = Math.min(near, Math.ceil(sg * 2.5));
        let x = 0;
        let y = 0;
        let p = 0;
        let w = 0;
        for (let j = -r; j <= r; j++) {
          const g = Math.exp(-(j * j) / (2 * sg * sg));
          const q = s[i + j];
          x += q[0] * g;
          y += q[1] * g;
          p += q[2] * g;
          w += g;
        }
        out[i] = [x / w, y / w, p / w];
      }
    }
    s = out;
  }

  const xy = s.map(([x, y]): Point => [x, y]);
  // Keep a point at least every few steps: the brush reads speed from their spacing.
  const keep = new Set(simplifyIndexes(xy, 0.35 / scale));
  const every = Math.max(4, Math.round(14 / scale / step));
  for (let i = 0; i < s.length; i += every) keep.add(i);
  const idx = [...keep].sort((a, b) => a - b);
  return {
    points: idx.map((i): Point => [Math.round(s[i][0] * 100) / 100, Math.round(s[i][1] * 100) / 100]),
    pressures: pressures.length ? idx.map((i) => Math.round(s[i][2] * 1000) / 1000) : [],
  };
}

// ---------------------------------------------------------------------------
// Rubbing out
// ---------------------------------------------------------------------------

/**
 * Rub a round eraser from a to b over a line. Returns what is left of it: one
 * list of points per remaining piece, or `null` if the eraser missed.
 */
export function rubOut(
  points: readonly Point[],
  pressures: readonly number[],
  a: Point,
  b: Point,
  radius: number
): { points: Point[]; pressures: number[] }[] | null {
  // Long gaps between points are filled in first, so only what was touched goes.
  const step = Math.max(radius / 3, 1);
  const dense: Point[] = [];
  const press: number[] = [];
  points.forEach((p, i) => {
    if (i) {
      const q = points[i - 1];
      const n = Math.min(400, Math.floor(dist(p, q) / step));
      for (let k = 1; k <= n; k++) {
        const t = k / (n + 1);
        dense.push([lerp(q[0], p[0], t), lerp(q[1], p[1], t)]);
        if (pressures.length) press.push(lerp(pressures[i - 1], pressures[i], t));
      }
    }
    dense.push(p);
    if (pressures.length) press.push(pressures[i]);
  });
  const gone = dense.map((p) => segmentDistance(p, a, b) <= radius);
  if (!gone.includes(true)) return null;
  const pieces: { points: Point[]; pressures: number[] }[] = [];
  let run: { points: Point[]; pressures: number[] } | null = null;
  dense.forEach((p, i) => {
    if (gone[i]) {
      run = null;
      return;
    }
    if (!run) pieces.push((run = { points: [], pressures: [] }));
    run.points.push(p);
    if (press.length) run.pressures.push(press[i]);
  });
  return pieces.filter((r) => r.points.length > 1);
}

/** Pen pressure, or a steady 0.5 for mice and fingers that always report the same. */
export const pressureOf = (e: PointerEvent) => (e.pointerType === "pen" ? clamp(e.pressure || 0.5, 0.05, 1) : 0.5);
