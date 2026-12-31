// Making and changing elements. Every change returns a new object with a higher
// `version`, the way Excalidraw tracks them.
import { generateNKeysBetween } from "fractional-indexing";
import { characterBox, faceBounds, headBounds, mouthOf } from "./art";
import { balloonNeeds, balloonRoom, balloonTextHeight, narrowest, textRatio } from "./balloons";
import { INK, NONE } from "./colors";
import { figureMouth } from "./figure";
import { fontGeneration } from "./fonts";
import {
  boundsOf,
  centerOf,
  dist,
  inflate,
  pointInPolygon,
  rectCorners,
  rectHas,
  rotate,
  unionRects,
  type Rect,
} from "./geometry";
import { fitPolygon, panelAt, panelGeometry, panelPolygon } from "./panels";
import { balanceText, layoutInShape, layoutText, textSize, type TextBlock } from "./text";
import type { BalloonElement, Base, ComicElement, ElementOf, ElementType, Page, PanelElement, Point, TextElement } from "./types";

// ---------------------------------------------------------------------------
// Making elements
// ---------------------------------------------------------------------------

const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_-";

export function newId(length = 21): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => ALPHABET[b & 63]).join("");
}

export const randomInt = () => Math.floor(Math.random() * 2 ** 31);

export function newBase(): Omit<Base, "x" | "y" | "width" | "height"> {
  const now = Date.now();
  return {
    id: newId(),
    angle: 0,
    strokeColor: INK,
    backgroundColor: NONE,
    fillStyle: "solid",
    strokeWidth: 4,
    strokeStyle: "solid",
    roundness: null,
    roughness: 0,
    opacity: 100,
    groupIds: [],
    frameId: null,
    index: "a0",
    seed: randomInt(),
    version: 1,
    versionNonce: randomInt(),
    isDeleted: false,
    boundElements: null,
    updated: now,
    created: now,
    link: null,
    locked: false,
    clip: true,
    guide: false,
  };
}

type Fresh<T extends ElementType> = Omit<ElementOf<T>, keyof Base> & Partial<Base> & Rect & { type: T };

export const create = <T extends ElementType>(props: Fresh<T>): ElementOf<T> => ({ ...newBase(), ...props }) as unknown as ElementOf<T>;

type Patch<E extends ComicElement> = Partial<Omit<E, "id" | "type">>;

/** A changed copy. */
export function change<E extends ComicElement>(el: E, patch: Patch<E>): E {
  return { ...el, ...patch, version: el.version + 1, versionNonce: randomInt(), updated: Date.now() };
}

// ---------------------------------------------------------------------------
// Order
// ---------------------------------------------------------------------------

export const byIndex = (a: ComicElement, b: ComicElement) => (a.index < b.index ? -1 : a.index > b.index ? 1 : a.id < b.id ? -1 : 1);

export const highestIndex = (elements: readonly ComicElement[]) => elements.reduce<string | null>((top, e) => (top === null || e.index > top ? e.index : top), null);

/** Put new elements on top, in the order given. */
export function onTop<E extends ComicElement>(page: Page, fresh: E[]): E[] {
  const keys = generateNKeysBetween(highestIndex(page.elements), null, fresh.length);
  return fresh.map((e, i) => ({ ...e, index: keys[i] }));
}

/**
 * Keys nothing else on the page uses, just above `below` or, with nothing below,
 * just under `above`. Neighbours in a panel often have others' keys between them.
 */
export function keysAt(elements: readonly ComicElement[], below: string | null, above: string | null, n = 1): string[] {
  const keys = elements.map((e) => e.index).sort();
  if (below !== null) return generateNKeysBetween(below, keys.find((k) => k > below) ?? null, n);
  if (above !== null) return generateNKeysBetween(keys.findLast((k) => k < above) ?? null, above, n);
  return generateNKeysBetween(keys[keys.length - 1] ?? null, null, n);
}

export type Move = "front" | "forward" | "backward" | "back";

