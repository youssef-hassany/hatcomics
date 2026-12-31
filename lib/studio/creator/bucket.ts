// The paint bucket. On ready-made art it recolours the part you clicked. In
// your own drawing it floods the area up to your lines, forgiving small gaps,
// and keeps the result as an ordinary polygon under those lines.
import { characterSlotAt, drawingColorAt } from "./art";
import { isNone } from "./colors";
import { byIndex, change, create, keysAt, panelsOf, toLocal } from "./elements";
import { FIGURE_COLORS, figureSlots, paintFigure } from "./figure";
import { boundsOf, clamp, pointInPolygon, signedArea, simplify } from "./geometry";
import { hitsAt } from "./hit";
import { panelAt, panelPolygon } from "./panels";
import { inkPath, paintElement } from "./render";
import { linearPath, shapePath, toPath } from "./shapes";
import type { ComicElement, FigureElement, Page, PanelElement, Point } from "./types";

export type FillResult = { elements: ComicElement[]; changed: string } | { reason: string };

/** Which colour slot of a posed figure is at a point: paint each slot in its own colour and look. */
function figureSlotAt(el: FigureElement, p: Point): string | null {
  const slots = figureSlots(el);
  const colors: Record<string, string> = {};
  slots.forEach((s, i) => (colors[s] = `#${((i + 1) * 24).toString(16).padStart(2, "0")}00ff`));
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 5;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.translate(2.5 - p[0], 2.5 - p[1]);
  paintFigure(ctx, { ...el, colors });
  const [r, g, b, a] = ctx.getImageData(2, 2, 1, 1).data;
  if (a < 128) return null;
  const at = Math.round(r / 24) - 1;
  return b > 200 && g < 60 && slots[at] ? slots[at] : null;
}

/** A line someone drew, as opposed to colour laid under it. */
const isDrawnLine = (e: ComicElement) =>
  !e.guide &&
  ((e.type === "freedraw" && e.brush !== "shade") ||
    ((e.type === "line" || e.type === "arrow" || e.type === "rectangle" || e.type === "ellipse" || e.type === "diamond") && !isNone(e.strokeColor)));

const isPaint = (e: ComicElement) => e.type === "line" && e.polygon && isNone(e.strokeColor);

// ---------------------------------------------------------------------------
// Flood fill
// ---------------------------------------------------------------------------

/** Trace the edges of a filled mask as closed rings: outer edges one way round, holes the other. */
function trace(mask: Uint8Array, w: number, h: number): Point[][] {
  const at = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x] === 1;
  // Every border between filled and empty becomes a directed edge with the fill on its right.
  const next = new Map<number, number[]>();
  const id = (x: number, y: number) => y * (w + 1) + x;
  const link = (a: number, b: number) => {
    const list = next.get(a);
    if (list) list.push(b);
    else next.set(a, [b]);
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      if (!at(x, y - 1)) link(id(x, y), id(x + 1, y));
      if (!at(x + 1, y)) link(id(x + 1, y), id(x + 1, y + 1));
      if (!at(x, y + 1)) link(id(x + 1, y + 1), id(x, y + 1));
      if (!at(x - 1, y)) link(id(x, y + 1), id(x, y));
    }
  const rings: Point[][] = [];
  for (const start of next.keys()) {
    while (next.get(start)?.length) {
      const ring: Point[] = [];
      let v = start;
      do {
        ring.push([v % (w + 1), Math.floor(v / (w + 1))]);
        const options = next.get(v)!;
        v = options.pop()!;
      } while (v !== start && next.get(v)?.length);
      if (ring.length > 3) rings.push(ring);
    }
  }
  return rings;
}

