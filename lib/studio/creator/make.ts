// Turns a pick from the library into elements that already fit: people stand on
// the bottom of the panel, bubbles find a free spot and point at whoever talks,
// backgrounds fill the panel and go behind everything.
import { characterBox, people, propAspect, type Look } from "./art";
import { balloonChoice, isSample } from "./balloons";
import { propCategory } from "./catalog";
import { NONE } from "./colors";
import { effectChoice } from "./effects";
import {
  byIndex,
  canSpeak,
  change,
  childrenOf,
  create,
  fitText,
  shift,
  headRect,
  keysAt,
  newId,
  onTop,
  randomInt,
  speakerBinding,
  syncTails,
  visualBounds,
} from "./elements";
import { newFigure } from "./figure";
import { fontOf } from "./fonts";
import { add, centerOf, clamp, dist, pointInPolygon, rectCorners, rectHas, type Rect } from "./geometry";
import { scaleEffect, textStyle } from "./lettering";
import { MOCK_ASPECT } from "./mock";
import { panelGeometry, panelPolygon } from "./panels";
import type {
  BalloonElement,
  BalloonKind,
  Build,
  CharacterElement,
  ComicElement,
  EffectId,
  FigureElement,
  Page,
  PanelElement,
  Point,
  SceneId,
  SceneTime,
  TextElement,
} from "./types";

/** The page's short side: lettering and lines are sized by it. */
export const unitOf = (page: Pick<Page, "width" | "height">) => Math.min(page.width, page.height);
export const lineFor = (page: Pick<Page, "width" | "height">) => Math.round(unitOf(page) * 0.0034 * 10) / 10;
export const letterFor = (page: Pick<Page, "width" | "height">) => Math.round(unitOf(page) * 0.026);

/**
 * Where a new thing goes: a panel, or a spot on the page. `rtl` is the reading
 * direction. A new bubble is read after those already there, except the ones in
 * `later`. People are drawn at their usual size times `scale`.
 */
export type Spot = { page: Page; panel: PanelElement | null; at: Point; rtl?: boolean; later?: ReadonlySet<string>; scale?: number };

const boxOf = ({ page, panel, at }: Spot): Rect => {
  if (panel) return { x: panel.x, y: panel.y, width: panel.width, height: panel.height };
  const s = unitOf(page) * 0.5;
  return { x: clamp(at[0] - s / 2, 0, page.width - s), y: clamp(at[1] - s / 2, 0, page.height - s), width: s, height: s };
};

/** What's in the panel, or loose on the page if there is none. */
const around = ({ page, panel }: Spot) => (panel ? childrenOf(page, panel.id) : page.elements.filter((e) => !e.frameId && e.type !== "panel"));

export const isPerson = (e: ComicElement): e is CharacterElement | FigureElement => e.type === "character" || e.type === "figure";

// ---------------------------------------------------------------------------
// Panels
// ---------------------------------------------------------------------------

export function makePanel(page: Page, polygon: readonly Point[]): PanelElement {
  return create({
    type: "panel",
    ...panelGeometry(polygon),
    backgroundColor: "#ffffff",
    strokeWidth: Math.round(unitOf(page) * 0.005 * 10) / 10,
  });
}

// ---------------------------------------------------------------------------
// People
// ---------------------------------------------------------------------------

/** Where a newcomer stands: left facing right, then right facing left, then the biggest gap. The other way round in comics read from the right. */
function standAt(spot: Spot, box: Rect, width: number): { x: number; flip: 1 | -1 } {
  const others = around(spot).filter(isPerson).map(visualBounds);
  // Nobody stands with a foot outside the panel, unless they're wider than it.
  const gap = box.width * 0.02;
  const at = (t: number) => (width + gap * 2 > box.width ? box.x + (box.width - width) / 2 : clamp(box.x + box.width * t - width / 2, box.x + gap, box.x + box.width - gap - width));
  const side = (t: number) => (spot.rtl ? 1 - t : t);
  if (!spot.panel || !others.length) return { x: at(spot.panel ? side(0.31) : 0.5), flip: spot.rtl ? -1 : 1 };
  const middles = others.map((o) => (o.x + o.width / 2 - box.x) / box.width);
  let best = side(0.7);
  let room = -1;
  for (const t of [0.7, 0.3, 0.5, 0.86, 0.14].map(side)) {
    const near = Math.min(...middles.map((m) => Math.abs(m - t)));
    if (near > room + 0.02) {
      room = near;
      best = t;
    }
  }
  return { x: at(best), flip: best > 0.5 || (best === 0.5 && spot.rtl) ? -1 : 1 };
}