/** Change which elements cover which. Only things in the same panel (or on the page) trade places. */
export function reorder(elements: readonly ComicElement[], ids: ReadonlySet<string>, move: Move): ComicElement[] {
  const all = [...elements].sort(byIndex);
  const picked = all.filter((e) => ids.has(e.id));
  if (!picked.length) return [...elements];
  const peers = all.filter((e) => (e.type === "panel") === (picked[0].type === "panel") && e.frameId === picked[0].frameId);
  const rest = peers.filter((e) => !ids.has(e.id));
  let at: number;
  if (move === "front") at = rest.length;
  else if (move === "back") at = 0;
  else if (move === "forward") {
    const last = peers.lastIndexOf(picked[picked.length - 1]);
    const next = peers.slice(last + 1).find((e) => !ids.has(e.id));
    at = next ? rest.indexOf(next) + 1 : rest.length;
  } else {
    const first = peers.indexOf(picked[0]);
    const before = peers.slice(0, first).reverse().find((e) => !ids.has(e.id));
    at = before ? rest.indexOf(before) : 0;
  }
  const keys = keysAt(all.filter((e) => !picked.includes(e)), rest[at - 1]?.index ?? null, rest[at]?.index ?? null, picked.length);
  const next = new Map(picked.map((e, i) => [e.id, keys[i]]));
  return elements.map((e) => (next.has(e.id) ? change(e, { index: next.get(e.id)! }) : e));
}

// ---------------------------------------------------------------------------
// Where things are
// ---------------------------------------------------------------------------

/** Corners of the element's box on the page, turned with it. */
export const cornersOf = (el: Rect & { angle: number }): Point[] => rectCorners(el).map((p) => rotate(p, centerOf(el), el.angle));

/** Upright box around the element as it appears. */
export const visualBounds = (el: ComicElement): Rect => (el.angle ? boundsOf(cornersOf(el)) : { x: el.x, y: el.y, width: el.width, height: el.height });

export const boundsOfAll = (elements: ComicElement[]) => unionRects(elements.map(visualBounds));

/** Page point → point in the element's own box, turning undone. */
export function toLocal(el: Rect & { angle: number }, p: Point): Point {
  const [x, y] = rotate(p, centerOf(el), -el.angle);
  return [x - el.x, y - el.y];
}

export const toPage = (el: Rect & { angle: number }, p: Point): Point => rotate([p[0] + el.x, p[1] + el.y], centerOf(el), el.angle);

export const panelsOf = (page: Page): PanelElement[] => page.elements.filter((e): e is PanelElement => e.type === "panel").sort(byIndex);

export const childrenOf = (page: Page, panelId: string) => page.elements.filter((e) => e.frameId === panelId).sort(byIndex);

/** The picked elements plus everything inside picked panels. */
export function withChildren(elements: readonly ComicElement[], ids: Iterable<string>): Set<string> {
  const out = new Set(ids);
  for (const e of elements) if (e.frameId && out.has(e.frameId)) out.add(e.id);
  return out;
}

/** Everything grouped with the picked elements. */
export function withGroups(elements: readonly ComicElement[], ids: Iterable<string>): Set<string> {
  const out = new Set(ids);
  const groups = new Set(elements.filter((e) => out.has(e.id)).flatMap((e) => e.groupIds.slice(-1)));
  if (groups.size) for (const e of elements) if (e.groupIds.length && groups.has(e.groupIds[e.groupIds.length - 1])) out.add(e.id);
  return out;
}

/** Point used to decide which panel something is in. */
function anchorOf(el: ComicElement): Point {
  return centerOf(visualBounds(el));
}

