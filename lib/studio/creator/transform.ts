// Moving, resizing and turning what's selected, and the handles for it.
import { narrowest } from "./balloons";
import { effectChoice } from "./effects";
import { boundsOfAll, cornersOf, moveBy, panelsOf, resizeTo, toLocal, toPage, visualBounds } from "./elements";
import { HANDLES as JOINT_HANDLES } from "./figure";
import { centerOf, clamp, dist, mid, moveEdge, rotate, type Rect } from "./geometry";
import { panelGeometry, panelPolygon } from "./panels";
import type { ComicElement, Joint, Page, PanelElement, Point } from "./types";

type BoxHandle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";

export type HandleId = BoxHandle | "rotate" | "move" | "tail" | "focus" | `point:${number}` | `edge:${number}` | `corner:${number}` | `joint:${Joint}`;

export type Handle = {
  id: HandleId;
  /** On the page. */
  at: Point;
  kind: "box" | "side" | "rotate" | "move" | "tail" | "focus" | "point" | "edge" | "joint";
  /** Direction for the cursor and for drawing side handles, in radians. */
  turn: number;
};

const CORNERS: BoxHandle[] = ["nw", "ne", "se", "sw"];
const SIDES: BoxHandle[] = ["n", "e", "s", "w"];

/** Art keeps its proportions; everything else can be stretched. */
export const keepsShape = (el: ComicElement) => ["character", "drawing", "mock", "figure", "image", "text"].includes(el.type);

/** Panels whose corners and edges can be moved one by one. */
const simplePanel = (p: PanelElement) => p.points.length <= 8;
/** Lines short enough to show a handle on every point. */
const byPoints = (el: ComicElement) => (el.type === "line" || el.type === "arrow") && el.points.length <= 14;

const atBox = (box: Rect, id: BoxHandle): Point => [
  id.includes("w") ? box.x : id.includes("e") ? box.x + box.width : box.x + box.width / 2,
  id.includes("n") ? box.y : id.includes("s") ? box.y + box.height : box.y + box.height / 2,
];

const TURN: Record<BoxHandle, number> = { n: 0, s: 0, e: Math.PI / 2, w: Math.PI / 2, nw: -Math.PI / 4, se: -Math.PI / 4, ne: Math.PI / 4, sw: Math.PI / 4 };

/** Things that have no box of their own to drag. */
export const isFixed = (el: ComicElement) => (el.type === "scene" || el.type === "effect") && el.cover;

/** Every handle for this selection. `zoom` is screen pixels per page unit; `gap` how far the turning handle sits. */
export function handlesFor(selected: ComicElement[], zoom: number): Handle[] {
  const items = selected.filter((e) => !e.locked);
  if (!items.length || items.length !== selected.length) return [];
  const out: Handle[] = [];
  const offset = 26 / zoom;

  if (items.length > 1) {
    if (items.some((e) => e.type === "panel")) return [];
    const box = boundsOfAll(items);
    for (const id of CORNERS) out.push({ id, at: atBox(box, id), kind: "box", turn: TURN[id] });
    out.push({ id: "rotate", at: [box.x + box.width / 2, box.y - offset], kind: "rotate", turn: 0 });
    return out;
  }

  const el = items[0];
  if (el.type === "panel") {
    out.push({ id: "move", at: [el.x + el.width / 2, el.y], kind: "move", turn: 0 });
    if (simplePanel(el)) {
      const poly = panelPolygon(el);
      poly.forEach((a, i) => {
        const b = poly[(i + 1) % poly.length];
        if (dist(a, b) * zoom > 34) out.push({ id: `edge:${i}`, at: i === topEdge(poly) ? [a[0] + (b[0] - a[0]) * 0.25, a[1] + (b[1] - a[1]) * 0.25] : mid(a, b), kind: "edge", turn: Math.atan2(b[1] - a[1], b[0] - a[0]) });
        out.push({ id: `corner:${i}`, at: a, kind: "box", turn: 0 });
      });
    } else for (const id of [...CORNERS, ...SIDES]) out.push({ id, at: atBox(el, id), kind: SIDES.includes(id) ? "side" : "box", turn: TURN[id] });
    return out;
  }

  if (el.type === "effect" && effectChoice(el.effect).aim) out.push({ id: "focus", at: [el.x + el.focus[0] * el.width, el.y + el.focus[1] * el.height], kind: "focus", turn: 0 });
  if (isFixed(el)) return out;

  if (byPoints(el) && (el.type === "line" || el.type === "arrow")) {
    el.points.forEach((p, i) => out.push({ id: `point:${i}`, at: toPage(el, p), kind: "point", turn: 0 }));
    return out;
  }

  const spin = (p: Point) => rotate(p, centerOf(el), el.angle);
  const sides =
    el.type === "balloon" || el.type === "freedraw" || el.type === "scene" || el.type === "effect" || el.type === "line" || el.type === "arrow" || el.type === "rectangle" || el.type === "ellipse" || el.type === "diamond"
      ? SIDES
      : el.type === "text" && !el.effect
        ? (["e", "w"] as BoxHandle[])
        : [];
  for (const id of CORNERS) out.push({ id, at: spin(atBox(el, id)), kind: "box", turn: TURN[id] + el.angle });
  for (const id of sides) if ((id === "n" || id === "s" ? el.width : el.height) * zoom > 46) out.push({ id, at: spin(atBox(el, id)), kind: "side", turn: TURN[id] + el.angle });
  out.push({ id: "rotate", at: spin([el.x + el.width / 2, el.y - offset]), kind: "rotate", turn: 0 });
  if (el.type === "balloon" && el.tail) out.push({ id: "tail", at: toPage(el, el.tail.tip), kind: "tail", turn: 0 });
  if (el.type === "figure" && el.height * zoom > 110)
    for (const j of JOINT_HANDLES) {
      const [x, y] = el.joints[j];
      out.push({ id: `joint:${j}`, at: toPage(el, [(el.scale[0] < 0 ? 1 - x : x) * el.width, y * el.height]), kind: "joint", turn: 0 });
    }
  return out;
}

