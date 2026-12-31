// What is under the pointer.
import { characterBox, characterSlotAt, drawingColorAt, pathOf, prop, testCtx } from "./art";
import { isNone } from "./colors";
import { inBox, insideFrame, toLocal } from "./elements";
import { hitFigure } from "./figure";
import { pointInPolygon, polylineDistance, rectHas } from "./geometry";
import { brushOf } from "./ink";
import { balloonOutline, paintPlan } from "./render";
import { linearPath, shapePath } from "./shapes";
import type { ComicElement, Page, PanelElement, Point } from "./types";

const inside = (d: string, [x, y]: Point) => testCtx().isPointInPath(pathOf(d), x, y);
function onLine(d: string, [x, y]: Point, width: number) {
  const ctx = testCtx();
  ctx.lineWidth = width;
  return ctx.isPointInStroke(pathOf(d), x, y);
}

/** Try the point itself, then a ring around it: small things stay easy to tap. */
function around(p: Point, slack: number, test: (q: Point) => boolean): boolean {
  if (test(p)) return true;
  if (slack < 1.5) return false;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    if (test([p[0] + Math.cos(a) * slack, p[1] + Math.sin(a) * slack])) return true;
  }
  return false;
}

/** Is the page point on this element? `slack` is in page units. */
export function hitElement(el: ComicElement, p: Point, slack: number): boolean {
  const q = toLocal(el, p);
  switch (el.type) {
    case "panel":
      return pointInPolygon(q, el.points);
    case "rectangle":
    case "ellipse":
    case "diamond": {
      const d = shapePath(el);
      return (!isNone(el.backgroundColor) && inside(d, q)) || onLine(d, q, el.strokeWidth + slack * 2);
    }
    case "line":
    case "arrow":
      return (el.polygon && !isNone(el.backgroundColor) && inside(linearPath(el), q)) || (!isNone(el.strokeColor) && onLine(linearPath(el), q, el.strokeWidth + slack * 2));
    case "freedraw":
      return polylineDistance(q, el.points) <= (el.strokeWidth * brushOf(el.brush).size) / 2 + slack;
    case "balloon": {
      const { body, dots } = balloonOutline(el);
      return inside(body, q) || (!!dots && around(q, slack, (r) => inside(dots, r)));
    }
    case "character":
      return characterBox(el) ? around(q, slack, (r) => characterSlotAt(el, r) !== null) : inBox(el, p, slack);
    case "drawing":
      return prop(el.asset) ? around(q, slack, (r) => drawingColorAt(el, r) !== null) : inBox(el, p, slack);
    case "figure":
      return hitFigure(el, q, slack);
    case "mock":
      return ((q[0] / el.width - 0.5) / 0.52) ** 2 + ((q[1] / el.height - 0.5) / 0.52) ** 2 <= 1;
    default:
      return rectHas({ x: -slack, y: -slack, width: el.width + slack * 2, height: el.height + slack * 2 }, q);
  }
}

/** Things that fill a panel and shouldn't get in the way of clicking the panel. */
export const isBackdrop = (el: ComicElement) => (el.type === "scene" || el.type === "effect") && el.cover;

/** Everything under a point, topmost first. Backdrops and panels come last. */
export function hitsAt(page: Page, p: Point, slack: number): ComicElement[] {
  const { behind, panels, above } = paintPlan(page.elements);
  const out: ComicElement[] = [];
  const backdrops: ComicElement[] = [];
  const test = (el: ComicElement) => {
    if (!hitElement(el, p, slack) || !insideFrame(page, el, p)) return;
    (isBackdrop(el) ? backdrops : out).push(el);
  };
  [...above].reverse().forEach(test);
  let front: PanelElement | null = null;
  for (const { panel, inside: kids } of [...panels].reverse()) {
    // Only the panel on top counts where two overlap.
    if (front || !hitElement(panel, p, 0)) continue;
    front = panel;
    [...kids].reverse().forEach(test);
  }
  if (!front) [...behind].reverse().forEach(test);
  return front ? [...out, ...backdrops, front] : [...out, ...backdrops];
}

/** What a click picks: the topmost unlocked thing, or the panel behind it. */
export function pickAt(page: Page, p: Point, slack: number): ComicElement | null {
  const hits = hitsAt(page, p, slack);
  return hits.find((e) => !e.locked && !isBackdrop(e)) ?? null;
}