/** Which panel an element should belong to, from where it is now. */
export function frameFor(panels: PanelElement[], el: ComicElement): string | null {
  if (el.type === "panel") return null;
  const middle = panelAt(panels, anchorOf(el));
  if (middle) return middle.id;
  // Half out of its panel: it stays with the one it overlaps most.
  const box = visualBounds(el);
  let best: string | null = null;
  let most = 0;
  for (const p of panels) {
    const w = Math.min(box.x + box.width, p.x + p.width) - Math.max(box.x, p.x);
    const h = Math.min(box.y + box.height, p.y + p.height) - Math.max(box.y, p.y);
    if (w > 0 && h > 0 && w * h > most) {
      most = w * h;
      best = p.id;
    }
  }
  return most > box.width * box.height * 0.15 ? best : null;
}

/** Hand elements over to the panels they were moved into. */
export function assignFrames(elements: readonly ComicElement[], ids: ReadonlySet<string>): ComicElement[] {
  const panels = elements.filter((e): e is PanelElement => e.type === "panel").sort(byIndex);
  return elements.map((e) => {
    if (!ids.has(e.id) || e.type === "panel") return e;
    // A child moved along with its own panel stays in it.
    if (e.frameId && ids.has(e.frameId)) return e;
    const frameId = frameFor(panels, e);
    return frameId === e.frameId ? e : change(e, { frameId });
  });
}

// ---------------------------------------------------------------------------
// Text that fits
// ---------------------------------------------------------------------------

const blocks = new WeakMap<BalloonElement, { font: number; block: TextBlock }>();

/** The lines inside a bubble. `raw` is how they look while typing, with the stars around bold words. */
export function balloonText(el: BalloonElement, raw = false): TextBlock {
  const known = raw ? undefined : blocks.get(el);
  if (known && known.font === fontGeneration()) return known.block;
  const style = raw ? { ...el, raw } : el;
  const block = el.autoResize
    ? balanceText(el.text, style, textRatio(el.balloon))
    : (layoutInShape(el.text, style, balloonTextHeight(el, el.height), balloonRoom(el, el.width, el.height)) ??
      layoutText(el.text, style, Math.max(el.fontSize * 2, balloonRoom(el, el.width, el.height)(-el.fontSize / 2, el.fontSize / 2) * 0.86)));
  if (!raw) blocks.set(el, { font: fontGeneration(), block });
  return block;
}

/** Resize around the middle, keeping the tail pointing at the same spot. */
function balloonBox(el: BalloonElement, width: number, height: number): Pick<BalloonElement, "x" | "y" | "width" | "height" | "tail"> {
  const dx = (el.width - width) / 2;
  const dy = (el.height - height) / 2;
  return {
    x: el.x + dx,
    y: el.y + dy,
    width,
    height,
    tail: el.tail && { ...el.tail, tip: [el.tail.tip[0] - dx, el.tail.tip[1] - dy] },
  };
}

/** Make a bubble or text box the right size for its words; `raw` while they're being typed. */
export function fitText<E extends ComicElement>(el: E, raw = false): E {
  if (el.type === "text") {
    const t = el as TextElement;
    const size = textSize(raw ? { ...t, raw } : t);
    if (Math.abs(size.width - t.width) < 0.5 && Math.abs(size.height - t.height) < 0.5) return el;
    // Grow from the side the text is aligned to.
    const grow = size.width - t.width;
    const x = t.textAlign === "left" ? 0 : t.textAlign === "right" ? -grow : -grow / 2;
    const y = t.autoResize ? -(size.height - t.height) / 2 : 0;
    const moved = { ...t, x: t.x + x, y: t.y + y, ...size };
    if (t.angle) {
      // The box turns around its middle, which just moved: keep the text where it was.
      const before = centerOf(t);
      const after = centerOf(moved);
      const want = rotate(after, before, t.angle);
      moved.x += want[0] - after[0];
      moved.y += want[1] - after[1];
    }
    return moved as unknown as E;
  }
  if (el.type === "balloon") {
    const b = el as BalloonElement;
    if (b.autoResize) {
      const { width, height } = balloonNeeds(b, balloonText(b, raw));
      if (Math.abs(width - b.width) < 0.5 && Math.abs(height - b.height) < 0.5) return el;
      return { ...b, ...balloonBox(b, width, height) } as unknown as E;
    }
    const width = Math.max(b.width, narrowest(b));
    let height = b.height;
    for (let i = 0; i < 40; i++) {
      if (layoutInShape(b.text, raw ? { ...b, raw } : b, balloonTextHeight(b, height), balloonRoom(b, width, height))) break;
      height *= 1.06;
    }
    if (height === b.height && width === b.width) return el;
    return { ...b, ...balloonBox(b, width, height) } as unknown as E;
  }
  return el;
}

