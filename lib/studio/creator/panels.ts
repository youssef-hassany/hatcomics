// Panels: ready-made page layouts, cutting a panel in two, and moving gutters.
import {
  add,
  boundsOf,
  cutPolygon,
  dist,
  mid,
  moveEdge,
  nearestOnSegment,
  pointInPolygon,
  polygonArea,
  type Rect,
} from "./geometry";
import type { PanelElement, Point } from "./types";

/** Space between panels and around the page, as a share of the page's width. */
export const GUTTER = 0.02;
export const MARGIN = 0.045;

/**
 * One cut. "h" is a level cut at height `at` (0–1), "v" an upright one. `to`
 * tilts it: the height (or position) at the far end. `a` is what happens to
 * the top or left piece, `b` to the other.
 */
type Cut = { dir: "h" | "v"; at: number; to?: number; a?: Cut; b?: Cut };

export type Layout = { id: string; label: string; cut: Cut | null };

const h = (at: number, a?: Cut, b?: Cut, to?: number): Cut => ({ dir: "h", at, to, a, b });
const v = (at: number, a?: Cut, b?: Cut, to?: number): Cut => ({ dir: "v", at, to, a, b });
/** Even rows or columns. */
const rows = (n: number, each?: Cut): Cut | undefined => (n < 2 ? each : h(1 / n, each, rows(n - 1, each)));
const cols = (n: number): Cut | undefined => (n < 2 ? undefined : v(1 / n, undefined, cols(n - 1)));

export const LAYOUTS: Layout[] = [
  { id: "splash", label: "One big panel", cut: null },
  { id: "rows-2", label: "Two rows", cut: rows(2)! },
  { id: "rows-3", label: "Three rows", cut: rows(3)! },
  { id: "wide-top", label: "Wide shot, then four", cut: h(0.36, undefined, h(0.5, v(0.5), v(0.5))) },
  { id: "grid-4", label: "Four panels", cut: rows(2, cols(2))! },
  { id: "grid-6", label: "Six panels", cut: rows(3, cols(2))! },
  { id: "talk", label: "Dialogue", cut: h(0.34, v(0.5), h(0.5, v(0.36), v(0.64))) },
  { id: "story", label: "Story page", cut: h(0.3, v(0.62), h(0.52, undefined, v(0.4))) },
  { id: "grid-9", label: "Nine panels", cut: rows(3, cols(3))! },
  { id: "hero", label: "Tall hero", cut: v(0.55, undefined, rows(3)) },
  { id: "action", label: "Action", cut: h(0.36, v(0.56, undefined, undefined, 0.44), h(0.5, undefined, v(0.42, undefined, undefined, 0.58), 0.62), 0.28) },
  { id: "shatter", label: "Slanted rows", cut: h(0.38, undefined, h(0.42, undefined, undefined, 0.56), 0.28) },
  { id: "clash", label: "Clash", cut: h(0.3, undefined, h(0.62, v(0.62, undefined, undefined, 0.38), v(0.5))) },
  { id: "ending", label: "Big finish", cut: h(0.26, cols(3), h(0.3, v(0.5))) },
];

/** Layouts for a one-row strip. */
export const STRIP_LAYOUTS: Layout[] = [
  { id: "strip-3", label: "Three in a row", cut: cols(3)! },
  { id: "strip-4", label: "Four in a row", cut: cols(4)! },
  { id: "strip-2", label: "Two in a row", cut: cols(2)! },
  { id: "strip-end", label: "Two and a wide ending", cut: v(0.27, undefined, v(0.36)) },
  { id: "splash", label: "One big panel", cut: null },
];

/** Layouts for a long page read by scrolling. */
export const TALL_LAYOUTS: Layout[] = [
  { id: "tall-mix", label: "Big, small, big", cut: h(0.3, undefined, h(0.27, v(0.5), h(0.36))) },
  { id: "tall-4", label: "Four down", cut: rows(4)! },
  { id: "tall-6", label: "Six down", cut: rows(6)! },
  { id: "tall-slant", label: "Slanted", cut: h(0.24, undefined, h(0.34, undefined, h(0.5, undefined, undefined, 0.42), 0.27), 0.2) },
  { id: "tall-talk", label: "Dialogue", cut: h(0.28, undefined, h(0.34, v(0.42), h(0.5, v(0.58)))) },
  { id: "splash", label: "One big panel", cut: null },
];

