// Makes data from outside safe to use: opened files, pasted text, edits in the
// data panel, and Excalidraw drawings. Unknown things are dropped, missing
// fields get defaults, and nothing but plain numbers, colours and text stays.
import { generateKeyBetween, generateNKeysBetween } from "fractional-indexing";
import { DEFAULT_COLORS, HEAD_SLOTS, PEEP_SLOTS } from "./art";
import { isBalloonKind } from "./balloons";
import { propCategory } from "./catalog";
import { INK, NONE, isColor } from "./colors";
import { EFFECTS } from "./effects";
import { newBase, newId } from "./elements";
import { FIGURE_COLORS, newFigure } from "./figure";
import { fontOf, isFontId } from "./fonts";
import { boundsOf, clamp } from "./geometry";
import { fromDataURL } from "./pictures";
import { SCENES } from "./scenes";
import type {
  Base,
  BinaryFile,
  Binding,
  BrushId,
  Build,
  ComicElement,
  ComicFile,
  Flip,
  FontId,
  Joint,
  Limb,
  Page,
  PhotoFilter,
  Point,
  TextEffect,
  Warp,
} from "./types";

type Raw = Record<string, unknown>;

const isObject = (v: unknown): v is Raw => typeof v === "object" && v !== null && !Array.isArray(v);
const LIMIT = 100_000;
const num = (v: unknown, or: number, lo = -LIMIT, hi = LIMIT) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, lo, hi) : or);
const bool = (v: unknown, or: boolean) => (typeof v === "boolean" ? v : or);
const str = (v: unknown, or: string, max = 200) => (typeof v === "string" ? v.slice(0, max) : or);
const id = (v: unknown) => (typeof v === "string" && /^[\w-]{1,64}$/.test(v) ? v : null);
const oneOf = <T extends string>(v: unknown, list: readonly T[], or: T): T => (list.includes(v as T) ? (v as T) : or);

/** `red` and `rgb(…)` become hex; anything the browser doesn't know as a colour becomes the default. */
function color(v: unknown, or: string): string {
  if (isColor(v)) return v;
  if (typeof v !== "string" || v.length > 40 || typeof document === "undefined") return or;
  if (!/^(#[0-9a-f]{3,8}|[a-z]+|rgba?\([\d.,%\s]+\)|hsla?\([\d.,%\sdeg]+\))$/i.test(v)) return or;
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return or;
  ctx.fillStyle = "#010203";
  ctx.fillStyle = v;
  const out = ctx.fillStyle;
  return out === "#010203" || !isColor(out) ? or : out;
}

const colors = (v: unknown, keys?: readonly string[]): Record<string, string> => {
  const out: Record<string, string> = {};
  if (isObject(v)) for (const [k, c] of Object.entries(v).slice(0, 40)) if (k.length <= 24 && isColor(c) && (!keys || keys.includes(k))) out[k] = c;
  return out;
};

const point = (v: unknown, or: Point): Point => (Array.isArray(v) && v.length >= 2 ? [num(v[0], or[0]), num(v[1], or[1])] : or);
const share = (v: unknown, or: Point): Point => {
  const p = point(v, or);
  return [clamp(p[0], -4, 5), clamp(p[1], -4, 5)];
};
const points = (v: unknown, max: number): Point[] =>
  Array.isArray(v) ? v.slice(0, max).flatMap((p) => (Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]) ? [point(p, [0, 0])] : [])) : [];
const flip = (v: unknown): Flip => (Array.isArray(v) ? [v[0] === -1 ? -1 : 1, v[1] === -1 ? -1 : 1] : [1, 1]);

/** Excalidraw numbers its fonts. */
const EXCALIDRAW_FONTS: Record<number, FontId> = { 1: "hand", 2: "clean", 3: "type", 5: "hand", 6: "clean", 7: "loud", 8: "type", 9: "clean" };

const font = (v: unknown): FontId => (isFontId(v) ? v : (EXCALIDRAW_FONTS[v as number] ?? "comic"));

