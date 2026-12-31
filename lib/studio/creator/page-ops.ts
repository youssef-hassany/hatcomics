// Bigger changes to a page: new layouts, cutting and joining panels.
import { characterBox, people } from "./art";
import {
  assignFrames,
  byIndex,
  change,
  childrenOf,
  keysAt,
  moveBy,
  newId,
  onTop,
  panelsOf,
  refitCovers,
  resizeTo,
  syncTails,
  visualBounds,
} from "./elements";
import { clamp, convexHull, polygonArea, shareInside, simplify, type Rect } from "./geometry";
import { inTheWay, makePanel, replaceBalloon } from "./make";
import { cutPanel, gutterFor, layoutPolygons, panelArea, panelGeometry, panelPolygon, type Layout } from "./panels";
import type { BalloonElement, ComicElement, Page, PanelElement, Point } from "./types";

/** Panels, or the bubbles in one, in the order they're read: row by row. */
export function readingOrder<T extends Rect>(things: readonly T[], rtl: boolean): T[] {
  const left = [...things];
  const out: T[] = [];
  while (left.length) {
    // A row is everything that overlaps the topmost one by at least half of the shorter one.
    const top = left.reduce((a, b) => (b.y < a.y ? b : a));
    const row = left.filter((p) => {
      const shared = Math.min(p.y + p.height, top.y + top.height) - Math.max(p.y, top.y);
      return shared > Math.min(p.height, top.height) * 0.5;
    });
    row.sort((a, b) => (rtl ? b.x + b.width / 2 - (a.x + a.width / 2) : a.x + a.width / 2 - (b.x + b.width / 2)) || a.y - b.y);
    // In a row with a tall panel beside a stack, the stack is read top to bottom.
    const first = row[0];
    out.push(first);
    left.splice(left.indexOf(first), 1);
  }
  return out;
}

/** Busts and portraits are cut off at the bottom and must stay on the panel's edge. */
function sitsOnEdge(el: ComicElement, panel: Rect): boolean {
  if (el.type !== "character") return false;
  const cut = el.kit === "head" ? !!el.parts.top : people()?.bodies[el.parts.body ?? ""]?.group === "bust";
  return cut && characterBox(el) !== null && el.y + el.height > panel.y + panel.height * 0.96;
}

/** Move and scale what's in a panel to its new shape. Lettering keeps its size. */
export function reframe(children: ComicElement[], from: Rect, to: Rect): ComicElement[] {
  const kx = to.width / from.width;
  const ky = to.height / from.height;
  const k = Math.min(kx, ky);
  return children.map((el) => {
    if ((el.type === "scene" || el.type === "effect") && el.cover) return el;
    const words = el.type === "balloon" || el.type === "text";
    const s = words ? 1 : k;
    const width = el.width * s;
    const height = el.height * s;
    let cx = to.x + (el.x + el.width / 2 - from.x) * kx;
    let cy = to.y + (el.y + el.height / 2 - from.y) * ky;
    if (sitsOnEdge(el, from)) cy = to.y + to.height - height / 2 + (el.y + el.height - from.y - from.height) * s;
    if (words) {
      const b = visualBounds(el);
      const pad = 8;
      if (b.width + pad * 2 < to.width) cx = clamp(cx, to.x + pad + b.width / 2, to.x + to.width - pad - b.width / 2);
      if (b.height + pad * 2 < to.height) cy = clamp(cy, to.y + pad + b.height / 2, to.y + to.height - pad - b.height / 2);
    }
    if (el.type === "balloon" && el.tail && !el.speaker) {
      // A tail with nobody on the other end keeps its direction.
      const moved = moveBy(el, cx - width / 2 - el.x, cy - height / 2 - el.y);
      return moved;
    }
    return resizeTo(el, { x: cx - width / 2, y: cy - height / 2, width, height }, true);
  });
}

/** Everything tied to panel shapes, brought up to date. */
export const settle = (page: Page, elements: ComicElement[], panelIds?: ReadonlySet<string>): Page => ({ ...page, elements: syncTails(refitCovers(elements, panelIds)) });

/** Bubbles keep their size when a panel shrinks, so some end up on faces or on each other. Those find a new place, in the order they're read. */
function untangle(before: Page, after: Page, rtl: boolean): Page {
  let page = after;
  const spot = (p: Page, panelId: string) => ({ page: p, panel: panelsOf(p).find((e) => e.id === panelId) ?? null, at: [0, 0] as Point, rtl });
  const now = (id: string) => page.elements.find((e): e is BalloonElement => e.id === id && e.type === "balloon");
  for (const { id } of panelsOf(after)) {
    const order = readingOrder(childrenOf(before, id).filter((e) => e.type === "balloon"), rtl);
    const stuck = order.filter((was) => {
      const el = now(was.id);
      // Those that overlapped already did so on purpose, like two bubbles run together.
      return el && !el.locked && inTheWay(spot(after, id), el) && !inTheWay(spot(before, id), was);
    });
    stuck.forEach((was, i) => {
      // The ones still to be placed don't count yet: whoever speaks first keeps their place if they can.
      const waiting = new Set(stuck.slice(i + 1).map((e) => e.id));
      const later = new Set(order.slice(order.indexOf(was) + 1).map((e) => e.id));
      const el = now(was.id)!;
      const moved = replaceBalloon({ ...spot({ ...page, elements: page.elements.filter((e) => !waiting.has(e.id)) }, id), later }, el);
      if (moved !== el) page = { ...page, elements: page.elements.map((e) => (e.id === el.id ? change(moved, {}) : e)) };
    });
  }
  return page === after ? after : { ...page, elements: syncTails(page.elements) };
}

