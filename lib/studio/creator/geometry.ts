// Points, boxes and polygons. Pure functions, no DOM.

import type { Point } from "./types";

export type Rect = { x: number; y: number; width: number; height: number };

export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const round = (n: number, places = 2) => {
  const k = 10 ** places;
  return Math.round(n * k) / k;
};
export const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
export const add = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1]];

/** Small repeatable random generator (mulberry32). */
export function random(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rotate([x, y]: Point, [cx, cy]: Point, angle: number): Point {
  if (!angle) return [x, y];
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [cx + (x - cx) * cos - (y - cy) * sin, cy + (x - cx) * sin + (y - cy) * cos];
}

// ---------------------------------------------------------------------------
// Boxes
// ---------------------------------------------------------------------------

export const centerOf = (r: Rect): Point => [r.x + r.width / 2, r.y + r.height / 2];

export function boundsOf(points: readonly Point[]): Rect {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [x, y] of points) {
    if (x < x0) x0 = x;
    if (y < y0) y0 = y;
    if (x > x1) x1 = x;
    if (y > y1) y1 = y;
  }
  if (x0 === Infinity) return { x: 0, y: 0, width: 0, height: 0 };
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

export function unionRects(rects: Rect[]): Rect {
  return boundsOf(
    rects.flatMap((r): Point[] => [
      [r.x, r.y],
      [r.x + r.width, r.y + r.height],
    ])
  );
}

export const inflate = (r: Rect, by: number): Rect => ({
  x: r.x - by,
  y: r.y - by,
  width: r.width + by * 2,
  height: r.height + by * 2,
});

export const rectHas = (r: Rect, [x, y]: Point) =>
  x >= r.x && y >= r.y && x <= r.x + r.width && y <= r.y + r.height;

export const rectsMeet = (a: Rect, b: Rect) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

export const rectCorners = (r: Rect): Point[] => [
  [r.x, r.y],
  [r.x + r.width, r.y],
  [r.x + r.width, r.y + r.height],
  [r.x, r.y + r.height],
];

// ---------------------------------------------------------------------------
// Lines
// ---------------------------------------------------------------------------

/** Closest point on segment ab, and how far along it is (0–1). */
export function nearestOnSegment(p: Point, a: Point, b: Point): { point: Point; t: number } {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = dx * dx + dy * dy;
  const t = len ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len, 0, 1) : 0;
  return { point: [a[0] + dx * t, a[1] + dy * t], t };
}

export const segmentDistance = (p: Point, a: Point, b: Point) => dist(p, nearestOnSegment(p, a, b).point);

export function polylineDistance(p: Point, points: readonly Point[], closed = false): number {
  if (points.length === 1) return dist(p, points[0]);
  let best = Infinity;
  const n = closed ? points.length : points.length - 1;
  for (let i = 0; i < n; i++) best = Math.min(best, segmentDistance(p, points[i], points[(i + 1) % points.length]));
  return best;
}

/** Where two endless lines cross; `null` when parallel. */
export function lineCrossing(a: Point, b: Point, c: Point, d: Point): Point | null {
  const den = (a[0] - b[0]) * (c[1] - d[1]) - (a[1] - b[1]) * (c[0] - d[0]);
  if (Math.abs(den) < 1e-9) return null;
  const m = a[0] * b[1] - a[1] * b[0];
  const n = c[0] * d[1] - c[1] * d[0];
  return [(m * (c[0] - d[0]) - (a[0] - b[0]) * n) / den, (m * (c[1] - d[1]) - (a[1] - b[1]) * n) / den];
}

export function pathLength(points: readonly Point[]): number {
  let sum = 0;
  for (let i = 1; i < points.length; i++) sum += dist(points[i - 1], points[i]);
  return sum;
}

/** Same line with `n` evenly spaced points. */
export function resample(points: readonly Point[], n: number): Point[] {
  const total = pathLength(points);
  if (points.length < 2 || !total) return Array.from({ length: n }, () => [...points[0]] as Point);
  const step = total / (n - 1);
  const out: Point[] = [[...points[0]] as Point];
  let walked = 0;
  let next = step;
  for (let i = 1; i < points.length && out.length < n; i++) {
    const a = points[i - 1];
    const b = points[i];
    const len = dist(a, b);
    while (len && walked + len >= next - 1e-9 && out.length < n) {
      const t = (next - walked) / len;
      out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]);
      next += step;
    }
    walked += len;
  }
  while (out.length < n) out.push([...points[points.length - 1]] as Point);
  return out;
}

/** Ramer–Douglas–Peucker: indexes of the points worth keeping. */
export function simplifyIndexes(points: readonly Point[], tolerance: number): number[] {
  if (points.length < 3) return points.map((_, i) => i);
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    let far = -1;
    let max = tolerance;
    for (let i = a + 1; i < b; i++) {
      const d = segmentDistance(points[i], points[a], points[b]);
      if (d > max) {
        max = d;
        far = i;
      }
    }
    if (far > 0) {
      keep[far] = 1;
      stack.push([a, far], [far, b]);
    }
  }
  const out: number[] = [];
  keep.forEach((k, i) => k && out.push(i));
  return out;
}

export const simplify = (points: readonly Point[], tolerance: number): Point[] =>
  simplifyIndexes(points, tolerance).map((i) => points[i]);

// ---------------------------------------------------------------------------
// Polygons
// ---------------------------------------------------------------------------