function base(raw: Raw): Base {
  const fresh = newBase();
  return {
    ...fresh,
    id: id(raw.id) ?? fresh.id,
    x: num(raw.x, 0),
    y: num(raw.y, 0),
    width: Math.max(1, Math.abs(num(raw.width, 100))),
    height: Math.max(1, Math.abs(num(raw.height, 100))),
    angle: num(raw.angle, 0, -100, 100),
    strokeColor: color(raw.strokeColor, INK),
    backgroundColor: color(raw.backgroundColor, NONE),
    fillStyle: raw.fillStyle === "zigzag" ? "hachure" : oneOf(raw.fillStyle, ["solid", "hachure", "cross-hatch", "dots"], "solid"),
    strokeWidth: num(raw.strokeWidth, 4, 0, 200),
    strokeStyle: oneOf(raw.strokeStyle, ["solid", "dashed", "dotted"], "solid"),
    roundness: isObject(raw.roundness) ? { type: num(raw.roundness.type, 3, 0, 9) } : null,
    roughness: num(raw.roughness, 0, 0, 4),
    opacity: num(raw.opacity, 100, 0, 100),
    groupIds: Array.isArray(raw.groupIds) ? raw.groupIds.flatMap((g) => id(g) ?? []).slice(0, 12) : [],
    frameId: id(raw.frameId),
    index: typeof raw.index === "string" && /^[A-Za-z][0-9A-Za-z]{1,60}$/.test(raw.index) ? raw.index : "",
    seed: Math.floor(num(raw.seed, fresh.seed, 0, 2 ** 31)),
    version: Math.floor(num(raw.version, 1, 1, 1e9)),
    versionNonce: Math.floor(num(raw.versionNonce, fresh.versionNonce, 0, 2 ** 32)),
    isDeleted: false,
    boundElements: null,
    updated: num(raw.updated, fresh.updated, 0, 1e14),
    created: num(raw.created, fresh.created, 0, 1e14),
    link: null,
    locked: bool(raw.locked, false),
    clip: bool(raw.clip, raw.type !== "balloon" && raw.type !== "text"),
    guide: bool(raw.guide, false),
  };
}

const WARPS: readonly Warp[] = ["none", "rise", "arc", "bulge", "wave", "shrink", "grow"];

function effect(v: unknown): TextEffect | null {
  if (!isObject(v)) return null;
  return {
    outline: num(v.outline, 0, 0, 300),
    outlineColor: color(v.outlineColor, INK),
    halo: num(v.halo, 0, 0, 300),
    haloColor: color(v.haloColor, "#ffffff"),
    depth: num(v.depth, 0, 0, 400),
    depthColor: color(v.depthColor, INK),
    warp: oneOf(v.warp, WARPS, "none"),
    bend: num(v.bend, 0, -1, 1),
    gradient: isColor(v.gradient) ? v.gradient : null,
  };
}

function lettering(raw: Raw) {
  const fontFamily = font(raw.fontFamily);
  const f = fontOf(fontFamily);
  return {
    text: str(raw.text, "", 4000),
    fontSize: num(raw.fontSize, 32, 4, 20000),
    fontFamily,
    textAlign: oneOf(raw.textAlign, ["left", "center", "right"], "center"),
    lineHeight: num(raw.lineHeight, f.lineHeight, 0.6, 3),
    caps: bool(raw.caps, typeof raw.fontFamily === "number" ? false : f.caps),
  };
}

function binding(v: unknown): Binding | null {
  if (!isObject(v)) return null;
  const elementId = id(v.elementId);
  return elementId ? { elementId, fixedPoint: share(v.fixedPoint, [0.5, 0.5]), gap: num(v.gap, 0, 0, 2000) } : null;
}

const parts = (v: unknown, slots: readonly string[]) => {
  const out: Record<string, string | null> = {};
  if (isObject(v)) for (const s of slots) if (s in v) out[s] = typeof v[s] === "string" && /^[\w-]{1,40}$/.test(v[s] as string) ? (v[s] as string) : null;
  return out;
};

const JOINTS: Joint[] = ["head", "neck", "chest", "hips", "shoulderL", "elbowL", "handL", "shoulderR", "elbowR", "handR", "hipL", "kneeL", "footL", "hipR", "kneeR", "footR"];
const LIMBS: Limb[] = ["armL", "armR", "legL", "legR"];
const BUILDS: Build[] = ["man", "woman", "child"];
const BRUSH_IDS: BrushId[] = ["pen", "brush", "marker", "pencil", "shade"];
const FILTERS: PhotoFilter[] = ["none", "ink", "comic", "halftone", "trace"];