/** Move without dragging the tail's tip along. */
export function shift<E extends ComicElement>(el: E, dx: number, dy: number): E {
  if (!dx && !dy) return el;
  const tail = el.type === "balloon" && el.tail ? { tail: { ...el.tail, tip: [el.tail.tip[0] - dx, el.tail.tip[1] - dy] as Point } } : {};
  return { ...el, x: el.x + dx, y: el.y + dy, ...tail };
}

/**
 * Words that grew must not push their box out of its panel: it moves over
 * instead. It keeps the distance it had to an edge, up to `pad`.
 */
export function keepInside<E extends ComicElement>(panel: Rect, was: ComicElement, el: E, pad: number): E {
  const a = visualBounds(was);
  const b = visualBounds(el);
  const along = (p0: number, p1: number, a0: number, a1: number, b0: number, b1: number) => {
    const lo = a0 >= p0 - 1 ? p0 + Math.min(pad, Math.max(0, a0 - p0)) : -Infinity;
    const hi = a1 <= p1 + 1 ? p1 - Math.min(pad, Math.max(0, p1 - a1)) : Infinity;
    if (b1 - b0 > hi - lo) return 0; // too big for the panel anyway
    return b0 < lo ? lo - b0 : b1 > hi ? hi - b1 : 0;
  };
  return shift(
    el,
    along(panel.x, panel.x + panel.width, a.x, a.x + a.width, b.x, b.x + b.width),
    along(panel.y, panel.y + panel.height, a.y, a.y + a.height, b.y, b.y + b.height)
  );
}

// ---------------------------------------------------------------------------
// Tails that follow whoever is talking
// ---------------------------------------------------------------------------

/** The head of a person on the page: bubbles stay off it and tails stop at its edge. `bare` leaves the hair out. */
export function headRect(el: ComicElement, bare = false): Rect | null {
  if (el.type === "character") {
    const art = characterBox(el);
    const head = bare ? faceBounds(el.kit) : headBounds(el);
    if (!art || !head) return null;
    const kx = el.width / (art[2] - art[0]);
    const ky = el.height / (art[3] - art[1]);
    const [x0, x1] = el.scale[0] < 0 ? [art[2] - head[2], art[2] - head[0]] : [head[0] - art[0], head[2] - art[0]];
    const [y0, y1] = el.scale[1] < 0 ? [art[3] - head[3], art[3] - head[1]] : [head[1] - art[1], head[3] - art[1]];
    const box = { x: el.x + x0 * kx, y: el.y + y0 * ky, width: (x1 - x0) * kx, height: (y1 - y0) * ky };
    const [cx, cy] = rotate(centerOf(box), centerOf(el), el.angle);
    return { ...box, x: cx - box.width / 2, y: cy - box.height / 2 };
  }
  if (el.type === "figure") {
    const [jx, jy] = el.joints.head;
    const [cx, cy] = rotate([el.x + (el.scale[0] < 0 ? 1 - jx : jx) * el.width, el.y + jy * el.height], centerOf(el), el.angle);
    const r = el.size * (el.build === "child" ? 0.125 : 0.094);
    return { x: cx - r, y: cy - r * 1.1, width: r * 2, height: r * 2.2 };
  }
  return el.type === "mock" ? visualBounds(el) : null;
}