/** Join holes to the outside with a seam of no width, so one ring describes everything. */
function stitch(rings: Point[][]): Point[] {
  const sorted = [...rings].sort((a, b) => Math.abs(signedArea(b)) - Math.abs(signedArea(a)));
  let out = sorted[0];
  for (const hole of sorted.slice(1)) {
    let best = Infinity;
    let i = 0;
    let j = 0;
    for (let a = 0; a < out.length; a++)
      for (let b = 0; b < hole.length; b++) {
        const d = (out[a][0] - hole[b][0]) ** 2 + (out[a][1] - hole[b][1]) ** 2;
        if (d < best) {
          best = d;
          i = a;
          j = b;
        }
      }
    out = [...out.slice(0, i + 1), ...hole.slice(j), ...hole.slice(0, j + 1), ...out.slice(i)];
  }
  return out;
}

/**
 * Area enclosed by the drawn lines around `p`. `share` is how much of the panel it
 * covers. `forgive` is the widest hole in the lines, in page units, paint may still
 * be held back by.
 */
function flood(lines: ComicElement[], area: Point[], p: Point, forgive: number): { polygon: Point[]; share: number } | null {
  const box = boundsOf(area);
  const k = Math.min(1100 / Math.max(box.width, box.height), 2);
  const w = Math.ceil(box.width * k) + 2;
  const h = Math.ceil(box.height * k) + 2;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.scale(k, k);
  ctx.translate(-box.x + 1 / k, -box.y + 1 / k);
  // Everything outside the panel is wall.
  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.rect(box.x - 9, box.y - 9, box.width + 18, box.height + 18);
  area.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill("evenodd");
  const outside = ctx.getImageData(0, 0, w, h).data;
  for (const el of lines) {
    ctx.save();
    ctx.translate(el.x + el.width / 2, el.y + el.height / 2);
    ctx.rotate(el.angle);
    ctx.translate(-el.width / 2, -el.height / 2);
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.lineWidth = Math.max(el.strokeWidth, 1.5 / k);
    if (el.type === "freedraw") {
      const path = inkPath(el);
      ctx.fill(path);
      ctx.lineWidth = 1 / k;
      ctx.stroke(path);
    } else if (el.type === "line" || el.type === "arrow") ctx.stroke(toPath(linearPath(el)));
    else if (el.type === "rectangle" || el.type === "ellipse" || el.type === "diamond") ctx.stroke(toPath(shapePath(el)));
    ctx.restore();
  }
  const px = ctx.getImageData(0, 0, w, h).data;
  const n = w * h;
  const wall = new Uint8Array(n);
  let free = 0;
  for (let i = 0; i < n; i++) {
    wall[i] = px[i * 4 + 3] > 110 ? 1 : 0;
    if (!wall[i]) free++;
  }
  /** Right beside the panel's border. */
  const atRim = (i: number) => [i - 1, i + 1, i - w, i + w].some((j) => outside[j * 4 + 3] > 110);

  /** Steps from the nearest wall, up to `reach`. */
  const spread = (seeds: Uint8Array, reach: number, stop: (i: number) => boolean) => {
    const d = new Uint8Array(n);
    let edge: number[] = [];
    for (let i = 0; i < n; i++) if (seeds[i]) edge.push(i);
    for (let step = 1; step <= reach; step++) {
      const grown: number[] = [];
      for (const i of edge) {
        const x = i % w;
        for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w])
          if (j >= 0 && j < n && !d[j] && !seeds[j] && !stop(j)) {
            d[j] = step;
            grown.push(j);
          }
      }
      edge = grown;
    }
    return d;
  };

  const sx = Math.round((p[0] - box.x) * k) + 1;
  const sy = Math.round((p[1] - box.y) * k) + 1;

  /** Pour, with holes up to twice `gap` wide closed off. Null when `p` itself is in such a tight place. */
  const attempt = (gap: number): { mask: Uint8Array; rim: number } | null => {
    const near = gap ? spread(wall, gap, () => false) : new Uint8Array(n);
    const blocked = (i: number) => wall[i] === 1 || near[i] > 0;
    let start = sy * w + sx;
    if (blocked(start)) {
      // Clicked on or beside a line: use the closest open spot.
      let found = -1;
      for (let r = 1; r < 14 && found < 0; r++)
        for (let dy = -r; dy <= r && found < 0; dy++)
          for (let dx = -r; dx <= r; dx++) {
            const x = sx + dx;
            const y = sy + dy;
            if (x > 0 && y > 0 && x < w && y < h && !blocked(y * w + x)) {
              found = y * w + x;
              break;
            }
          }
      if (found < 0) return null;
      start = found;
    }
    const mask = new Uint8Array(n);
    const stack = [start];
    mask[start] = 1;
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w])
        if (j >= 0 && j < n && !mask[j] && !blocked(j)) {
          mask[j] = 1;
          stack.push(j);
        }
    }
    // Take back the strip next to the lines. In a hole, paint stops half-way to the area on the other side.
    const back = spread(mask, gap + 1, (i) => wall[i] === 1);
    const open = new Uint8Array(n);
    for (let i = 0; i < n; i++) open[i] = !mask[i] && !blocked(i) ? 1 : 0;
    const across = spread(open, gap + 1, (i) => wall[i] === 1);
    let rim = 0;
    for (let i = 0; i < n; i++) {
      if (back[i] && !(across[i] && across[i] < back[i])) mask[i] = 1;
      if (mask[i] && atRim(i)) rim++;
    }
    return { mask, rim };
  };

  const steps = (units: number) => Math.round(units * k + 2);
  // In tight corners, with less gap closing.
  let got = attempt(steps(5)) ?? attempt(2) ?? attempt(0);
  if (!got) return null;
  // Paint that runs out to the panel's border may have leaked through a hole that's a little wider.
  for (const units of [(5 + forgive / 2) / 2, forgive / 2]) {
    if (units <= 5 || got.rim < (w + h) * 0.5) break;
    const held = attempt(steps(units));
    if (held && held.rim < got.rim * 0.35) {
      got = held;
      break;
    }
  }
  const { mask } = got;
  let filled = 0;
  for (let i = 0; i < n; i++) filled += mask[i];
  // Slip a little way under the lines.
  const under = spread(mask, Math.max(2, Math.round(2.2 * k)), () => false);
  for (let i = 0; i < n; i++) if (under[i]) mask[i] = 1;
  const rings = trace(mask, w, h)
    .filter((r) => Math.abs(signedArea(r)) > 14)
    .map((r) => simplify([...r, r[0]], 0.9).slice(0, -1))
    .filter((r) => r.length > 2);
  if (!rings.length) return null;
  const polygon = stitch(rings).map(([x, y]): Point => [box.x + (x - 1) / k, box.y + (y - 1) / k]);
  return { polygon, share: filled / Math.max(1, free) };
}