const FRAMING = { standing: 0.86, sitting: 0.62, bust: 0.68, head: 0.76 } as const;

export function framingOf(look: Pick<Look, "kit" | "parts">): keyof typeof FRAMING {
  if (look.kit === "head") return "head";
  return people()?.bodies[look.parts.body ?? ""]?.group ?? "bust";
}

/** Someone from the people or portraits drawer. Their art file must be loaded. */
export function makeCharacter(spot: Spot, look: Look, castId = newId()): CharacterElement {
  const box = boxOf(spot);
  const framing = framingOf(look);
  const art = characterBox(look) ?? [0, 0, 1000, 1200];
  const w = art[2] - art[0];
  const h = art[3] - art[1];
  // Everyone in a panel is drawn to the same scale unless they don't fit.
  const mate = around(spot).find((e): e is CharacterElement => e.type === "character" && e.kit === look.kit && framingOf(e) === framing);
  const mateBox = mate && characterBox(mate);
  const k = mate && mateBox ? mate.height / (mateBox[3] - mateBox[1]) : Math.min((box.height * FRAMING[framing]) / h, (box.width * 0.72) / w) * (spot.scale ?? 1);
  const width = w * k;
  const height = h * k;
  const { x, flip } = standAt(spot, box, width);
  // Busts and portraits are cut off below: the panel's edge hides the cut.
  const cutOff = framing === "bust" || (framing === "head" && !!look.parts.top);
  const y = spot.panel ? box.y + box.height - height + (cutOff ? height * 0.02 : -box.height * 0.05) : box.y + (box.height - height) / 2;
  return create({
    type: "character",
    x,
    y,
    width,
    height,
    kit: look.kit,
    parts: { ...look.parts },
    colors: { ...look.colors },
    scale: [flip, 1],
    castId,
    frameId: spot.panel?.id ?? null,
  });
}

/** What changes about a person from panel to panel: pose and expression. */
export const ACTING = { peep: ["body", "face"], head: ["eyes", "brows", "mouth"] } as const;

/** Everything else about them, to compare people by. */
export function looksOf({ kit, parts, colors }: Pick<CharacterElement, "kit" | "parts" | "colors">): string {
  const sorted = (o: object) => Object.entries(o).filter(([, v]) => v != null).sort(([a], [b]) => (a < b ? -1 : 1));
  return JSON.stringify([kit, sorted(parts).filter(([k]) => !(ACTING[kit] as readonly string[]).includes(k)), sorted(colors)]);
}

/** People who look exactly like someone already in the comic are that person, in another panel. */
export function recognise(known: readonly ComicElement[], fresh: ComicElement[]): ComicElement[] {
  const ids = new Map<string, string>();
  const meet = (e: CharacterElement) => ids.get(looksOf(e)) ?? (ids.set(looksOf(e), e.castId), e.castId);
  for (const e of known) if (e.type === "character") meet(e);
  return fresh.map((e) => (e.type === "character" && meet(e) !== e.castId ? { ...e, castId: meet(e) } : e));
}

/** A plain head for a build, until someone picks another. */
export const headFor = (build: Build): NonNullable<FigureElement["head"]> => ({ hair: build === "woman" ? "long" : build === "child" ? "messy" : "short", face: "calm", beard: null, glasses: null });