/** One element, or `null` if it's nothing we know. */
export function restoreElement(raw: unknown): ComicElement | null {
  if (!isObject(raw) || raw.isDeleted === true) return null;
  const b = base(raw);
  switch (raw.type) {
    case "panel": {
      const pts = points(raw.points, 200);
      const corners: Point[] = pts.length > 2 ? pts : [[0, 0], [b.width, 0], [b.width, b.height], [0, b.height]];
      return { ...b, type: "panel", points: corners, frameId: null, angle: 0 };
    }
    // Excalidraw's frames are plain boxes with things in them: panels.
    case "frame":
    case "magicframe":
      return { ...b, type: "panel", points: [[0, 0], [b.width, 0], [b.width, b.height], [0, b.height]], frameId: null, angle: 0, backgroundColor: "#ffffff", strokeColor: INK, strokeWidth: 6, roughness: 0 };
    case "rectangle":
    case "ellipse":
    case "diamond":
      return { ...b, type: raw.type };
    case "line":
    case "arrow": {
      const pts = points(raw.points, 6000);
      if (pts.length < 2) return null;
      const heads = ["arrow", "triangle", "dot"] as const;
      const head = (v: unknown, or: "arrow" | null) => (v === null ? null : heads.includes(v as "dot") ? (v as "dot") : v === undefined ? or : "arrow");
      return {
        ...b,
        ...normalise(b, pts),
        type: raw.type,
        polygon: bool(raw.polygon, false),
        startArrowhead: raw.type === "arrow" ? head(raw.startArrowhead, null) : null,
        endArrowhead: raw.type === "arrow" ? head(raw.endArrowhead, "arrow") : null,
      };
    }
    case "freedraw": {
      const pts = points(raw.points, 6000);
      if (!pts.length) return null;
      const pressures = Array.isArray(raw.pressures) ? raw.pressures.slice(0, pts.length).map((p) => num(p, 0.5, 0, 1)) : [];
      const opts = isObject(raw.strokeOptions) ? raw.strokeOptions : {};
      return {
        ...b,
        ...normalise(b, pts),
        type: "freedraw",
        pressures: pressures.length === pts.length ? pressures : [],
        simulatePressure: bool(raw.simulatePressure, pressures.length !== pts.length),
        brush: oneOf(raw.brush, BRUSH_IDS, "pen"),
        strokeOptions: { variability: num(opts.variability, 0.45, 0, 1), streamline: num(opts.streamline, 0.5, 0, 1) },
      };
    }
    case "text": {
      const l = lettering(raw);
      if (!l.text.trim()) return null;
      return {
        ...b,
        ...l,
        type: "text",
        verticalAlign: oneOf(raw.verticalAlign, ["top", "middle", "bottom"], "middle"),
        containerId: id(raw.containerId),
        originalText: str(raw.originalText, l.text, 4000),
        autoResize: bool(raw.autoResize, true),
        effect: effect(raw.effect),
      };
    }
    case "balloon": {
      const tail = isObject(raw.tail) ? raw.tail : null;
      return {
        ...b,
        ...lettering(raw),
        type: "balloon",
        balloon: isBalloonKind(raw.balloon) ? raw.balloon : "speech",
        textColor: color(raw.textColor, INK),
        autoResize: bool(raw.autoResize, true),
        tail: tail ? { tip: point(tail.tip, [b.width / 2, b.height * 1.5]), width: num(tail.width, 30, 1, 600), bend: num(tail.bend, 0, -1, 1) } : null,
        speaker: binding(raw.speaker),
      };
    }
    case "image": {
      const fileId = id(raw.fileId);
      if (!fileId) return null;
      const c = isObject(raw.crop) ? raw.crop : null;
      // Excalidraw's crop is in picture pixels; ours is a share of the picture.
      const nw = c ? num(c.naturalWidth, 1, 1) : 1;
      const nh = c ? num(c.naturalHeight, 1, 1) : 1;
      return {
        ...b,
        type: "image",
        fileId,
        status: "saved",
        scale: flip(raw.scale),
        crop: c ? { x: num(c.x, 0, 0, nw) / nw, y: num(c.y, 0, 0, nh) / nh, width: clamp(num(c.width, nw, 0, nw) / nw, 0.01, 1), height: clamp(num(c.height, nh, 0, nh) / nh, 0.01, 1) } : null,
        filter: oneOf(raw.filter, FILTERS, "none"),
      };
    }
    case "character": {
      const kit = oneOf(raw.kit, ["peep", "head"], "peep");
      return { ...b, type: "character", kit, parts: parts(raw.parts, kit === "peep" ? PEEP_SLOTS : HEAD_SLOTS), colors: colors(raw.colors, Object.keys(DEFAULT_COLORS)), scale: flip(raw.scale), castId: id(raw.castId) ?? newId() };
    }
    case "drawing": {
      const asset = str(raw.asset, "", 60);
      return propCategory(asset) ? { ...b, type: "drawing", asset, colors: colors(raw.colors), scale: flip(raw.scale) } : null;
    }
    case "mock":
      return { ...b, type: "mock", build: oneOf(raw.build, BUILDS, "man"), yaw: num(raw.yaw, 25, -180, 180), pitch: num(raw.pitch, 0, -60, 60), lines: bool(raw.lines, true) };
    case "figure": {
      const build = oneOf(raw.build, BUILDS, "man");
      const size = num(raw.size, b.height, 5, 8000);
      const stand = newFigure("stand", build, size);
      const joints = isObject(raw.joints) ? raw.joints : {};
      const head = isObject(raw.head) ? raw.head : null;
      const part = (v: unknown) => (typeof v === "string" && /^[\w-]{1,40}$/.test(v) ? v : null);
      return {
        ...b,
        type: "figure",
        build,
        size,
        view: oneOf(raw.view, ["front", "side"], "front"),
        behind: Array.isArray(raw.behind) ? LIMBS.filter((l) => (raw.behind as unknown[]).includes(l)) : [],
        joints: Object.fromEntries(JOINTS.map((j) => [j, share(joints[j], stand.joints[j])])) as Record<Joint, Point>,
        colors: colors(raw.colors, Object.keys(FIGURE_COLORS)),
        outfit: oneOf(raw.outfit, ["mannequin", "clothes", "dress", "hero"], "clothes"),
        head: head ? { hair: part(head.hair), face: part(head.face) ?? "calm", beard: part(head.beard), glasses: part(head.glasses) } : null,
        scale: flip(raw.scale),
      };
    }
    case "scene": {
      const scene = SCENES.find((s) => s.id === raw.scene)?.id;
      return scene ? { ...b, type: "scene", scene, time: oneOf(raw.time, ["day", "sunset", "night"], "day"), cover: bool(raw.cover, true) } : null;
    }
    case "effect": {
      const kind = EFFECTS.find((e) => e.id === raw.effect)?.id;
      return kind ? { ...b, type: "effect", effect: kind, focus: share(raw.focus, [0.5, 0.5]), density: num(raw.density, 0.5, 0, 1), cover: bool(raw.cover, false) } : null;
    }
    default:
      return null;
  }
}