/** Pour colour at a point on the page. */
export function pour(page: Page, p: Point, color: string, slack: number): FillResult {
  const replace = (el: ComicElement, next: ComicElement): FillResult => ({ elements: page.elements.map((e) => (e.id === el.id ? next : e)), changed: el.id });
  const hits = hitsAt(page, p, 0).filter((e) => !e.locked && !e.guide);
  const panels = panelsOf(page);
  const panel: PanelElement | null = panelAt(panels, p);
  const lines = page.elements.filter((e) => isDrawnLine(e) && (panel ? e.frameId === panel.id : !e.frameId)).sort(byIndex);

  for (const el of hits) {
    const q = toLocal(el, p);
    if (el.type === "character") {
      const slot = characterSlotAt(el, q) ?? null;
      if (slot === "ink" || slot === "white" || slot === "accent" || !slot) continue;
      return replace(el, change(el, { colors: { ...el.colors, [slot]: color } }));
    }
    if (el.type === "drawing") {
      const part = drawingColorAt(el, q);
      if (!part) continue;
      return replace(el, part === "ink" ? change(el, { strokeColor: color }) : change(el, { colors: { ...el.colors, [part]: color } }));
    }
    if (el.type === "figure") {
      const slot = figureSlotAt(el, q);
      if (!slot || !(slot in FIGURE_COLORS)) continue;
      return replace(el, change(el, { colors: { ...el.colors, [slot]: color } }));
    }
    if (el.type === "balloon" || el.type === "mock") return replace(el, change(el, { backgroundColor: color }));
    if (el.type === "text") return replace(el, change(el, { strokeColor: color }));
    if (el.type === "effect" && !el.cover) return replace(el, change(el, el.backgroundColor === "transparent" ? { strokeColor: color } : { backgroundColor: color }));
    if (el.type === "freedraw" || ((el.type === "line" || el.type === "arrow") && !el.polygon)) return replace(el, change(el, { strokeColor: color }));
    if (isPaint(el)) return replace(el, change(el, { backgroundColor: color }));
    if (el.type === "image") return { reason: "The bucket can't recolour photos. Try another photo style instead." };
    if (el.type !== "panel" && el.type !== "scene" && el.type !== "effect") break;
  }

  // A closed shape with nothing drawn across it simply gets a fill.
  const shape = [...page.elements]
    .sort(byIndex)
    .reverse()
    .find((e) => (e.type === "rectangle" || e.type === "ellipse" || e.type === "diamond" || (e.type === "line" && e.polygon && !isPaint(e))) && !e.locked && !e.guide && (!panel || e.frameId === panel.id) && shapeHas(e, p));
  if (shape) {
    const b = { x: shape.x, y: shape.y, width: shape.width, height: shape.height };
    const crossed = lines.some((l) => l.id !== shape.id && l.x < b.x + b.width && l.x + l.width > b.x && l.y < b.y + b.height && l.y + l.height > b.y);
    if (!crossed) return replace(shape, change(shape, { backgroundColor: color }));
  }

  const area: Point[] = panel ? panelPolygon(panel) : [[0, 0], [page.width, 0], [page.width, page.height], [0, page.height]];
  const nearLine = lines.length > 0;
  if (nearLine) {
    const region = flood(lines, area, p, clamp(slack * 1.8, 10, 34));
    // Covers nearly everything: they meant the background.
    if (region && region.share < 0.93) {
      const b = boundsOf(region.polygon);
      const r = (n: number) => Math.round(n * 10) / 10;
      const fresh = create({
        type: "line",
        x: r(b.x),
        y: r(b.y),
        width: r(b.width),
        height: r(b.height),
        points: region.polygon.map(([x, y]): Point => [r(x - b.x), r(y - b.y)]),
        polygon: true,
        startArrowhead: null,
        endArrowhead: null,
        strokeColor: "transparent",
        backgroundColor: color,
        frameId: panel?.id ?? null,
      });
      // Under the lines it was poured between, over any backdrop.
      return { elements: [...page.elements, { ...fresh, index: keysAt(page.elements, null, lines[0]?.index ?? null)[0] }], changed: fresh.id };
    }
  }
  if (panel) {
    if (hits.some((e) => e.type === "scene" && e.cover)) return { reason: "This panel has a background scene. Remove it to paint the panel one colour." };
    return replace(panel, change(panel, { backgroundColor: color }));
  }
  return { reason: "" };
}

function shapeHas(el: ComicElement, p: Point): boolean {
  const [x, y] = toLocal(el, p);
  if (el.type === "line") return pointInPolygon([x, y], el.points);
  const rx = x / el.width - 0.5;
  const ry = y / el.height - 0.5;
  if (el.type === "ellipse") return rx * rx + ry * ry <= 0.25;
  if (el.type === "diamond") return Math.abs(rx) + Math.abs(ry) <= 0.5;
  return Math.abs(rx) <= 0.5 && Math.abs(ry) <= 0.5;
}

export { paintElement };