/** A posable figure. */
export function makeFigure(spot: Spot, pose: string, build: Build, outfit: FigureElement["outfit"], extra: Partial<Pick<FigureElement, "head" | "colors">> = {}): FigureElement {
  const box = boxOf(spot);
  const size = Math.min(box.height * 0.84, box.width * 1.3) * (spot.scale ?? 1);
  const f = newFigure(pose, build, size);
  const k = Math.min(1, (box.height * 0.92) / f.height, (box.width * 0.9) / f.width);
  const width = f.width * k;
  const height = f.height * k;
  const { x, flip } = standAt(spot, box, width);
  const airborne = ["fly", "jump", "fall"].includes(pose);
  return create({
    type: "figure",
    build,
    outfit,
    view: f.view,
    behind: f.behind,
    joints: f.joints,
    size: size * k,
    x,
    y: spot.panel ? box.y + (airborne ? box.height * 0.42 - height / 2 : box.height * 0.96 - height) : box.y + (box.height - height) / 2,
    width,
    height,
    head: extra.head === undefined ? (outfit === "mannequin" ? null : headFor(build)) : extra.head,
    colors: { ...extra.colors },
    scale: [flip, 1],
    strokeWidth: Math.max(2, Math.round(size * k * 0.0085 * 10) / 10),
    frameId: spot.panel?.id ?? null,
  });
}

export function makeMock(spot: Spot, build: Build, yaw: number, pitch: number): ComicElement {
  const box = boxOf(spot);
  const height = Math.min(box.height * 0.72, (box.width * 0.72 * 1.31) / MOCK_ASPECT[build]);
  const width = (height / 1.31) * MOCK_ASPECT[build];
  return create({
    type: "mock",
    build,
    yaw,
    pitch,
    lines: true,
    x: box.x + (box.width - width) / 2,
    y: box.y + (box.height - height) / 2,
    width,
    height,
    guide: true,
    strokeWidth: Math.max(1.6, height * 0.0085),
    frameId: spot.panel?.id ?? null,
  });
}

// ---------------------------------------------------------------------------
// Bubbles
// ---------------------------------------------------------------------------

const overlap = (a: Rect, b: Rect) =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

/** Do two straight lines cross? */
function crosses(a: Point, b: Point, c: Point, d: Point): boolean {
  const side = (p: Point, q: Point, r: Point) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b);
}