const topEdge = (poly: Point[]) => {
  let best = 0;
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length];
    const c = poly[best];
    const d = poly[(best + 1) % poly.length];
    if (a[1] + b[1] < c[1] + d[1]) best = i;
  });
  return best;
};

/**
 * The handle under the pointer. Small special ones win over the box's own. In
 * the middle of something small they all give way: that's for dragging it, and
 * for a second click.
 */
export function handleAt(selected: ComicElement[], zoom: number, p: Point, reach: number): Handle | null {
  const handles = handlesFor(selected, zoom);
  if (!handles.length) return null;
  const one = selected.length === 1 ? selected[0] : null;
  const box = one ?? boundsOfAll(selected);
  const [x, y] = one ? toLocal(one, p) : [p[0] - box.x, p[1] - box.y];
  const inside = x > 0 && y > 0 && x < box.width && y < box.height;
  const within = (size: number) => Math.min(reach, Math.max(6 / zoom, size));
  const reachOf = (kind: Handle["kind"]) => {
    if (kind === "joint" || kind === "focus" || kind === "move") return reach;
    if (kind === "point") return within(Math.max(box.width, box.height) * 0.3);
    return inside ? within(Math.min(box.width, box.height) * 0.25) : reach;
  };
  let best: Handle | null = null;
  let near = Infinity;
  for (const h of handles) {
    const r = reachOf(h.kind);
    const d = dist(h.at, p) - (h.kind === "tail" || h.kind === "focus" ? r * 0.35 : 0);
    if (d <= r && d < near) {
      near = d;
      best = h;
    }
  }
  return best;
}

const CURSORS = ["ns-resize", "nesw-resize", "ew-resize", "nwse-resize"];

export function cursorFor(h: Handle): string {
  if (h.kind === "rotate" || h.kind === "tail" || h.kind === "joint" || h.kind === "point" || h.kind === "focus") return "grab";
  if (h.kind === "move") return "move";
  if (h.kind === "edge") return Math.abs(Math.sin(h.turn)) > 0.7 ? "ew-resize" : "ns-resize";
  const step = Math.round(h.turn / (Math.PI / 4));
  return CURSORS[((step % 4) + 4) % 4];
}

// ---------------------------------------------------------------------------
// Resizing
// ---------------------------------------------------------------------------

export type Keys = { shift: boolean; alt: boolean };

/** How far things may shrink in proportion: they stay at least 8 units long, with letters that can still be drawn. */
const leastScale = (items: ComicElement[]) => Math.min(1, Math.max(...items.map((el) => Math.max(8 / Math.max(el.width, el.height, 8), "fontSize" in el ? 4 / el.fontSize : 0))));

