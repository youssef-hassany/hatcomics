// Outlines of plain shapes, clean or with a hand-drawn wobble (rough.js, the
// library behind Excalidraw's look), and pattern fills.
import { RoughGenerator } from "roughjs/bin/generator";
import { pathOf } from "./art";
import { clamp, linePath, roundedPath, smoothPath } from "./geometry";
import type { LinearElement, Point, ShapeElement } from "./types";

let generator: RoughGenerator | null = null;

/** The same outline drawn by an unsteady hand. */
export function roughen(d: string, roughness: number, seed: number, strokeWidth: number): string {
  if (!roughness || !d) return d;
  generator ??= new RoughGenerator();
  const drawable = generator.path(d, {
    roughness: roughness * 1.4,
    bowing: 1.1,
    seed: (seed % 2147483646) + 1,
    strokeWidth,
    maxRandomnessOffset: 2.4,
    preserveVertices: roughness < 2,
  });
  return drawable.sets
    .filter((s) => s.type === "path")
    .map((s) => generator!.opsToPath(s, 2))
    .join(" ");
}

const boxPoints = (w: number, h: number): Point[] => [[0, 0], [w, 0], [w, h], [0, h]];
const diamondPoints = (w: number, h: number): Point[] => [[w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]];

export function shapePath(el: ShapeElement): string {
  const { width: w, height: h } = el;
  const radius = el.roundness ? Math.min(48, Math.min(w, h) * 0.25) : 0;
  if (el.type === "rectangle") return roundedPath(boxPoints(w, h), radius);
  if (el.type === "diamond") return roundedPath(diamondPoints(w, h), radius);
  const f = (n: number) => n.toFixed(2);
  return `M0 ${f(h / 2)}A${f(w / 2)} ${f(h / 2)} 0 0 1 ${f(w)} ${f(h / 2)}A${f(w / 2)} ${f(h / 2)} 0 0 1 0 ${f(h / 2)}Z`;
}

export const linearPath = (el: LinearElement): string =>
  el.roundness && el.points.length > 2 ? smoothPath(el.points, el.polygon) : linePath(el.points, el.polygon);

/** Arrowhead at the end of a line: its outline, and whether it's filled. */
export function arrowhead(el: LinearElement, end: "start" | "end"): { d: string; filled: boolean } | null {
  const kind = end === "end" ? el.endArrowhead : el.startArrowhead;
  if (!kind || el.points.length < 2) return null;
  const pts = end === "end" ? el.points : [...el.points].reverse();
  const tip = pts[pts.length - 1];
  // Aim along the last stretch, not the last pixel.
  let from = pts[pts.length - 2];
  for (let i = pts.length - 2; i >= 0 && Math.hypot(tip[0] - from[0], tip[1] - from[1]) < el.strokeWidth * 3; i--) from = pts[i];
  const a = Math.atan2(tip[1] - from[1], tip[0] - from[0]);
  const size = clamp(el.strokeWidth * 4.6, 12, 90);
  if (kind === "dot") {
    const r = size * 0.32;
    return { d: `M${tip[0] - r} ${tip[1]}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`, filled: true };
  }
  const wing = (turn: number): Point => [tip[0] - Math.cos(a + turn) * size, tip[1] - Math.sin(a + turn) * size];
  return kind === "triangle"
    ? { d: linePath([wing(0.42), tip, wing(-0.42)], true), filled: true }
    : { d: linePath([wing(0.5), tip, wing(-0.5)]), filled: false };
}

/** Fill a closed path with hatching or halftone dots. Coordinates are the shape's own. */
export function paintPattern(ctx: CanvasRenderingContext2D, shape: Path2D, style: "hachure" | "cross-hatch" | "dots", w: number, h: number, line: number) {
  ctx.save();
  ctx.clip(shape);
  const pad = 20;
  if (style === "dots") {
    const step = Math.max(6, line * 2.6);
    const r = step * 0.27;
    ctx.beginPath();
    for (let y = -pad, row = 0; y < h + pad; y += step * 0.8, row++)
      for (let x = -pad + (row % 2 ? step / 2 : 0); x < w + pad; x += step) {
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
    ctx.fill();
  } else {
    const step = Math.max(6, line * 2.6);
    ctx.lineWidth = Math.max(1, line * 0.55);
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let x = -h - pad; x < w + pad; x += step) {
      ctx.moveTo(x, h + pad);
      ctx.lineTo(x + h + pad, -pad / 2);
    }
    if (style === "cross-hatch")
      for (let x = -pad; x < w + h + pad; x += step) {
        ctx.moveTo(x, h + pad);
        ctx.lineTo(x - h - pad, -pad / 2);
      }
    ctx.stroke();
  }
  ctx.restore();
}

export const toPath = pathOf;