export const layoutsFor = (width: number, height: number) => (width > height * 1.8 ? STRIP_LAYOUTS : height > width * 2.2 ? TALL_LAYOUTS : LAYOUTS);

export type PageSize = { id: string; label: string; hint: string; width: number; height: number };

export const PAGE_SIZES: PageSize[] = [
  { id: "comic", label: "Comic page", hint: "The usual comic book", width: 1200, height: 1840 },
  { id: "manga", label: "Manga page", hint: "A little shorter", width: 1200, height: 1700 },
  { id: "square", label: "Square", hint: "For posts", width: 1200, height: 1200 },
  { id: "strip", label: "Strip", hint: "One row of panels", width: 1800, height: 600 },
  { id: "scroll", label: "Long scroll", hint: "Read by scrolling on a phone", width: 1000, height: 3000 },
];

const FIRST: Record<string, string> = { comic: "story", manga: "talk", square: "grid-4", strip: "strip-3", scroll: "tall-mix" };

export const firstLayout = (size: PageSize): Layout => {
  const list = layoutsFor(size.width, size.height);
  return list.find((l) => l.id === FIRST[size.id]) ?? list[0];
};

/** Work out the panels of a layout inside `area`. */
export function layoutPolygons(layout: Layout, area: Rect, gutter: number, rtl = false): Point[][] {
  const out: Point[][] = [];
  const split = (poly: Point[], box: Rect, cut: Cut | null | undefined) => {
    if (!cut) {
      out.push(poly);
      return;
    }
    const end = cut.to ?? cut.at;
    const far = 4000;
    // The cut runs past the box on both ends, keeping its slope.
    let p: Point;
    let q: Point;
    if (cut.dir === "h") {
      p = [box.x, box.y + box.height * cut.at];
      q = [box.x + box.width, box.y + box.height * end];
    } else {
      p = [box.x + box.width * cut.at, box.y];
      q = [box.x + box.width * end, box.y + box.height];
    }
    const len = dist(p, q) || 1;
    const u: Point = [((q[0] - p[0]) / len) * far, ((q[1] - p[1]) / len) * far];
    const from: Point = [p[0] - u[0], p[1] - u[1]];
    const to: Point = add(q, u);
    // cutPolygon gives the left and right of travel: below is right of "h".
    const [left, right] = cutPolygon(poly, from, to, gutter);
    const [first, second] = cut.dir === "h" ? [left, right] : [right, left];
    const { x, y, width, height } = box;
    if (cut.dir === "h") {
      const m = (cut.at + end) / 2;
      split(first, { x, y, width, height: height * m }, cut.a);
      split(second, { x, y: y + height * m, width, height: height * (1 - m) }, cut.b);
    } else {
      const m = (cut.at + end) / 2;
      split(first, { x, y, width: width * m, height }, cut.a);
      split(second, { x: x + width * m, y, width: width * (1 - m), height }, cut.b);
    }
  };
  split(
    [
      [area.x, area.y],
      [area.x + area.width, area.y],
      [area.x + area.width, area.y + area.height],
      [area.x, area.y + area.height],
    ],
    area,
    layout.cut
  );
  const polys = out.filter((p) => p.length > 2);
  if (!rtl) return polys;
  // Mirrored for pages read right to left.
  const cx = area.x * 2 + area.width;
  return polys.map((poly) => poly.map(([x, y]): Point => [cx - x, y]).reverse());
}

/** The part of the page panels go in. */
export function panelArea(width: number, height: number): Rect {
  const m = Math.round(Math.min(width, height) * MARGIN);
  return { x: m, y: m, width: width - m * 2, height: height - m * 2 };
}

export const gutterFor = (width: number, height: number) => Math.round(Math.min(width, height) * GUTTER);

// ---------------------------------------------------------------------------
// Panels as polygons on the page
// ---------------------------------------------------------------------------

export const panelPolygon = (p: Pick<PanelElement, "x" | "y" | "points">): Point[] => p.points.map(([x, y]): Point => [p.x + x, p.y + y]);