/** New box for an element whose handle is dragged to `to`. The opposite side stays put, however it's turned. `least` keeps it in proportion, down to that scale. */
function dragBox(el: Rect & { angle: number }, id: BoxHandle, to: Point, least: number | null, middle: boolean, narrow = 6): Rect {
  const c = centerOf(el);
  const p = rotate(to, c, -el.angle);
  const left = id.includes("w");
  const right = id.includes("e");
  const top = id.includes("n");
  const bottom = id.includes("s");
  const fx = left ? el.x + el.width : right ? el.x : c[0];
  const fy = top ? el.y + el.height : bottom ? el.y : c[1];
  const ax = middle ? c[0] : fx;
  const ay = middle ? c[1] : fy;
  const min = 6;
  let w = left || right ? Math.max(narrow, (left ? ax - p[0] : p[0] - ax) * (middle ? 2 : 1)) : el.width;
  let h = top || bottom ? Math.max(min, (top ? ay - p[1] : p[1] - ay) * (middle ? 2 : 1)) : el.height;
  if (least !== null) {
    // Nor do they grow past what a page could ever hold.
    const most = Math.max(1, 20000 / Math.max(el.width, el.height));
    const k = clamp(left || right ? (top || bottom ? Math.max(w / el.width, h / el.height) : w / el.width) : h / el.height, least, most);
    w = el.width * k;
    h = el.height * k;
  }
  // Middle of the new box, still unturned, then turned around the old middle.
  const mx = middle || (!left && !right) ? c[0] : left ? fx - w / 2 : fx + w / 2;
  const my = middle || (!top && !bottom) ? c[1] : top ? fy - h / 2 : fy + h / 2;
  const [cx, cy] = rotate([mx, my], c, el.angle);
  return { x: cx - w / 2, y: cy - h / 2, width: w, height: h };
}

/** One element with a corner or side dragged to a point on the page. */
export function resizeOne(el: ComicElement, id: BoxHandle, to: Point, keys: Keys): ComicElement {
  const corner = CORNERS.includes(id);
  const uniform = keepsShape(el) && corner ? true : corner && keys.shift;
  return resizeTo(el, dragBox(el, id, to, uniform ? leastScale([el]) : null, keys.alt, el.type === "balloon" ? narrowest(el) : el.type === "text" ? el.fontSize * 1.2 : 6), keepsShape(el) && corner);
}

/** Several elements at once: always in proportion. */
export function resizeMany(items: ComicElement[], id: BoxHandle, to: Point, keys: Keys): ComicElement[] {
  const box = boundsOfAll(items);
  const next = dragBox({ ...box, angle: 0 }, id, to, leastScale(items), keys.alt);
  const k = next.width / box.width;
  return items.map((el) => {
    const [cx, cy] = centerOf(el);
    const width = el.width * k;
    const height = el.height * k;
    return resizeTo(el, { x: next.x + (cx - box.x) * k - width / 2, y: next.y + (cy - box.y) * k - height / 2, width, height }, true);
  });
}

/** Turn towards the pointer. Sticks to upright, and to steps of 15° with Shift. */
export function turnTo(items: ComicElement[], from: Point, to: Point, keys: Keys): ComicElement[] {
  const box = items.length === 1 ? items[0] : boundsOfAll(items);
  const c = centerOf(box);
  let by = Math.atan2(to[1] - c[1], to[0] - c[0]) - Math.atan2(from[1] - c[1], from[0] - c[0]);
  if (items.length === 1) {
    let angle = items[0].angle + by;
    angle = Math.atan2(Math.sin(angle), Math.cos(angle));
    const step = keys.shift ? Math.PI / 12 : Math.PI / 2;
    const near = Math.round(angle / step) * step;
    if (keys.shift || Math.abs(angle - near) < 0.06) angle = near;
    by = angle - items[0].angle;
  } else if (keys.shift) by = Math.round(by / (Math.PI / 12)) * (Math.PI / 12);
  return items.map((el) => {
    const [x, y] = rotate(centerOf(el), c, by);
    return { ...moveBy(el, x - centerOf(el)[0], y - centerOf(el)[1]), angle: el.angle + by } as ComicElement;
  });
}

// ---------------------------------------------------------------------------
// Panels
// ---------------------------------------------------------------------------