/** The free spot nearest the speaker: off every face, off other bubbles, high in the panel. */
export function balloonPlace(spot: Spot, size: { width: number; height: number }, speaker: ComicElement | null, ignore?: string): Point {
  const box = boxOf(spot);
  const { width: w, height: h } = size;
  const pad = unitOf(spot.page) * 0.014;
  const things = around(spot).filter((e) => e.id !== ignore);
  const words = things.filter((e) => e.type === "balloon" || e.type === "text").map(visualBounds);
  const said = things.filter((e) => e.type === "balloon").map((e) => ({ box: visualBounds(e), later: !!spot.later?.has(e.id) }));
  const tails = things.flatMap((e): [Point, Point][] => (e.type === "balloon" && e.tail ? [[centerOf(e), add([e.x, e.y], e.tail.tip)]] : []));
  const faces = things.flatMap((e) => headRect(e) ?? []);
  const others = things.flatMap((e) => (e.id === speaker?.id ? [] : (headRect(e) ?? [])));
  const bodies = things.filter((e) => isPerson(e) || e.type === "mock" || e.type === "drawing" || e.type === "image").map(visualBounds);
  const head = speaker && headRect(speaker);
  // Just in front of the face and a little above: the tail then reaches the mouth without crossing it.
  const facing = speaker && "scale" in speaker && speaker.scale[0] < 0 ? -1 : 1;
  const from: Point = head
    ? [head.x + head.width / 2 + facing * (head.width * 0.45 + w * 0.42), head.y + head.height * 0.12]
    : [box.x + box.width / 2, box.y + box.height * 0.3];
  const area = w * h;
  const poly = spot.panel ? panelPolygon(spot.panel) : null;
  const x0 = box.x + pad;
  const x1 = Math.max(x0, box.x + box.width - pad - w);
  const y0 = box.y + pad;
  const y1 = Math.max(y0, box.y + box.height - pad - h);
  let best: Point = [x0, y0];
  let cost = Infinity;
  // Where people had to shrink, bubbles go right to the top to leave room for the next.
  const high = (spot.scale ?? 1) < 1 ? 2.5 : 0.9;
  const steps = 14;
  for (let i = 0; i <= steps; i++)
    for (let j = 0; j <= steps; j++) {
      const r: Rect = { x: x0 + ((x1 - x0) * i) / steps, y: y0 + ((y1 - y0) * j) / steps, width: w, height: h };
      let c = 0;
      for (const o of words) c += (overlap(r, { x: o.x - pad / 2, y: o.y - pad / 2, width: o.width + pad, height: o.height + pad }) / area) * 9;
      for (const o of faces) c += (overlap(r, o) / Math.min(area, o.width * o.height)) * 7;
      // Right up against the speaker there's no room for a tail.
      if (head && overlap(r, { x: head.x - pad, y: head.y - pad, width: head.width + pad * 2, height: head.height + pad * 2 })) c += 0.3;
      for (const o of bodies) c += (overlap(r, o) / area) * 0.9;
      c += (dist(centerOf(r), from) / Math.max(box.width, box.height)) * 1.5;
      c += (j / steps) * high;
      // The space over other people's heads is for their own words.
      for (const o of others) if (r.y < o.y) c += (Math.max(0, Math.min(r.x + w, o.x + o.width) - Math.max(r.x, o.x)) / o.width) * 0.7;
      // Straight above the head reads best; beside it is fine; below is odd.
      if (head && r.y > head.y + head.height * 0.6) c += 0.8;
      // Bubbles are read in rows, and the order must stay right.
      const middle = centerOf(r);
      for (const { box: o, later } of said) {
        const [ox, oy] = centerOf(o);
        const above = oy - middle[1] > h * 0.35;
        const below = r.y > o.y + o.height * 0.55;
        const first = above || (!below && (spot.rtl ? middle[0] > ox : middle[0] < ox));
        if (first !== later) c += 1.4;
      }
      // Its tail must not cross other bubbles or someone else's face.
      if (head) {
        const mouth = centerOf(head);
        for (let t = 0.15; t < 0.9; t += 0.15) {
          const q: Point = [middle[0] + (mouth[0] - middle[0]) * t, middle[1] + (mouth[1] - middle[1]) * t];
          if (words.some((o) => rectHas(o, q)) || others.some((o) => rectHas(o, q))) c += 0.6;
        }
        for (const [a, b] of tails) if (crosses(a, b, middle, mouth)) c += 1.2;
      }
      // Nor may it cover someone's tail.
      for (const [a, b] of tails) for (let t = 0.4; t <= 1; t += 0.15) if (rectHas(r, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])) c += 0.35;
      if (poly) {
        const out = ([[r.x + w * 0.12, r.y + h * 0.12], [r.x + w * 0.88, r.y + h * 0.12], [r.x + w * 0.12, r.y + h * 0.88], [r.x + w * 0.88, r.y + h * 0.88]] as Point[]).filter((p) => !pointInPolygon(p, poly)).length;
        c += out * 2;
      }
      if (c < cost) {
        cost = c;
        best = [r.x, r.y];
      }
    }
  return best;
}

/** Whoever in the panel hasn't said anything yet, else the last person to talk. */
export function nextSpeaker(spot: Spot): ComicElement | null {
  const things = around(spot);
  const folk = things.filter((e) => canSpeak(e) && e.type !== "image" && !(e.type === "drawing" && !TALKERS.has(propCategory(e.asset) ?? "")));
  const people = folk.filter(isPerson);
  const list = people.length ? people : folk;
  if (!list.length) return null;
  const said = new Map<string, number>();
  for (const e of things) if (e.type === "balloon" && e.speaker) said.set(e.speaker.elementId, (said.get(e.speaker.elementId) ?? 0) + 1);
  return [...list].sort((a, b) => (said.get(a.id) ?? 0) - (said.get(b.id) ?? 0) || (visualBounds(a).x - visualBounds(b).x) * (spot.rtl ? -1 : 1))[0];
}