/** Points relative to the element's corner, with a box that really holds them. */
function normalise(b: Base, pts: Point[]) {
  const box = boundsOf(pts);
  return {
    x: b.x + box.x,
    y: b.y + box.y,
    width: Math.max(box.width, 1),
    height: Math.max(box.height, 1),
    points: pts.map(([x, y]): Point => [x - box.x, y - box.y]),
  };
}

/** Order keys have their own spelling rules; a wrong one would break adding things later. */
function isOrderKey(key: string): boolean {
  try {
    return !!key && !!generateKeyBetween(key, null);
  } catch {
    return false;
  }
}

/** A list of elements: ids made unique, dead links cut, order keys fixed. */
export function restoreElements(raw: unknown, max = 5000): ComicElement[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  let list: ComicElement[] = [];
  for (const item of raw.slice(0, max)) {
    const el = restoreElement(item);
    if (!el) continue;
    if (seen.has(el.id)) el.id = newId();
    seen.add(el.id);
    list.push(el);
  }
  list = mergeBoundText(list);
  const panels = new Set(list.filter((e) => e.type === "panel").map((e) => e.id));
  // Keep the order they came in unless every key is there and different.
  const keys = list.map((e) => e.index);
  const usable = keys.every(isOrderKey) && new Set(keys).size === keys.length;
  const fresh = usable ? keys : generateNKeysBetween(null, null, list.length);
  return list.map((e, i) => {
    const out = { ...e, index: fresh[i], frameId: e.frameId && panels.has(e.frameId) ? e.frameId : null } as ComicElement;
    if (out.type === "balloon" && out.speaker && !seen.has(out.speaker.elementId)) out.speaker = null;
    return out;
  });
}

/**
 * Excalidraw writes text inside a box as a second element bound to it. Here a
 * box with words is one thing, a caption, so the pair becomes one.
 */