/** Positive when the corners run clockwise on screen. */
export function signedArea(poly: readonly Point[]): number {
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    sum += x1 * y2 - x2 * y1;
  }
  return sum / 2;
}

export const polygonArea = (poly: readonly Point[]) => Math.abs(signedArea(poly));

export function pointInPolygon([x, y]: Point, poly: readonly Point[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * The part of a polygon on one side of the line a→b. `side` 1 keeps the right
 * of the direction of travel, -1 the left (y points down).
 */
export function clipByLine(poly: readonly Point[], a: Point, b: Point, side: 1 | -1): Point[] {
  const where = (p: Point) => side * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
  const out: Point[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const dp = where(p);
    const dq = where(q);
    if (dp >= 0) out.push(p);
    if ((dp > 0 && dq < 0) || (dp < 0 && dq > 0)) {
      const t = dp / (dp - dq);
      out.push([lerp(p[0], q[0], t), lerp(p[1], q[1], t)]);
    }
  }
  return dedupe(out);
}

/** Drop repeated corners. */
export function dedupe(poly: readonly Point[], tolerance = 0.01): Point[] {
  return poly.filter((p, i) => dist(p, poly[(i + poly.length - 1) % poly.length]) > tolerance);
}

/** Cut a polygon along a line, leaving a gap. */
export function cutPolygon(poly: readonly Point[], a: Point, b: Point, gap: number): [Point[], Point[]] {
  const len = dist(a, b) || 1;
  const nx = (-(b[1] - a[1]) / len) * (gap / 2);
  const ny = ((b[0] - a[0]) / len) * (gap / 2);
  const shift = (p: Point, k: number): Point => [p[0] + nx * k, p[1] + ny * k];
  return [clipByLine(poly, shift(a, -1), shift(b, -1), -1), clipByLine(poly, shift(a, 1), shift(b, 1), 1)];
}

/** Slide one edge along its normal; the neighbouring edges keep their direction. */
export function moveEdge(poly: readonly Point[], edge: number, by: Point): Point[] {
  const n = poly.length;
  const a = poly[edge];
  const b = poly[(edge + 1) % n];
  const before = poly[(edge + n - 1) % n];
  const after = poly[(edge + 2) % n];
  const a2 = add(a, by);
  const b2 = add(b, by);
  const out = poly.map((p) => [...p] as Point);
  out[edge] = lineCrossing(a2, b2, before, a) ?? a2;
  out[(edge + 1) % n] = lineCrossing(a2, b2, after, b) ?? b2;
  return out;
}

export function convexHull(points: readonly Point[]): Point[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cross = (o: Point, a: Point, b: Point) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: Point[]) => {
    const out: Point[] = [];
    for (const q of list) {
      while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop();
      out.push(q);
    }
    out.pop();
    return out;
  };
  return [...half(p), ...half([...p].reverse())];
}

/** How much of a polygon lies inside a convex one made by `convexHull`, as a share of its area. */
export function shareInside(poly: readonly Point[], hull: readonly Point[]): number {
  let left = [...poly];
  hull.forEach((a, i) => {
    left = clipByLine(left, a, hull[(i + 1) % hull.length], 1);
  });
  return left.length > 2 ? polygonArea(left) / polygonArea(poly) : 0;
}

// ---------------------------------------------------------------------------
// SVG path data
// ---------------------------------------------------------------------------

const f = (n: number) => String(Math.round(n * 100) / 100);

export const linePath = (points: readonly Point[], closed = false) =>
  points.length ? `M${points.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}${closed ? "Z" : ""}` : "";

/** A smooth curve through every point (Catmull–Rom as cubic Béziers). */
export function smoothPath(points: readonly Point[], closed = false, tension = 1): string {
  const n = points.length;
  if (n < 3) return linePath(points, closed);
  const at = (i: number) => (closed ? points[(i + n) % n] : points[clamp(i, 0, n - 1)]);
  let d = `M${f(points[0][0])} ${f(points[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const k = tension / 6;
    d += `C${f(p1[0] + (p2[0] - p0[0]) * k)} ${f(p1[1] + (p2[1] - p0[1]) * k)} ${f(p2[0] - (p3[0] - p1[0]) * k)} ${f(
      p2[1] - (p3[1] - p1[1]) * k
    )} ${f(p2[0])} ${f(p2[1])}`;
  }
  return closed ? `${d}Z` : d;
}

/** Polygon with rounded corners. */
export function roundedPath(poly: readonly Point[], radius: number): string {
  if (radius <= 0) return linePath(poly, true);
  const n = poly.length;
  let d = "";
  for (let i = 0; i < n; i++) {
    const p = poly[i];
    const a = poly[(i + n - 1) % n];
    const b = poly[(i + 1) % n];
    const r = Math.min(radius, dist(p, a) / 2, dist(p, b) / 2);
    const ta = r / (dist(p, a) || 1);
    const tb = r / (dist(p, b) || 1);
    const s: Point = [lerp(p[0], a[0], ta), lerp(p[1], a[1], ta)];
    const e: Point = [lerp(p[0], b[0], tb), lerp(p[1], b[1], tb)];
    d += `${i ? "L" : "M"}${f(s[0])} ${f(s[1])}Q${f(p[0])} ${f(p[1])} ${f(e[0])} ${f(e[1])}`;
  }
  return `${d}Z`;
}