const TALKERS = new Set(["animals", "creatures"]);

export function makeBalloon(spot: Spot, kind: BalloonKind, speaker: ComicElement | null, text?: string): BalloonElement {
  const choice = balloonChoice(kind);
  const look = choice.look ?? {};
  const font = look.fontFamily ?? "comic";
  const f = fontOf(font);
  const line = lineFor(spot.page);
  const letter = letterFor(spot.page);
  const fontSize = Math.round(letter * f.optical);
  const at = spot.at;
  let el = create({
    type: "balloon",
    balloon: kind,
    x: at[0] - 60,
    y: at[1] - 30,
    width: 120,
    height: 60,
    text: text ?? choice.sample,
    fontSize,
    fontFamily: font,
    textAlign: "center",
    lineHeight: f.lineHeight,
    caps: f.caps,
    textColor: look.textColor ?? "#111111",
    backgroundColor: look.backgroundColor ?? "#ffffff",
    strokeColor: look.strokeColor ?? "#111111",
    strokeWidth: (line * (look.strokeWidth ?? 4)) / 4,
    strokeStyle: look.strokeStyle ?? "solid",
    angle: look.angle ?? 0,
    autoResize: true,
    tail: choice.tail ? { tip: [0, 0], width: letter * 1.05, bend: 0.25 } : null,
    speaker: null,
    clip: false,
    frameId: spot.panel?.id ?? null,
  });
  el = fitText(el);
  const talks = choice.tail ? speaker : null;
  const [x, y] = choice.tail || !spot.panel ? balloonPlace(spot, el, talks ?? speaker) : captionPlace(spot, el, kind);
  el = { ...el, x, y };
  if (el.tail) {
    // Without a speaker the tail hangs towards the middle of the panel.
    const box = boxOf(spot);
    const side = el.x + el.width / 2 > box.x + box.width / 2 ? -1 : 1;
    el.tail = { ...el.tail, tip: [el.width / 2 + side * el.width * 0.18, el.height + letter * 2], bend: side * 0.25 };
    if (talks) {
      el.speaker = { elementId: talks.id, ...speakerBinding(talks) };
      el = syncTails([talks, el]).find((e): e is BalloonElement => e.id === el.id)!;
      if (el.tail) el.tail.bend = el.tail.tip[0] > el.width / 2 ? 0.25 : -0.25;
    }
  }
  return el;
}

const PLAIN = { backgroundColor: "#ffffff", textColor: "#111111", strokeColor: "#111111", strokeStyle: "solid", strokeWidth: 4, fontFamily: "comic" } as const;

/** The same words in another font, looking the same size. */
export function changeFont(el: Pick<BalloonElement, "fontFamily" | "fontSize">, fontFamily: BalloonElement["fontFamily"]) {
  const f = fontOf(fontFamily);
  return { fontFamily, fontSize: (el.fontSize * f.optical) / fontOf(el.fontFamily).optical, lineHeight: f.lineHeight, caps: f.caps };
}

/** Turn a bubble into another kind. What was changed by hand stays; the rest takes the new kind's look. */
export function restyleBalloon(page: Page, el: BalloonElement, kind: BalloonKind): Partial<BalloonElement> {
  const old = { ...PLAIN, ...balloonChoice(el.balloon).look };
  const choice = balloonChoice(kind);
  const look = { ...PLAIN, ...choice.look };
  const line = lineFor(page) / 4;
  const patch: Partial<BalloonElement> = { balloon: kind };
  for (const key of ["backgroundColor", "textColor", "strokeColor"] as const) if (el[key] === old[key]) patch[key] = look[key];
  if (el.strokeStyle === old.strokeStyle) patch.strokeStyle = look.strokeStyle;
  if (Math.abs(el.strokeWidth - old.strokeWidth * line) < 0.2) patch.strokeWidth = look.strokeWidth * line;
  if (el.fontFamily === old.fontFamily && look.fontFamily !== old.fontFamily) Object.assign(patch, changeFont(el, look.fontFamily));
  if (isSample(el.balloon, el.text)) patch.text = el.text.trim() === balloonChoice(el.balloon).arabic ? choice.arabic : choice.sample;
  if (!choice.tail) Object.assign(patch, { tail: null, speaker: null });
  else if (!el.tail) {
    const panel = page.elements.find((e): e is PanelElement => e.id === el.frameId && e.type === "panel") ?? null;
    const who = nextSpeaker({ page, panel, at: [el.x, el.y] });
    patch.tail = { tip: [el.width / 2, el.height + el.fontSize * 2], width: letterFor(page) * 1.05, bend: 0.25 };
    patch.speaker = who && { elementId: who.id, ...speakerBinding(who) };
  }
  return patch;
}