/** Drag one edge or corner of a panel. A corner takes its two edges along, or slants them with Alt or `free`. */
export function reshapePanel(panel: PanelElement, id: HandleId, to: Point, free: boolean): Point[] | null {
  const poly = panelPolygon(panel);
  const [kind, n] = id.split(":");
  const i = Number(n);
  const count = poly.length;
  let next: Point[];
  if (kind === "edge") {
    const a = poly[i];
    const b = poly[(i + 1) % count];
    const len = dist(a, b) || 1;
    const normal: Point = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
    const by = (to[0] - a[0]) * normal[0] + (to[1] - a[1]) * normal[1];
    next = moveEdge(poly, i, [normal[0] * by, normal[1] * by]);
  } else if (free || count !== 4) next = poly.map((p, j) => (j === i ? to : p));
  else {
    // Both edges that meet here slide until the corner reaches the pointer.
    const by: Point = [to[0] - poly[i][0], to[1] - poly[i][1]];
    const before = (i + count - 1) % count;
    next = moveEdge(poly, i, across(poly[i], poly[(i + 1) % count], by));
    next = moveEdge(next, before, across(poly[before], poly[i], by));
  }
  const g = panelGeometry(next);
  return g.width < 30 || g.height < 30 ? null : next;
}

/** The part of a move that goes across an edge. */
function across(a: Point, b: Point, by: Point): Point {
  const len = dist(a, b) || 1;
  const n: Point = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
  const d = by[0] * n[0] + by[1] * n[1];
  return [n[0] * d, n[1] * d];
}

// ---------------------------------------------------------------------------
// Snapping
// ---------------------------------------------------------------------------

export type Guide = { axis: "x" | "y"; at: number; from: number; to: number };
export type SnapLines = { x: { at: number; box: Rect }[]; y: { at: number; box: Rect }[] };

/** Lines worth snapping to: the panel, the page, and the things nearby. */
export function snapLines(page: Page, moving: ReadonlySet<string>, frameId: string | null): SnapLines {
  const panel = panelsOf(page).find((p) => p.id === frameId);
  const boxes: Rect[] = [];
  if (panel && !moving.has(panel.id)) boxes.push(panel);
  else boxes.push({ x: 0, y: 0, width: page.width, height: page.height });
  const movingPanels = page.elements.some((e) => moving.has(e.id) && e.type === "panel");
  for (const e of page.elements) {
    if (moving.has(e.id) || isFixed(e) || e.guide) continue;
    if (movingPanels ? e.type === "panel" : e.type !== "panel" && e.frameId === frameId && e.type !== "freedraw") boxes.push(visualBounds(e));
  }
  const out: SnapLines = { x: [], y: [] };
  for (const box of boxes) {
    for (const at of [box.x, box.x + box.width / 2, box.x + box.width]) out.x.push({ at, box });
    for (const at of [box.y, box.y + box.height / 2, box.y + box.height]) out.y.push({ at, box });
  }
  return out;
}

/** Nudge a box onto the nearest lines. Returns how far, and the lines to show. */
export function snapBox(box: Rect, lines: SnapLines, reach: number): { dx: number; dy: number; guides: Guide[] } {
  const guides: Guide[] = [];
  const along = (axis: "x" | "y") => {
    const start = box[axis];
    const size = axis === "x" ? box.width : box.height;
    let best = reach;
    let by = 0;
    let hit: { at: number; box: Rect } | null = null;
    for (const line of lines[axis])
      for (const edge of [start, start + size / 2, start + size]) {
        const d = line.at - edge;
        if (Math.abs(d) < best) {
          best = Math.abs(d);
          by = d;
          hit = line;
        }
      }
    return { by, hit };
  };
  const x = along("x");
  const y = along("y");
  const moved = { ...box, x: box.x + x.by, y: box.y + y.by };
  if (x.hit) guides.push({ axis: "x", at: x.hit.at, from: Math.min(moved.y, x.hit.box.y), to: Math.max(moved.y + moved.height, x.hit.box.y + x.hit.box.height) });
  if (y.hit) guides.push({ axis: "y", at: y.hit.at, from: Math.min(moved.x, y.hit.box.x), to: Math.max(moved.x + moved.width, y.hit.box.x + y.hit.box.width) });
  return { dx: x.by, dy: y.by, guides };
}

/** The outline drawn around something that's selected or under the pointer. */
export const outlineOf = (el: ComicElement): Point[] => (el.type === "panel" ? panelPolygon(el) : cornersOf(el));