/** Who a bubble belongs to: its tail aims at the mouth and stops `gap` short of the head. */
export function speakerBinding(speaker: ComicElement): { fixedPoint: Point; gap: number } {
  const head = headRect(speaker);
  const gap = head ? Math.max(6, head.height * 0.05) : Math.min(speaker.width, speaker.height) * 0.08;
  if (speaker.type === "character") return { fixedPoint: mouthOf(speaker), gap };
  if (speaker.type === "figure") return { fixedPoint: figureMouth(speaker), gap };
  if (speaker.type === "mock") return { fixedPoint: [0.55, 0.62], gap };
  return { fixedPoint: [0.5, 0.4], gap };
}

export const canSpeak = (el: ComicElement) => ["character", "figure", "mock", "drawing", "image"].includes(el.type);

/** How far along `from → to` the line first meets an oval, 0–1; 1 if it never does. */
function enters(from: Point, to: Point, oval: Rect): number {
  const [cx, cy] = centerOf(oval);
  const rx = oval.width / 2;
  const ry = oval.height / 2;
  const ax = (from[0] - cx) / rx;
  const ay = (from[1] - cy) / ry;
  const dx = (to[0] - from[0]) / rx;
  const dy = (to[1] - from[1]) / ry;
  const a = dx * dx + dy * dy;
  const b = 2 * (ax * dx + ay * dy);
  const c = ax * ax + ay * ay - 1;
  const d = b * b - 4 * a * c;
  if (c <= 0) return 0;
  if (a === 0 || d < 0) return 1;
  const t = (-b - Math.sqrt(d)) / (2 * a);
  return t > 0 && t < 1 ? t : 1;
}

/** Re-aim every tail tied to one of the changed elements (or all of them). */
export function syncTails(elements: readonly ComicElement[], changed?: ReadonlySet<string>): ComicElement[] {
  const byId = new Map(elements.map((e) => [e.id, e]));
  return elements.map((e) => {
    if (e.type !== "balloon" || !e.speaker || !e.tail) return e;
    if (changed && !changed.has(e.id) && !changed.has(e.speaker.elementId)) return e;
    const who = byId.get(e.speaker.elementId);
    if (!who) return change(e, { speaker: null });
    const { fixedPoint, gap } = e.speaker;
    const target = toPage(who, [fixedPoint[0] * who.width, fixedPoint[1] * who.height]);
    const from = centerOf(e);
    // A gap of 0 means someone put the tip exactly there.
    let t = 1;
    if (gap > 0) {
      const head = headRect(who) ?? { x: target[0] - who.width * 0.3, y: target[1] - who.height * 0.3, width: who.width * 0.6, height: who.height * 0.6 };
      t = enters(from, target, inflate(head, gap));
      // The bubble is already touching the head: a short tail is better than none.
      if (t < 0.35) t = 0.62;
    }
    const tip = toLocal(e, [from[0] + (target[0] - from[0]) * t, from[1] + (target[1] - from[1]) * t]);
    if (dist(tip, e.tail.tip) < 0.05) return e;
    return change(e, { tail: { ...e.tail, tip } });
  });
}

// ---------------------------------------------------------------------------
// Moving and resizing
// ---------------------------------------------------------------------------

export const moveBy = <E extends ComicElement>(el: E, dx: number, dy: number): E => change(el, { x: el.x + dx, y: el.y + dy } as Patch<E>);

/**
 * Fit an element into a new box (before turning). `uniform` means both sides
 * scaled the same, so letters and line widths of figures grow too.
 */