/** Give lettering another ready-made style, at the size it is. */
export function restyleText(el: TextElement, styleId: string): Partial<TextElement> {
  const s = textStyle(styleId);
  const font = changeFont(el, s.fontFamily);
  return { ...font, strokeColor: s.color, effect: scaleEffect(s.effect, font.fontSize) };
}

/** Bigger or smaller letters, outline and depth included. */
export const letterSize = (el: TextElement | BalloonElement, fontSize: number) => {
  const k = fontSize / el.fontSize;
  return el.type === "text" && el.effect ? { fontSize, effect: { ...el.effect, outline: el.effect.outline * k, halo: el.effect.halo * k, depth: el.effect.depth * k } } : { fontSize };
};

/** Captions sit in the panel's corners: top first, on the side people start reading. */
function captionPlace(spot: Spot, el: BalloonElement, kind: BalloonKind, ignore?: string): Point {
  const box = boxOf(spot);
  const pad = unitOf(spot.page) * 0.012;
  const words = around(spot).filter((e) => e.id !== ignore && (e.type === "balloon" || e.type === "text")).map(visualBounds);
  const left = box.x + pad;
  const right = box.x + box.width - pad - el.width;
  const top = box.y + pad;
  const bottom = box.y + box.height - pad - el.height;
  const [near, far] = spot.rtl ? [right, left] : [left, right];
  const corners: Point[] = kind === "torn" ? [[box.x + (box.width - el.width) / 2, top]] : [[near, top], [far, bottom], [far, top], [near, bottom]];
  const poly = spot.panel && panelPolygon(spot.panel);
  const middle = box.x + (box.width - el.width) / 2;
  for (const [cx, y] of corners) {
    // In a slanted panel, slide in from the corner until the box fits.
    let x = cx;
    const fits = () => !poly || rectCorners({ x: x - pad * 0.6, y, width: el.width + pad * 1.2, height: el.height }).every((p) => pointInPolygon(p, poly));
    for (let i = 0; i < 24 && !fits(); i++) x += (middle - cx) / 24;
    if (words.every((w) => !overlap(w, { x, y, width: el.width, height: el.height }))) return [x, y];
  }
  return balloonPlace(spot, el, null, ignore);
}

/** How much people and bubbles in a panel get in each other's way. 0 is plenty of room. */
export function crowding(spot: Spot): number {
  const things = around(spot);
  const people = things.filter(isPerson);
  const pad = unitOf(spot.page) * 0.014;
  let c = 0;
  people.forEach((e, i) => {
    const face = headRect(e);
    // Someone's head is in front of it.
    if (face && people.slice(i + 1).some((o) => overlap(face, headRect(o) ?? visualBounds(o)) > face.width * face.height * 0.12)) c += 2;
  });
  for (const el of things) {
    if (el.type !== "balloon") continue;
    const box = visualBounds(el);
    if (inTheWay(spot, el)) c += 3;
    c += Math.min(1, people.reduce((sum, e) => sum + overlap(box, visualBounds(e)), 0) / (box.width * box.height)) * 2;
    const speaker = people.find((e) => e.id === el.speaker?.elementId);
    const head = speaker && headRect(speaker);
    // No room for a tail.
    if (head && overlap(box, { x: head.x - pad, y: head.y - pad, width: head.width + pad * 2, height: head.height + pad * 2 })) c += 0.5;
  }
  return c;
}