/** Bubbles whose speaker is on another page now keep their tail, but follow nobody. */
function forgetAbsent(page: Page): Page {
  const here = new Set(page.elements.map((e) => e.id));
  return { ...page, elements: page.elements.map((e) => (e.type === "balloon" && e.speaker && !here.has(e.speaker.elementId) ? change(e, { speaker: null }) : e)) };
}

/**
 * Divide the page again. Panels keep what's in them, in reading order. Filled
 * panels that no longer fit go to a page of their own.
 */
export function applyLayout(page: Page, layout: Layout, rtl: boolean): { page: Page; extra: Page | null; moved: number } {
  const polygons = layoutPolygons(layout, panelArea(page.width, page.height), gutterFor(page.width, page.height), rtl);
  const old = readingOrder(panelsOf(page), rtl);
  const filled = old.filter((p) => childrenOf(page, p.id).length > 0);
  // Empty panels give way when there are too few places.
  const kept = old.length <= polygons.length ? old : filled;
  const sample = old[0];
  const slots: ComicElement[] = [];
  const inside: ComicElement[] = [];
  polygons.forEach((poly, i) => {
    const was = kept[i];
    if (!was) {
      const fresh = makePanel(page, poly);
      slots.push(sample ? { ...fresh, strokeWidth: sample.strokeWidth, strokeColor: sample.strokeColor, backgroundColor: "#ffffff" } : fresh);
      return;
    }
    const next = change(was, { ...panelGeometry(poly), locked: false });
    slots.push(next);
    inside.push(...reframe(childrenOf(page, was.id), was, next));
  });
  const loose = page.elements.filter((e) => e.type !== "panel" && !e.frameId);
  const spare = kept.slice(polygons.length);
  // Panels are numbered afresh, below everything loose.
  const ordered = onTop({ ...page, elements: [] }, [...slots, ...[...inside, ...loose].sort(byIndex)]);
  const next = untangle(page, settle(page, ordered), rtl);
  if (!spare.length) return { page: next, extra: null, moved: 0 };
  const extra: Page = { ...page, id: newId(), elements: spare.flatMap((p) => [p as ComicElement, ...childrenOf(page, p.id)]) };
  return { page: forgetAbsent(next), extra: forgetAbsent(extra), moved: spare.length };
}

/** Cut a panel in two. Things go with the half they're mostly in. */
export function splitPanel(page: Page, panelId: string, from: Point, to: Point, straighten = true): { elements: ComicElement[]; panels: string[] } | null {
  const panel = panelsOf(page).find((p) => p.id === panelId);
  if (!panel) return null;
  const pieces = cutPanel(panelPolygon(panel), from, to, gutterFor(page.width, page.height), straighten);
  if (!pieces) return null;
  // The bigger half stays the same panel.
  const [big, small] = polygonArea(pieces[0]) >= polygonArea(pieces[1]) ? pieces : [pieces[1], pieces[0]];
  const kept = change(panel, panelGeometry(big));
  const [fresh] = onTop(page, [{ ...panel, ...panelGeometry(small), id: newId(), version: 1 }]);
  const covers = childrenOf(page, panelId).filter((e) => (e.type === "scene" || e.type === "effect") && e.cover);
  let elements: ComicElement[] = page.elements.map((e) => (e.id === panelId ? kept : e));
  elements.push(fresh);
  const kids = new Set(childrenOf(page, panelId).flatMap((e) => (covers.includes(e) ? [] : [e.id])));
  elements = assignFrames(elements, kids);
  // Both halves keep the backdrop.
  for (const c of covers) {
    const copy = { ...c, id: newId(), frameId: fresh.id, index: keysAt(elements, c.index, null)[0], version: 1 } as ComicElement;
    elements.push(copy);
  }
  return { elements: settle(page, elements).elements, panels: [kept.id, fresh.id] };
}

/** Cut a panel through its middle. */
export function halvePanel(page: Page, panel: PanelElement, dir: "beside" | "stacked") {
  const cx = panel.x + panel.width / 2;
  const cy = panel.y + panel.height / 2;
  const far = Math.max(panel.width, panel.height) * 2;
  return dir === "beside" ? splitPanel(page, panel.id, [cx, cy - far], [cx, cy + far]) : splitPanel(page, panel.id, [cx - far, cy], [cx + far, cy]);
}

/** Join panels into one that covers them and the gutters between. Null when it would cover another panel too. */
export function joinPanels(page: Page, ids: readonly string[], rtl: boolean): { elements: ComicElement[]; panel: string } | null {
  const picked = readingOrder(panelsOf(page).filter((p) => ids.includes(p.id)), rtl);
  if (picked.length < 2) return null;
  const hull = simplify(convexHull(picked.flatMap(panelPolygon)), 0.5);
  // A panel that already lies on one of them, like an inset, may stay there.
  const covers = (p: PanelElement) => {
    const poly = panelPolygon(p);
    return shareInside(poly, hull) - Math.max(...picked.map((q) => shareInside(poly, convexHull(panelPolygon(q))))) > 0.15;
  };
  if (panelsOf(page).some((p) => !picked.includes(p) && covers(p))) return null;
  const [first, ...rest] = picked;
  const gone = new Set(rest.map((p) => p.id));
  const merged = change(first, panelGeometry(hull));
  // One backdrop is enough: the first panel's.
  let backdrop = childrenOf(page, first.id).some((e) => e.type === "scene" && e.cover);
  const elements = page.elements.flatMap((e): ComicElement[] => {
    if (e.id === first.id) return [merged];
    if (gone.has(e.id)) return [];
    if (!e.frameId || !gone.has(e.frameId)) return [e];
    if (e.type === "scene" && e.cover) {
      if (backdrop) return [];
      backdrop = true;
    }
    return [change(e, { frameId: first.id })];
  });
  return { elements: settle(page, elements).elements, panel: first.id };
}