function mergeBoundText(list: ComicElement[]): ComicElement[] {
  const byId = new Map(list.map((e) => [e.id, e]));
  const gone = new Set<string>();
  const out = list.map((e) => {
    if (e.type !== "text" || !e.containerId) return e;
    const box = byId.get(e.containerId);
    if (!box || (box.type !== "rectangle" && box.type !== "ellipse" && box.type !== "diamond")) return { ...e, containerId: null };
    gone.add(box.id);
    return {
      ...box,
      type: "balloon",
      balloon: box.type === "ellipse" ? "speech" : box.roundness ? "round" : "caption",
      text: e.originalText || e.text,
      fontSize: e.fontSize,
      fontFamily: e.fontFamily,
      textAlign: e.textAlign,
      lineHeight: e.lineHeight,
      caps: e.caps,
      textColor: e.strokeColor,
      autoResize: false,
      tail: null,
      speaker: null,
      clip: false,
    } as ComicElement;
  });
  return out.filter((e) => !(gone.has(e.id) && e.type !== "balloon"));
}

/** Pictures from a file: only plain image data gets through. */
export function restoreFiles(raw: unknown): Map<string, Blob> {
  const out = new Map<string, Blob>();
  if (!isObject(raw)) return out;
  for (const [key, f] of Object.entries(raw).slice(0, 500)) {
    if (!id(key) || !isObject(f) || typeof f.dataURL !== "string") continue;
    const blob = fromDataURL(f.dataURL);
    if (blob) out.set(key, blob);
  }
  return out;
}

export const PAGE_LIMITS = { min: 200, max: 6000, count: 300 };

export function restorePage(raw: unknown): Page | null {
  if (!isObject(raw)) return null;
  return {
    id: id(raw.id) ?? newId(),
    width: Math.round(num(raw.width, 1200, PAGE_LIMITS.min, PAGE_LIMITS.max)),
    height: Math.round(num(raw.height, 1840, PAGE_LIMITS.min, PAGE_LIMITS.max)),
    backgroundColor: color(raw.backgroundColor, "#ffffff"),
    elements: restoreElements(raw.elements),
  };
}

/** A saved comic file. Throws with a message people can act on. */
export function restoreComicFile(text: string): { file: Omit<ComicFile, "files">; files: Map<string, Blob> } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error("This file isn't a comic made here. Open one that ends in .hatcomic.json, or an Excalidraw file.");
  }
  if (isObject(raw) && raw.type === "excalidraw") {
    // A whole Excalidraw drawing: one page, sized to what's on it.
    const elements = restoreElements(raw.elements);
    if (!elements.length) throw new Error("There's nothing in this Excalidraw file that can be opened here.");
    const box = boundsOf(elements.flatMap((e): Point[] => [[e.x, e.y], [e.x + e.width, e.y + e.height]]));
    const pad = 60;
    const page: Page = {
      id: newId(),
      width: clamp(Math.round(box.width + pad * 2), PAGE_LIMITS.min, PAGE_LIMITS.max),
      height: clamp(Math.round(box.height + pad * 2), PAGE_LIMITS.min, PAGE_LIMITS.max),
      backgroundColor: "#ffffff",
      elements: elements.map((e) => ({ ...e, x: e.x - box.x + pad, y: e.y - box.y + pad })),
    };
    return { file: { type: "hatcomics/comic", version: 1, source: "excalidraw", title: "From Excalidraw", direction: "ltr", pages: [page] }, files: restoreFiles(raw.files) };
  }
  if (!isObject(raw) || raw.type !== "hatcomics/comic" || !Array.isArray(raw.pages)) throw new Error("This file isn't a comic made here. Open one that ends in .hatcomic.json, or an Excalidraw file.");
  const pages = raw.pages.slice(0, PAGE_LIMITS.count).flatMap((p) => restorePage(p) ?? []);
  if (!pages.length) throw new Error("This comic file has no pages in it.");
  const ids = new Set<string>();
  for (const p of pages) {
    if (ids.has(p.id)) p.id = newId();
    ids.add(p.id);
  }
  return {
    file: { type: "hatcomics/comic", version: 1, source: str(raw.source, ""), title: str(raw.title, "Untitled comic", 120).trim() || "Untitled comic", direction: raw.direction === "rtl" ? "rtl" : "ltr", pages },
    files: restoreFiles(raw.files),
  };
}

export type { BinaryFile };