/** Does this bubble cover a face or other words? */
export function inTheWay(spot: Spot, el: BalloonElement): boolean {
  const box = visualBounds(el);
  const covers = (r: Rect | null) => !!r && overlap(box, r) > Math.min(box.width * box.height, r.width * r.height) * 0.04;
  return around(spot).some((e) => e.id !== el.id && covers(e.type === "balloon" || e.type === "text" ? visualBounds(e) : headRect(e)));
}

/**
 * A new bubble was placed for its sample word. If what was typed made it cover
 * a face or other words, find it a better place.
 */
export function replaceBalloon(spot: Spot, el: BalloonElement): BalloonElement {
  if (!inTheWay(spot, el)) return el;
  const speaker = around(spot).find((e) => e.id === el.speaker?.elementId) ?? null;
  const [x, y] = balloonChoice(el.balloon).tail || !spot.panel ? balloonPlace(spot, el, speaker, el.id) : captionPlace(spot, el, el.balloon, el.id);
  return shift(el, x - el.x, y - el.y);
}

// ---------------------------------------------------------------------------
// Lettering
// ---------------------------------------------------------------------------

export function makeText(spot: Spot, styleId: string, text: string): ComicElement {
  const s = textStyle(styleId);
  const f = fontOf(s.fontFamily);
  const box = boxOf(spot);
  const fontSize = Math.round(s.size * Math.min(unitOf(spot.page), box.width * 1.25));
  let el = create({
    type: "text",
    x: 0,
    y: 0,
    width: 10,
    height: 10,
    text,
    originalText: text,
    fontSize,
    fontFamily: s.fontFamily,
    textAlign: "center",
    verticalAlign: "middle",
    lineHeight: f.lineHeight,
    caps: f.caps,
    containerId: null,
    autoResize: true,
    strokeColor: s.color,
    angle: s.angle,
    effect: scaleEffect(s.effect, fontSize),
    clip: false,
    frameId: spot.panel?.id ?? null,
  });
  el = fitText(el);
  const room = box.width * 0.96;
  if (el.width > room && el.effect) {
    const k = room / el.width;
    el = fitText({ ...el, fontSize: fontSize * k, effect: { ...el.effect, outline: el.effect.outline * k, halo: el.effect.halo * k, depth: el.effect.depth * k } });
  }
  const [x, y] = spot.panel ? balloonPlace(spot, el, null) : [box.x + (box.width - el.width) / 2, box.y + (box.height - el.height) / 2];
  return { ...el, x, y };
}

// ---------------------------------------------------------------------------
// Backgrounds, effects, props, photos
// ---------------------------------------------------------------------------

const whole = (page: Page): Rect => ({ x: 0, y: 0, width: page.width, height: page.height });

export function makeScene(spot: Spot, scene: SceneId, time: SceneTime = "day"): ComicElement {
  const box = spot.panel ? boxOf(spot) : whole(spot.page);
  return create({
    type: "scene",
    scene,
    time,
    cover: !!spot.panel,
    ...box,
    strokeWidth: Math.max(1.5, lineFor(spot.page) * 0.62),
    frameId: spot.panel?.id ?? null,
  });
}

export function makeEffect(spot: Spot, id: EffectId): ComicElement {
  const choice = effectChoice(id);
  const box = spot.panel ? boxOf(spot) : choice.cover ? whole(spot.page) : boxOf(spot);
  const u = Math.min(unitOf(spot.page), Math.min(box.width, box.height) * 1.6);
  const width = choice.cover ? box.width : choice.size![0] * u;
  const height = choice.cover ? box.height : choice.size![1] * u;
  // Lines aim at the face of whoever is in the panel.
  const head = choice.aim && choice.cover && !choice.focus ? around(spot).flatMap((e) => headRect(e) ?? [])[0] : undefined;
  const focus: Point = head ? [clamp((head.x + head.width / 2 - box.x) / box.width, 0, 1), clamp((head.y + head.height / 2 - box.y) / box.height, 0, 1)] : (choice.focus ?? [0.5, 0.5]);
  return create({
    type: "effect",
    effect: id,
    x: box.x + (box.width - width) / 2,
    y: box.y + (box.height - height) / 2,
    width,
    height,
    focus,
    density: choice.density,
    cover: choice.cover && !!spot.panel,
    strokeColor: choice.color,
    backgroundColor: choice.background,
    strokeWidth: lineFor(spot.page),
    guide: id === "grid",
    frameId: spot.panel?.id ?? null,
  });
}