/** x, y, size and points for a panel with these corners. */
export function panelGeometry(poly: readonly Point[]) {
  const b = boundsOf(poly);
  const r = (n: number) => Math.round(n * 100) / 100;
  return {
    x: r(b.x),
    y: r(b.y),
    width: r(b.width),
    height: r(b.height),
    points: poly.map(([x, y]): Point => [r(x - b.x), r(y - b.y)]),
  };
}

/** Topmost panel at a point. */
export function panelAt(panels: readonly PanelElement[], p: Point): PanelElement | null {
  for (let i = panels.length - 1; i >= 0; i--) if (pointInPolygon(p, panelPolygon(panels[i]))) return panels[i];
  return null;
}

/**
 * Cut a panel along the line someone drew across it. Nearly level and upright
 * lines are straightened. `null` if the line misses, or leaves a sliver.
 */
export function cutPanel(poly: Point[], from: Point, to: Point, gutter: number, straighten: boolean): [Point[], Point[]] | null {
  let a = from;
  let b = to;
  if (dist(a, b) < 8) return null;
  if (straighten) {
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const quarter = Math.round(angle / (Math.PI / 2)) * (Math.PI / 2);
    if (Math.abs(angle - quarter) < 0.12) {
      const m = mid(a, b);
      const k = 10;
      a = [m[0] - Math.cos(quarter) * k, m[1] - Math.sin(quarter) * k];
      b = [m[0] + Math.cos(quarter) * k, m[1] + Math.sin(quarter) * k];
    }
  }
  const pieces = cutPolygon(poly, a, b, gutter);
  const area = polygonArea(poly);
  if (pieces.some((p) => p.length < 3 || polygonArea(p) < area * 0.04)) return null;
  return pieces;
}

// ---------------------------------------------------------------------------
// Gutters
// ---------------------------------------------------------------------------

type Edge = { panel: string; edge: number; a: Point; b: Point };

const edgesOf = (panels: readonly PanelElement[]): Edge[] =>
  panels.flatMap((p) => {
    const poly = panelPolygon(p);
    return poly.map((a, edge) => ({ panel: p.id, edge, a, b: poly[(edge + 1) % poly.length] }));
  });

export type GutterGrip = {
  /** Edges that move together. */
  edges: { panel: string; edge: number }[];
  /** Direction the gutter can move in. */
  normal: Point;
  /** The gutter itself, for drawing the handle. */
  from: Point;
  to: Point;
};

/** The gutter under the pointer: two panel edges facing each other, and any others in line with them. */
export function gutterAt(panels: readonly PanelElement[], p: Point, reach: number): GutterGrip | null {
  if (panelAt(panels, p)) return null;
  const edges = edgesOf(panels);
  const near = edges
    .map((e) => ({ e, hit: nearestOnSegment(p, e.a, e.b) }))
    .map((x) => ({ ...x, d: dist(p, x.hit.point) }))
    .filter((x) => x.d <= reach && x.hit.t > 0.001 && x.hit.t < 0.999)
    .sort((x, y) => x.d - y.d);
  const first = near[0];
  if (!first) return null;
  const len = dist(first.e.a, first.e.b);
  const u: Point = [(first.e.b[0] - first.e.a[0]) / len, (first.e.b[1] - first.e.a[1]) / len];
  const normal: Point = [-u[1], u[0]];
  const along = (q: Point) => q[0] * u[0] + q[1] * u[1];
  const across = (q: Point) => q[0] * normal[0] + q[1] * normal[1];
  const facing = near.find((x) => {
    if (x.e.panel === first.e.panel) return false;
    const l = dist(x.e.a, x.e.b) || 1;
    const turn = Math.abs(((x.e.b[0] - x.e.a[0]) / l) * u[1] - ((x.e.b[1] - x.e.a[1]) / l) * u[0]);
    return turn < 0.05 && (across(x.hit.point) - across(p)) * (across(first.hit.point) - across(p)) <= 0;
  });
  if (!facing) return null;

  // Everything on the same two lines that touches the run moves as one, so a
  // gutter stays straight across a row of panels.
  const lines = [across(first.e.a), across(facing.e.a)];
  const inLine = edges.filter((e) => {
    const l = dist(e.a, e.b);
    if (l < 1) return false;
    const turn = Math.abs(((e.b[0] - e.a[0]) / l) * u[1] - ((e.b[1] - e.a[1]) / l) * u[0]);
    return turn < 0.02 && lines.some((at) => Math.abs(across(mid(e.a, e.b)) - at) < 1.5);
  });
  const span = (e: Edge): [number, number] => {
    const s = along(e.a);
    const t = along(e.b);
    return s < t ? [s, t] : [t, s];
  };
  const gap = Math.abs(lines[0] - lines[1]);
  const taken = new Set([first.e, facing.e]);
  let [lo, hi] = span(first.e);
  const grow = (e: Edge) => {
    const [s, t] = span(e);
    lo = Math.min(lo, s);
    hi = Math.max(hi, t);
    taken.add(e);
  };
  grow(facing.e);
  // An edge that overlaps the run on the other side ties its neighbours in.
  for (let changed = true; changed; ) {
    changed = false;
    for (const e of inLine) {
      if (taken.has(e)) continue;
      const [s, t] = span(e);
      const side = lines.findIndex((at) => Math.abs(across(mid(e.a, e.b)) - at) < 1.5);
      const ties = [...taken].some((o) => {
        const other = lines.findIndex((at) => Math.abs(across(mid(o.a, o.b)) - at) < 1.5);
        const [os, ot] = span(o);
        return other !== side && Math.min(t, ot) - Math.max(s, os) > gap * 0.5;
      });
      if (ties) {
        grow(e);
        changed = true;
      }
    }
  }
  const centre = (lines[0] + lines[1]) / 2;
  const at = (s: number): Point => [u[0] * s + normal[0] * centre, u[1] * s + normal[1] * centre];
  return {
    edges: [...taken].map(({ panel, edge }) => ({ panel, edge })),
    normal,
    from: at(lo),
    to: at(hi),
  };
}

