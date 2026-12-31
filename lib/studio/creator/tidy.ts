// "Tidy shapes": guess what a rough sketch was meant to be. Each candidate shape
// is fitted to the sketch and scored by how far the line strays from it.
import {
  boundsOf,
  centerOf,
  convexHull,
  dist,
  pathLength,
  polygonArea,
  polylineDistance,
  resample,
  rotate,
  segmentDistance,
  type Rect,
} from "./geometry";
import type { Point } from "./types";

export type TidyShape =
  | { kind: "line" | "arrow"; points: Point[] }
  | { kind: "polygon"; points: Point[] }
  | { kind: "rectangle" | "ellipse" | "diamond"; box: Rect; angle: number };

const SAMPLES = 72;

const ellipsePoints = (r: Rect, n = 48): Point[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [r.x + r.width / 2 + (Math.cos(a) * r.width) / 2, r.y + r.height / 2 + (Math.sin(a) * r.height) / 2];
  });

/** Average distance from the sketch to an outline, and back, as a share of its size. */
function misfit(sketch: Point[], outline: Point[], size: number): number {
  const there = sketch.reduce((sum, p) => sum + polylineDistance(p, outline, true), 0) / sketch.length;
  const check = resample([...outline, outline[0]], 40);
  const back = check.reduce((sum, p) => sum + polylineDistance(p, sketch, true), 0) / check.length;
  return (there * 0.6 + back * 0.4) / size;
}

/** The biggest triangle whose corners lie on the hull. */
function bestTriangle(hull: Point[]): Point[] | null {
  let best: Point[] | null = null;
  let area = 0;
  for (let i = 0; i < hull.length; i++)
    for (let j = i + 1; j < hull.length; j++)
      for (let k = j + 1; k < hull.length; k++) {
        const t = [hull[i], hull[j], hull[k]];
        const a = polygonArea(t);
        if (a > area) {
          area = a;
          best = t;
        }
      }
  return best;
}

/** Smallest rectangle around the hull, at any angle. */
function tightBox(hull: Point[]): { box: Rect; angle: number } {
  const c = centerOf(boundsOf(hull));
  let best = { box: boundsOf(hull), angle: 0 };
  let area = best.box.width * best.box.height;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i];
    const b = hull[(i + 1) % hull.length];
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const flat = boundsOf(hull.map((p) => rotate(p, c, -angle)));
    if (flat.width * flat.height < area * 0.97) {
      area = flat.width * flat.height;
      const mid = rotate(centerOf(flat), c, angle);
      best = { box: { x: mid[0] - flat.width / 2, y: mid[1] - flat.height / 2, width: flat.width, height: flat.height }, angle };
    }
  }
  // Keep the turn between -45° and 45°.
  let { angle } = best;
  let { box } = best;
  while (angle > Math.PI / 4 || angle < -Math.PI / 4) {
    angle += angle > 0 ? -Math.PI / 2 : Math.PI / 2;
    const [cx, cy] = centerOf(box);
    box = { x: cx - box.height / 2, y: cy - box.width / 2, width: box.height, height: box.width };
  }
  return { box, angle };
}

/** An open stroke: a straight line, or a shaft with a head at the end. */
function asLine(p: Point[], size: number): TidyShape | null {
  const start = p[0];
  const end = p[p.length - 1];
  const chord = dist(start, end);
  const length = pathLength(p);
  const stray = Math.max(...p.map((q) => segmentDistance(q, start, end)));
  if (chord > size * 0.85 && stray < chord * 0.055 && length < chord * 1.1) return { kind: "line", points: straighten(start, end) };

  // Arrow: straight as far as the tip, then short strokes doubling back.
  let tip = 0;
  p.forEach((q, i) => {
    if (dist(start, q) > dist(start, p[tip])) tip = i;
  });
  const shaft = p.slice(0, tip + 1);
  const head = p.slice(tip);
  const reach = dist(start, p[tip]);
  if (shaft.length < 8 || head.length < 4) return null;
  const headLength = pathLength(head);
  const straight = shaft.every((q) => segmentDistance(q, start, p[tip]) < reach * 0.07);
  const compact = head.every((q) => dist(q, p[tip]) < reach * 0.45);
  const wide = Math.max(...head.map((q) => segmentDistance(q, start, p[tip])));
  if (straight && compact && headLength > reach * 0.12 && headLength < reach * 1.3 && wide > reach * 0.05)
    return { kind: "arrow", points: straighten(start, p[tip]) };
  return null;
}

/** Nearly level or upright lines become exactly so. */
function straighten(a: Point, b: Point): Point[] {
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const quarter = Math.round(angle / (Math.PI / 2)) * (Math.PI / 2);
  if (Math.abs(angle - quarter) > 0.07) return [a, b];
  const len = dist(a, b);
  return [a, [a[0] + Math.round(Math.cos(quarter)) * len, a[1] + Math.round(Math.sin(quarter)) * len]];
}

/**
 * @param minSize sketches smaller than this are left alone: a dot is a dot
 * @param strictness lower accepts rougher sketches
 */
export function tidyShape(points: readonly Point[], minSize: number, strictness = 1): TidyShape | null {
  if (points.length < 5) return null;
  const box = boundsOf(points);
  const size = Math.hypot(box.width, box.height);
  if (size < minSize) return null;
  const p = resample(points, SAMPLES);
  const length = pathLength(points);
  const gap = dist(p[0], p[p.length - 1]);
  if (gap > length * 0.17) return asLine(p, size);
  if (length < size * 1.6) return null;

  const hull = convexHull(p);
  const tight = tightBox(hull);
  const upright = Math.abs(tight.angle) < 0.14;
  const rect = upright ? { box, angle: 0 } : tight;
  const corners = (b: Rect): Point[] => [
    [b.x, b.y],
    [b.x + b.width, b.y],
    [b.x + b.width, b.y + b.height],
    [b.x, b.y + b.height],
  ];
  const rectOutline = corners(rect.box).map((q) => rotate(q, centerOf(rect.box), rect.angle));
  const diamond: Point[] = [
    [box.x + box.width / 2, box.y],
    [box.x + box.width, box.y + box.height / 2],
    [box.x + box.width / 2, box.y + box.height],
    [box.x, box.y + box.height / 2],
  ];
  const triangle = bestTriangle(hull);

  const options: { shape: TidyShape; score: number }[] = [
    { shape: { kind: "ellipse", box, angle: 0 }, score: misfit(p, ellipsePoints(box), size) },
    { shape: { kind: "rectangle", ...rect }, score: misfit(p, rectOutline, size) * 1.04 },
    { shape: { kind: "diamond", box, angle: 0 }, score: misfit(p, diamond, size) * 1.04 },
  ];
  if (triangle) options.push({ shape: { kind: "polygon", points: triangle }, score: misfit(p, triangle, size) * 1.02 });
  options.sort((a, b) => a.score - b.score);
  const best = options[0];
  if (best.score > 0.045 / strictness) return null;
  const s = best.shape;
  // A nearly round ellipse was meant to be a circle; same for squares.
  if ((s.kind === "ellipse" || s.kind === "rectangle") && Math.abs(s.box.width / s.box.height - 1) < 0.13) {
    const side = (s.box.width + s.box.height) / 2;
    const [cx, cy] = centerOf(s.box);
    return { ...s, box: { x: cx - side / 2, y: cy - side / 2, width: side, height: side } };
  }
  return s;
}