const PROP_SIZE: Record<string, number> = { hero: 0.32, animals: 0.42, nature: 0.62, places: 0.7, vehicles: 0.44, food: 0.24, things: 0.3, creatures: 0.5, emotes: 0.24, hands: 0.36 };

export function makeProp(spot: Spot, asset: string): ComicElement {
  const box = boxOf(spot);
  const category = propCategory(asset) ?? "things";
  const aspect = propAspect(asset);
  const height = Math.min(Math.min(box.height, box.width * 1.1) * PROP_SIZE[category], (box.width * 0.8) / aspect);
  const width = height * aspect;
  const grounded = ["animals", "nature", "places", "vehicles", "creatures"].includes(category);
  return create({
    type: "drawing",
    asset,
    colors: {},
    scale: [1, 1],
    x: box.x + (box.width - width) / 2,
    y: spot.panel && grounded ? box.y + box.height * 0.93 - height : box.y + (box.height - height) / 2,
    width,
    height,
    strokeWidth: lineFor(spot.page),
    frameId: spot.panel?.id ?? null,
  });
}

export function makeImage(spot: Spot, fileId: string, size: { width: number; height: number }): ComicElement {
  const box = boxOf(spot);
  const k = Math.min((box.width * 0.9) / size.width, (box.height * 0.9) / size.height);
  const width = size.width * k;
  const height = size.height * k;
  return create({
    type: "image",
    fileId,
    status: "saved",
    scale: [1, 1],
    crop: null,
    filter: "none",
    x: box.x + (box.width - width) / 2,
    y: box.y + (box.height - height) / 2,
    width,
    height,
    strokeColor: NONE,
    frameId: spot.panel?.id ?? null,
  });
}

// ---------------------------------------------------------------------------
// Putting them on the page
// ---------------------------------------------------------------------------

/** Weather falls in front of people; other full-panel effects go behind them. */
const inFront = (el: ComicElement) => el.type === "effect" && (el.effect === "rain" || el.effect === "snow" || el.effect === "grid");

/** Add elements to a page, each on its proper layer. Returns the new list. */
export function place(page: Page, fresh: ComicElement[]): ComicElement[] {
  let elements = [...page.elements];
  for (const el of fresh) {
    const all = [...elements].sort(byIndex);
    if (el.type === "scene" && el.cover) {
      // One background per panel: a new one takes the old one's place.
      const old = all.find((e) => e.type === "scene" && e.cover && e.frameId === el.frameId);
      if (old && old.type === "scene") {
        elements = elements.map((e) => (e.id === old.id ? change(old, { scene: el.scene, time: el.time, seed: randomInt() }) : e));
        continue;
      }
    }
    const back = el.type === "scene" || (el.type === "effect" && el.cover && !inFront(el));
    if (!back) {
      elements.push(...onTop({ ...page, elements }, [el]));
      continue;
    }
    // Just above the panel's backdrop, or behind every panel when loose on the page.
    const mates = el.frameId ? all.filter((e) => e.frameId === el.frameId) : all;
    const isBack = (e: ComicElement) => e.type === "scene" || (e.type === "effect" && e.cover && !inFront(e));
    const under = el.type === "scene" ? [] : mates.filter(isBack);
    const first = mates.find((e) => !under.includes(e));
    const [index] = keysAt(elements, under.length ? under[under.length - 1].index : null, first?.index ?? null);
    elements.push({ ...el, index });
  }
  return elements;
}