/** Move a gutter. Returns new corners for each panel it touches, or `null` if one would vanish. */
export function moveGutter(panels: readonly PanelElement[], grip: GutterGrip, by: number): Map<string, Point[]> | null {
  const out = new Map<string, Point[]>();
  for (const { panel, edge } of grip.edges) {
    const p = panels.find((x) => x.id === panel);
    if (!p) continue;
    const poly = out.get(panel) ?? panelPolygon(p);
    const next = moveEdge(poly, edge, [grip.normal[0] * by, grip.normal[1] * by]);
    const b = boundsOf(next);
    if (b.width < 24 || b.height < 24 || polygonArea(next) < 900) return null;
    out.set(panel, next);
  }
  return out;
}

/** Stretch a polygon to a new box. */
export function fitPolygon(poly: readonly Point[], from: Rect, to: Rect): Point[] {
  const kx = from.width ? to.width / from.width : 1;
  const ky = from.height ? to.height / from.height : 1;
  return poly.map(([x, y]): Point => [to.x + (x - from.x) * kx, to.y + (y - from.y) * ky]);
}

/** Corner points for "wavy" or cut corner variations, used by the shape menu. */
export function panelShape(kind: "box" | "slant" | "burst" | "round" | "cut", r: Rect): Point[] {
  const { x, y, width: w, height: hh } = r;
  switch (kind) {
    case "slant":
      return [[x + w * 0.12, y], [x + w, y], [x + w * 0.88, y + hh], [x, y + hh]];
    case "cut": {
      const c = Math.min(w, hh) * 0.16;
      return [[x + c, y], [x + w - c, y], [x + w, y + c], [x + w, y + hh - c], [x + w - c, y + hh], [x + c, y + hh], [x, y + hh - c], [x, y + c]];
    }
    case "round":
      return Array.from({ length: 40 }, (_, i): Point => {
        const a = (i / 40) * Math.PI * 2;
        return [x + w / 2 + (Math.cos(a) * w) / 2, y + hh / 2 + (Math.sin(a) * hh) / 2];
      });
    case "burst":
      return Array.from({ length: 28 }, (_, i): Point => {
        const a = (i / 28) * Math.PI * 2 - Math.PI / 2;
        const k = i % 2 ? 0.8 : 1;
        return [x + w / 2 + (Math.cos(a) * w * k) / 2, y + hh / 2 + (Math.sin(a) * hh * k) / 2];
      });
    default:
      return [[x, y], [x + w, y], [x + w, y + hh], [x, y + hh]];
  }
}