export function resizeTo(el: ComicElement, box: Rect, uniform: boolean): ComicElement {
  const kx = el.width ? box.width / el.width : 1;
  const ky = el.height ? box.height / el.height : 1;
  const place = { x: box.x, y: box.y, width: box.width, height: box.height };
  switch (el.type) {
    case "panel":
      return change(el, panelGeometry(fitPolygon(panelPolygon(el), el, box)));
    case "line":
    case "arrow":
    case "freedraw":
      return change(el, { ...place, points: el.points.map(([x, y]): Point => [x * kx, y * ky]) });
    case "text": {
      if (!uniform) return fitText(change(el, { ...place, autoResize: false }));
      const effect = el.effect && { ...el.effect, outline: el.effect.outline * kx, halo: el.effect.halo * kx, depth: el.effect.depth * kx };
      return change(el, { ...place, fontSize: el.fontSize * kx, effect });
    }
    case "balloon": {
      const tail = el.tail && {
        ...el.tail,
        // A lone bubble's tail keeps pointing at the same place on the page.
        tip: (uniform ? [el.tail.tip[0] * kx, el.tail.tip[1] * ky] : [el.tail.tip[0] + el.x - box.x, el.tail.tip[1] + el.y - box.y]) as Point,
        width: uniform ? el.tail.width * kx : el.tail.width,
      };
      if (uniform) return change(el, { ...place, tail, fontSize: el.fontSize * kx });
      return change(el, { ...place, tail, autoResize: false });
    }
    case "figure":
      return change(el, { ...place, size: el.size * kx });
    case "scene":
    case "effect":
      return change(el, { ...place, cover: false });
    default:
      return change(el, place);
  }
}

/** Backgrounds and full-panel effects always fill their panel. */
export function refitCovers(elements: readonly ComicElement[], panelIds?: ReadonlySet<string>): ComicElement[] {
  const panels = new Map(elements.filter((e): e is PanelElement => e.type === "panel").map((p) => [p.id, p]));
  return elements.map((e) => {
    if ((e.type !== "scene" && e.type !== "effect") || !e.cover || !e.frameId) return e;
    if (panelIds && !panelIds.has(e.frameId)) return e;
    const p = panels.get(e.frameId);
    if (!p || (p.x === e.x && p.y === e.y && p.width === e.width && p.height === e.height)) return e;
    return change(e, { x: p.x, y: p.y, width: p.width, height: p.height });
  });
}

// ---------------------------------------------------------------------------
// Copying and deleting
// ---------------------------------------------------------------------------

/** Fresh copies with new ids; links between the copies point at each other. */
export function copyElements(source: readonly ComicElement[], dx: number, dy: number): ComicElement[] {
  const ids = new Map(source.map((e) => [e.id, newId()]));
  const groups = new Map<string, string>();
  const group = (id: string) => groups.get(id) ?? groups.set(id, newId()).get(id)!;
  return source.map((e) => {
    const now = Date.now();
    const copy = {
      ...structuredClone(e),
      id: ids.get(e.id)!,
      x: e.x + dx,
      y: e.y + dy,
      frameId: e.frameId ? (ids.get(e.frameId) ?? e.frameId) : null,
      groupIds: e.groupIds.map(group),
      version: 1,
      versionNonce: randomInt(),
      created: now,
      updated: now,
    } as ComicElement;
    if (copy.type === "balloon" && copy.speaker) {
      const who = ids.get(copy.speaker.elementId);
      copy.speaker = who ? { ...copy.speaker, elementId: who } : null;
    }
    return copy;
  });
}

/** Take elements out, along with whatever is inside deleted panels. */
export function removeElements(elements: readonly ComicElement[], ids: Iterable<string>): ComicElement[] {
  const gone = withChildren(elements, ids);
  return elements
    .filter((e) => !gone.has(e.id))
    .map((e) => (e.type === "balloon" && e.speaker && gone.has(e.speaker.elementId) ? change(e, { speaker: null }) : e));
}

/** True when a page point is inside the element's own panel, or it isn't clipped by one. */
export function insideFrame(page: Page, el: ComicElement, p: Point): boolean {
  if (!el.frameId || !el.clip) return true;
  const panel = page.elements.find((e) => e.id === el.frameId);
  return !panel || panel.type !== "panel" || pointInPolygon(p, panelPolygon(panel));
}

export const inBox = (el: ComicElement, p: Point, slack = 0) => {
  const [x, y] = toLocal(el, p);
  return rectHas({ x: -slack, y: -slack, width: el.width + slack * 2, height: el.height + slack * 2 }, [x, y]);
};
