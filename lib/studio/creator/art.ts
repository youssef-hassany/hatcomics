// Ready-made artwork: people, portrait heads and props. The files are in
// public/studio/art and are fetched when a drawer opens or a page needs them.
// Every drawing is flat path data split into parts, so any colour can change.
import { propCategory } from "./catalog";
import { Cache } from "./cache";
import { HAIR, INK, SKIN, isNone, skinShade } from "./colors";
import type { CharacterElement, CharacterKit, DrawingElement, Flip, Point } from "./types";

type Box = [x0: number, y0: number, x1: number, y1: number];

/** A piece of a person: white shape, colours under the ink, ink, colours over solid black. */
type Piece = {
  label: string;
  box: Box;
  base?: string;
  ink: string;
  under?: Record<string, string>;
  over?: Record<string, string>;
  /** Even-odd filling for the ink (`eo`) and the base (`beo`). */
  eo?: 1;
  beo?: 1;
  group?: "standing" | "sitting" | "bust";
  who?: "m" | "f";
};

type People = Record<"bodies" | "hair" | "faces" | "beards" | "glasses", Record<string, Piece>>;

type Layer = { s: string; d: string; eo?: 1 };

type Heads = {
  offset: Point;
  hair: Record<string, { back: Layer[]; front: Layer[] }>;
  boxes: Record<string, Box>;
} & Record<"heads" | "eyes" | "brows" | "mouth" | "nose" | "beard" | "glasses" | "freckles" | "earrings" | "flower", Record<string, Layer[]>>;

type PropOp = { d: string; f?: string; s?: string; w?: number; o?: number; eo?: 1; k?: string };
export type Prop = { b: Box; line?: 0; p: PropOp[] };

/** Maps a colour to the one actually drawn: guides turn everything pencil blue. */
export type Tint = (color: string) => string;
const plain: Tint = (c) => c;

// ---------------------------------------------------------------------------
// Loading
// ---------------------------------------------------------------------------

const files = new Map<string, unknown>();
const loading = new Map<string, Promise<void>>();
const failed = new Set<string>();
const listeners = new Set<() => void>();
let generation = 0;

/** Goes up each time an art file arrives; pictures cached before that are out of date. */
export const artGeneration = () => generation;

export function onArtLoaded(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Fetch an art file once: "people", "heads" or "props-<category>". */
export function loadArt(name: string): Promise<void> {
  const busy = loading.get(name);
  if (busy) return busy;
  const job = fetch(`/studio/art/${name}.json`)
    .then((r) => {
      if (!r.ok) throw new Error(`${name}: ${r.status}`);
      return r.json();
    })
    .then((data) => {
      files.set(name, data);
      failed.delete(name);
    })
    .catch(() => {
      loading.delete(name); // offline: asking again later may work
      failed.add(name);
    })
    .finally(() => {
      generation++;
      listeners.forEach((fn) => fn());
    });
  loading.set(name, job);
  return job;
}

export const artReady = (name: string) => files.has(name);
export const artFailed = (name: string) => failed.has(name);

/** The file if it's here; otherwise starts fetching it. */
function need<T>(name: string): T | null {
  const file = files.get(name) as T | undefined;
  if (!file && !failed.has(name) && typeof fetch !== "undefined") void loadArt(name);
  return file ?? null;
}

export const people = () => need<People>("people");
export const heads = () => need<Heads>("heads");
export function prop(id: string): Prop | null {
  const category = propCategory(id);
  return category ? (need<Record<string, Prop>>(`props-${category}`)?.[id] ?? null) : null;
}

/** Art files an element needs. */
export function artFor(el: { type: string; kit?: CharacterKit; asset?: string; head?: unknown }): string | null {
  if (el.type === "character") return el.kit === "head" ? "heads" : "people";
  if (el.type === "figure") return el.head ? "people" : null;
  if (el.type === "drawing") {
    const category = propCategory(el.asset ?? "");
    return category && `props-${category}`;
  }
  return null;
}

const paths = new Cache<Path2D>(1600);
export const pathOf = (d: string) => paths.get(d, () => new Path2D(d));

// ---------------------------------------------------------------------------
// People
// ---------------------------------------------------------------------------

/** Drawing area each kit's parts are positioned in, and where the mouth is. */
const MOUTH: Record<CharacterKit, Point> = { peep: [548, 418], head: [622, 640] };
/** Middle of the head: stays put when a pose or hairstyle changes. */
export const HEAD_CENTER: Record<CharacterKit, Point> = { peep: [500, 320], head: [470, 460] };
/** Height of the head, used to line characters up with each other. */
export const HEAD_HEIGHT: Record<CharacterKit, number> = { peep: 470, head: 640 };

export const PEEP_SLOTS = ["body", "hair", "face", "beard", "glasses"] as const;
export const HEAD_SLOTS = ["head", "hair", "eyes", "brows", "mouth", "nose", "beard", "glasses", "earrings", "freckles", "top"] as const;

const PEEP_FILE = { body: "bodies", hair: "hair", face: "faces", beard: "beards", glasses: "glasses" } as const;

export const DEFAULT_COLORS: Record<string, string> = {
  skin: SKIN[2],
  hair: HAIR[1],
  top: "#e4572e",
  inner: "#f4f4f5",
  bottom: "#2b59c3",
  shoes: "#f4f4f5",
  hat: "#17a398",
  prop: "#9ad1f5",
  lens: "rgba(190,230,255,0.45)",
  accent: "#e4572e",
  white: "#ffffff",
  ink: INK,
};

export const SLOT_LABELS: Record<string, string> = {
  skin: "Skin",
  hair: "Hair",
  top: "Top",
  inner: "Second colour",
  bottom: "Trousers",
  shoes: "Shoes",
  hat: "Hat or scarf",
  prop: "Object",
  accent: "Details",
  gloves: "Gloves",
  cape: "Cape",
  trunks: "Belt and trunks",
};

const CLIP_BOTTOM = 1210;

const peepPieces = (el: Pick<CharacterElement, "parts">, art: People): { slot: string; piece: Piece }[] =>
  PEEP_SLOTS.flatMap((slot) => {
    const id = el.parts[slot];
    const piece = id ? art[PEEP_FILE[slot]][id] : undefined;
    return piece ? [{ slot, piece }] : [];
  });

/** A simple top for portraits, so the neck doesn't end in mid-air. */
type Top = { label: string; fill: string; trim?: string; ink: string; skin?: string };
export const HEAD_TOPS: Record<string, Top> = {
  tee: {
    label: "T-shirt",
    fill: "M20 1230C28 1070 70 985 190 940C255 915 300 900 335 872C390 960 560 975 640 880C690 905 740 925 790 945C905 990 948 1080 955 1230Z",
    ink: "M20 1230C28 1070 70 985 190 940C255 915 300 900 335 872C390 960 560 975 640 880C690 905 740 925 790 945C905 990 948 1080 955 1230M312 890C372 1002 580 1012 662 893M178 1230C176 1180 170 1140 158 1100M806 1230C808 1180 815 1140 828 1105",
  },
  collar: {
    label: "Collar",
    fill: "M20 1230C28 1070 70 985 190 940C255 915 300 900 335 872L480 1010L640 880C690 905 740 925 790 945C905 990 948 1080 955 1230Z",
    trim: "M335 850L268 905L352 1052L480 1000ZM640 860L712 912L618 1058L480 1000Z",
    ink: "M20 1230C28 1070 70 985 190 940C225 926 250 918 275 908M955 1230C948 1080 905 990 790 945C760 932 735 922 708 912M335 850L268 905L352 1052L480 1000ZM640 860L712 912L618 1058L480 1000ZM480 1000L480 1230M178 1230C176 1180 170 1140 158 1100M806 1230C808 1180 815 1140 828 1105",
  },
  jacket: {
    label: "Jacket",
    fill: "M5 1230C15 1060 60 970 185 925C250 900 300 885 330 860L455 1230ZM972 1230C962 1070 915 975 795 932C740 912 690 895 645 868L520 1230Z",
    trim: "M330 860C395 960 560 970 645 868L520 1230L455 1230Z",
    ink: "M5 1230C15 1060 60 970 185 925C250 900 300 885 330 860L455 1230M972 1230C962 1070 915 975 795 932C740 912 690 895 645 868L520 1230M330 860L262 975L330 1010L290 1065L455 1230M645 868L718 985L646 1018L690 1072L520 1230M340 880C400 965 555 972 632 888",
  },
  hoodie: {
    label: "Hoodie",
    fill: "M10 1230C18 1065 65 985 185 940C205 890 250 850 325 815C330 900 400 980 480 985C565 980 640 905 648 822C720 850 770 890 800 945C910 990 955 1080 962 1230Z",
    ink: "M10 1230C18 1065 65 985 185 940C205 890 250 850 325 815C330 900 400 980 480 985C565 980 640 905 648 822C720 850 770 890 800 945C910 990 955 1080 962 1230M185 940C250 1010 370 1050 480 1052C600 1050 720 1015 800 945M480 985L480 1052M425 1050L415 1175M540 1050L552 1175M178 1230C176 1190 172 1160 162 1130M808 1230C810 1190 815 1160 826 1130",
  },
  cape: {
    label: "Hero suit",
    fill: "M95 1230C100 1090 130 1005 215 955C265 930 305 905 335 872C390 960 560 975 640 880C690 910 735 935 770 960C845 1010 872 1090 878 1230Z",
    trim: "M345 850C300 880 170 905 90 1000C40 1060 10 1140 0 1230L118 1230C122 1110 175 1010 300 985C385 1040 580 1045 665 990C800 1015 850 1110 856 1230L975 1230C965 1140 935 1060 885 1000C805 905 680 885 632 855C570 950 400 945 345 850Z",
    ink: "M345 850C300 880 170 905 90 1000C40 1060 10 1140 0 1230M118 1230C122 1110 175 1010 300 985C385 1040 580 1045 665 990C800 1015 850 1110 856 1230M975 1230C965 1140 935 1060 885 1000C805 905 680 885 632 855C570 950 400 945 345 850",
  },
};

/** What can go in a slot. `null` while the art is loading. */
export function partChoices(kit: CharacterKit, slot: string): { id: string; label: string; group?: string }[] | null {
  if (kit === "peep") {
    const art = people();
    return art && Object.entries(art[PEEP_FILE[slot as keyof typeof PEEP_FILE]]).map(([id, p]) => ({ id, label: p.label, group: p.group }));
  }
  if (slot === "top") return Object.entries(HEAD_TOPS).map(([id, t]) => ({ id, label: t.label }));
  const art = heads();
  const file = slot === "head" ? "heads" : (slot as "hair");
  return art && Object.keys(art[file] ?? {}).sort((a, b) => a.localeCompare(b, "en", { numeric: true })).map((id, i) => ({ id, label: `${i + 1}` }));
}

/** Slots that can be left empty. */
export const EMPTY_SLOTS = ["hair", "beard", "glasses", "earrings", "freckles", "top"];

const headLayers = (el: Pick<CharacterElement, "parts">, art: Heads) => {
  const at = (file: "heads" | "eyes" | "brows" | "mouth" | "nose" | "beard" | "glasses" | "freckles" | "earrings", slot: string): Layer[] =>
    (el.parts[slot] && art[file][el.parts[slot]!]) || [];
  const hair = el.parts.hair ? art.hair[el.parts.hair] : undefined;
  return {
    back: hair?.back ?? [],
    face: [
      ...at("heads", "head"),
      ...at("eyes", "eyes"),
      ...at("brows", "brows"),
      ...at("earrings", "earrings"),
      ...at("freckles", "freckles"),
      ...at("nose", "nose"),
      ...at("beard", "beard"),
      ...at("mouth", "mouth"),
      ...at("glasses", "glasses"),
    ],
    front: hair?.front ?? [],
  };
};

const merge = (boxes: Box[]): Box => [
  Math.min(...boxes.map((b) => b[0])),
  Math.min(...boxes.map((b) => b[1])),
  Math.max(...boxes.map((b) => b[2])),
  Math.max(...boxes.map((b) => b[3])),
];

/** The box a character's parts fill, in their own drawing area. `null` until the art is here. */
export function characterBox(el: Pick<CharacterElement, "kit" | "parts">): Box | null {
  if (el.kit === "peep") {
    const art = people();
    if (!art) return null;
    const pieces = peepPieces(el, art);
    if (!pieces.length) return [0, 0, 1000, 1200];
    const box = merge(pieces.map((p) => p.piece.box));
    // Busts are cut off level, whatever the shirt.
    if (art.bodies[el.parts.body ?? ""]?.group === "bust") box[3] = Math.min(box[3], CLIP_BOTTOM);
    return box;
  }
  const art = heads();
  if (!art) return null;
  const boxes = [art.boxes[`heads/${el.parts.head}`] ?? [210, 172, 736, 948]];
  for (const slot of ["hair", "beard", "glasses", "earrings"] as const) {
    const b = el.parts[slot] && art.boxes[`${slot}/${el.parts[slot]}`];
    if (b) boxes.push(b);
  }
  if (el.parts.top && HEAD_TOPS[el.parts.top]) boxes.push([0, 800, 975, 1230]);
  return merge(boxes);
}

export const colorOf = (el: Pick<CharacterElement, "colors">, slot: string) => el.colors[slot] ?? DEFAULT_COLORS[slot] ?? INK;

/** Put the canvas into a drawing's own coordinates, mirrored if asked. */
function intoBox(ctx: CanvasRenderingContext2D, box: Box, width: number, height: number, flip: Flip) {
  if (flip[0] < 0) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  if (flip[1] < 0) {
    ctx.translate(0, height);
    ctx.scale(1, -1);
  }
  ctx.scale(width / (box[2] - box[0]), height / (box[3] - box[1]));
  ctx.translate(-box[0], -box[1]);
}

function paintPiece(ctx: CanvasRenderingContext2D, piece: Piece, color: (slot: string) => string, tint: Tint) {
  if (piece.base) {
    ctx.fillStyle = tint("#ffffff");
    ctx.fill(pathOf(piece.base), piece.beo ? "evenodd" : "nonzero");
  }
  for (const [slot, d] of Object.entries(piece.under ?? {})) {
    ctx.fillStyle = tint(color(slot));
    ctx.fill(pathOf(d), "evenodd");
  }
  ctx.fillStyle = tint(color("ink"));
  ctx.fill(pathOf(piece.ink), piece.eo ? "evenodd" : "nonzero");
  for (const [slot, d] of Object.entries(piece.over ?? {})) {
    ctx.fillStyle = tint(color(slot));
    ctx.fill(pathOf(d), "evenodd");
  }
}

function paintLayers(ctx: CanvasRenderingContext2D, layers: Layer[], color: (slot: string) => string, tint: Tint, hairLine: number) {
  for (const l of layers) {
    const path = pathOf(l.d);
    if (l.s === "hair" && hairLine) {
      // The hair has no outline of its own: ink it first, wider than the fill.
      ctx.strokeStyle = tint(color("ink"));
      ctx.lineWidth = hairLine;
      ctx.lineJoin = "round";
      ctx.stroke(path);
    }
    ctx.fillStyle = tint(color(l.s));
    ctx.fill(path, l.eo ? "evenodd" : "nonzero");
  }
}

/** Draws a character with its corner at 0,0. False when its art hasn't arrived. */
export function paintCharacter(ctx: CanvasRenderingContext2D, el: CharacterElement, tint: Tint = plain): boolean {
  const box = characterBox(el);
  if (!box) return false;
  const color = (slot: string) => colorOf(el, slot);
  ctx.save();
  intoBox(ctx, box, el.width, el.height, el.scale);
  if (el.kit === "peep") {
    const art = people()!;
    if (art.bodies[el.parts.body ?? ""]?.group === "bust") {
      ctx.beginPath();
      ctx.rect(box[0] - 50, box[1] - 50, box[2] - box[0] + 100, CLIP_BOTTOM - box[1] + 50);
      ctx.clip();
    }
    for (const { piece } of peepPieces(el, art)) paintPiece(ctx, piece, color, tint);
  } else {
    const art = heads()!;
    const { back, face, front } = headLayers(el, art);
    ctx.save();
    ctx.translate(art.offset[0], art.offset[1]);
    paintLayers(ctx, back, color, tint, 15);
    ctx.restore();
    const top = el.parts.top ? HEAD_TOPS[el.parts.top] : null;
    if (top) {
      // The drawn neck is short: carry it down into the collar.
      ctx.fillStyle = tint(color("skin"));
      ctx.fill(pathOf("M352 780L632 780L646 900C600 1010 380 1010 334 900Z"));
    }
    ctx.save();
    ctx.translate(art.offset[0], art.offset[1]);
    paintLayers(ctx, face, color, tint, 15);
    ctx.restore();
    if (top) {
      const trimFirst = el.parts.top !== "cape";
      const fill = () => {
        ctx.fillStyle = tint(color("top"));
        ctx.fill(pathOf(top.fill));
      };
      if (trimFirst) fill();
      if (top.trim) {
        if (!trimFirst) fill();
        ctx.fillStyle = tint(color("inner"));
        ctx.fill(pathOf(top.trim));
      }
      ctx.strokeStyle = tint(color("ink"));
      ctx.lineWidth = 11;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.stroke(pathOf(top.ink));
    }
    ctx.save();
    ctx.translate(art.offset[0], art.offset[1]);
    paintLayers(ctx, front, color, tint, 15);
    ctx.restore();
  }
  ctx.restore();
  return true;
}

/** Colour slots this character actually uses, in the order people think of them. */
export function characterSlots(el: Pick<CharacterElement, "kit" | "parts">): string[] {
  const used = new Set<string>();
  if (el.kit === "peep") {
    const art = people();
    if (!art) return [];
    for (const { piece } of peepPieces(el, art)) for (const s of [...Object.keys(piece.under ?? {}), ...Object.keys(piece.over ?? {})]) used.add(s);
  } else {
    used.add("skin");
    if (el.parts.hair || el.parts.beard) used.add("hair");
    if (el.parts.top) used.add("top");
    if (el.parts.top && HEAD_TOPS[el.parts.top]?.trim) used.add("inner");
  }
  return ["skin", "hair", "top", "inner", "bottom", "shoes", "hat", "prop"].filter((s) => used.has(s));
}

/** From a point in the element's box (0–width, 0–height) to the kit's drawing area. */
function toKit(el: CharacterElement, box: Box, [x, y]: Point): Point {
  const px = el.scale[0] < 0 ? el.width - x : x;
  const py = el.scale[1] < 0 ? el.height - y : y;
  return [box[0] + (px / el.width) * (box[2] - box[0]), box[1] + (py / el.height) * (box[3] - box[1])];
}

let tester: CanvasRenderingContext2D | null = null;
export const testCtx = () => (tester ??= document.createElement("canvas").getContext("2d")!);

/** Which part of the character is at this point: a colour slot, "ink" for lines, `null` for none. */
export function characterSlotAt(el: CharacterElement, p: Point): string | null {
  const box = characterBox(el);
  if (!box) return null;
  const [x, y] = toKit(el, box, p);
  const ctx = testCtx();
  const hit = (d: string, rule: CanvasFillRule = "nonzero", at: Point = [x, y]) => ctx.isPointInPath(pathOf(d), at[0], at[1], rule);
  if (el.kit === "peep") {
    if (y > box[3]) return null;
    for (const { piece } of peepPieces(el, people()!).reverse()) {
      for (const [slot, d] of Object.entries(piece.over ?? {})) if (hit(d, "evenodd")) return slot;
      if (hit(piece.ink, piece.eo ? "evenodd" : "nonzero")) return "ink";
      for (const [slot, d] of Object.entries(piece.under ?? {})) if (hit(d, "evenodd")) return slot;
      if (piece.base && hit(piece.base, piece.beo ? "evenodd" : "nonzero")) return "white";
    }
    return null;
  }
  const art = heads()!;
  const { back, face, front } = headLayers(el, art);
  const local: Point = [x - art.offset[0], y - art.offset[1]];
  const find = (layers: Layer[]) => [...layers].reverse().find((l) => hit(l.d, l.eo ? "evenodd" : "nonzero", local))?.s ?? null;
  const inFront = find(front);
  if (inFront) return inFront;
  const top = el.parts.top ? HEAD_TOPS[el.parts.top] : null;
  if (top?.trim && hit(top.trim)) return "inner";
  if (top && hit(top.fill)) return "top";
  return find(face) ?? find(back);
}

/** Position of the mouth inside the element, 0–1 on each axis. Bubble tails point here. */
export function mouthOf(el: Pick<CharacterElement, "kit" | "parts" | "scale">): Point {
  const box = characterBox(el) ?? [0, 0, 1000, 1000];
  const [mx, my] = MOUTH[el.kit];
  const x = (mx - box[0]) / (box[2] - box[0]);
  return [el.scale[0] < 0 ? 1 - x : x, (my - box[1]) / (box[3] - box[1])];
}

/** The face without its hair, in the kit's drawing area. */
export function faceBounds(kit: CharacterKit): Box {
  const [cx, cy] = HEAD_CENTER[kit];
  const r = HEAD_HEIGHT[kit] / 2;
  return [cx - r * 0.74, cy - r, cx + r * 0.74, cy + r * 0.94];
}

/** The head with its hair, in the kit's drawing area: what bubbles and tails keep off. */
export function headBounds(el: Pick<CharacterElement, "kit" | "parts">): Box | null {
  const box = faceBounds(el.kit);
  const hair = el.kit === "peep" ? people()?.hair[el.parts.hair ?? ""]?.box : heads()?.boxes[`hair/${el.parts.hair}`];
  if (!(el.kit === "peep" ? people() : heads())) return null;
  if (!hair) return box;
  return [Math.min(box[0], hair[0]), Math.min(box[1], hair[1]), Math.max(box[2], hair[2]), box[3]];
}

/**
 * New position and size after changing parts: the head stays where it is and
 * the drawing keeps its scale, whatever the new pose needs.
 */
export function refitCharacter(before: CharacterElement, parts: CharacterElement["parts"], kit: CharacterKit = before.kit) {
  const from = characterBox(before);
  const to = characterBox({ kit, parts });
  if (!from || !to) return { x: before.x, y: before.y, width: before.width, height: before.height };
  let k = before.width / (from[2] - from[0]);
  const head = (box: Box, scale: number, center: Point): Point => {
    const x = (center[0] - box[0]) * scale;
    return [before.scale[0] < 0 ? (box[2] - box[0]) * scale - x : x, (center[1] - box[1]) * scale];
  };
  const old = head(from, k, HEAD_CENTER[before.kit]);
  if (kit !== before.kit) k *= HEAD_HEIGHT[before.kit] / HEAD_HEIGHT[kit];
  const now = head(to, k, HEAD_CENTER[kit]);
  return {
    x: before.x + old[0] - now[0],
    y: before.y + old[1] - now[1],
    width: (to[2] - to[0]) * k,
    height: (to[3] - to[1]) * k,
  };
}

/** Draw only a person's head (hair, face, beard, glasses) in the people kit's drawing area. */
export function paintPeepHead(
  ctx: CanvasRenderingContext2D,
  head: { hair: string | null; face: string; beard: string | null; glasses: string | null },
  color: (slot: string) => string,
  tint: Tint = plain
): boolean {
  const art = people();
  if (!art) return false;
  for (const { piece } of peepPieces({ parts: { ...head, body: null } }, art)) paintPiece(ctx, piece, color, tint);
  return true;
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

const outlines = new WeakMap<Prop, { fills: Path2D; lines: { path: Path2D; width: number }[] }>();

/** Everything solid in one path, to be inked around in a single stroke. */
function silhouette(p: Prop) {
  let s = outlines.get(p);
  if (!s) {
    const fills = new Path2D();
    const lines: { path: Path2D; width: number }[] = [];
    for (const op of p.p) {
      if ((op.o ?? 1) <= 0.5) continue;
      if (op.f) fills.addPath(pathOf(op.k ?? op.d));
      else lines.push({ path: pathOf(op.d), width: op.w ?? 1 });
    }
    s = { fills, lines };
    outlines.set(p, s);
  }
  return s;
}

export const propAspect = (id: string) => {
  const p = prop(id);
  return p ? (p.b[2] - p.b[0]) / (p.b[3] - p.b[1]) : 1;
};

const propColor = (colors: Record<string, string>, original: string) => {
  if (colors[original]) return colors[original];
  if (original === "skin") return colors.skin ?? SKIN[2];
  if (original === "skin2") return skinShade(colors.skin ?? SKIN[2]);
  return original;
};

export function paintDrawing(ctx: CanvasRenderingContext2D, el: DrawingElement, tint: Tint = plain): boolean {
  const p = prop(el.asset);
  if (!p) return false;
  ctx.save();
  intoBox(ctx, p.b, el.width, el.height, el.scale);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  if (p.line !== 0 && !isNone(el.strokeColor) && el.strokeWidth > 0) {
    const line = (el.strokeWidth * 2 * (p.b[2] - p.b[0])) / el.width;
    const { fills, lines } = silhouette(p);
    ctx.fillStyle = ctx.strokeStyle = tint(el.strokeColor);
    ctx.lineWidth = line;
    ctx.fill(fills);
    ctx.stroke(fills);
    for (const l of lines) {
      ctx.lineWidth = line + l.width;
      ctx.stroke(l.path);
    }
  }
  for (const op of p.p) {
    ctx.save();
    if (op.k) ctx.clip(pathOf(op.k));
    if (op.o) ctx.globalAlpha *= op.o;
    const path = pathOf(op.d);
    if (op.f) {
      ctx.fillStyle = tint(propColor(el.colors, op.f));
      ctx.fill(path, op.eo ? "evenodd" : "nonzero");
    }
    if (op.s) {
      ctx.strokeStyle = tint(propColor(el.colors, op.s));
      ctx.lineWidth = op.w ?? 1;
      ctx.stroke(path);
    }
    ctx.restore();
  }
  ctx.restore();
  return true;
}

/** The colours in a drawing that can be changed: original → current. */
export function drawingColors(el: DrawingElement): { original: string; current: string }[] {
  const p = prop(el.asset);
  if (!p) return [];
  const seen = new Set<string>();
  for (const op of p.p) if (op.f && op.f !== "skin2" && (op.o ?? 1) > 0.5) seen.add(op.f);
  return [...seen].slice(0, 9).map((original) => ({ original, current: propColor(el.colors, original) }));
}

/** The original colour at a point in the element's box, `"ink"` for its outline, `null` outside. */
export function drawingColorAt(el: DrawingElement, p: Point): string | null {
  const art = prop(el.asset);
  if (!art) return null;
  const [x0, y0, x1, y1] = art.b;
  const x = x0 + ((el.scale[0] < 0 ? el.width - p[0] : p[0]) / el.width) * (x1 - x0);
  const y = y0 + ((el.scale[1] < 0 ? el.height - p[1] : p[1]) / el.height) * (y1 - y0);
  const ctx = testCtx();
  for (const op of [...art.p].reverse()) {
    if (!op.f || (op.o ?? 1) <= 0.5) continue;
    if (op.k && !ctx.isPointInPath(pathOf(op.k), x, y)) continue;
    if (ctx.isPointInPath(pathOf(op.d), x, y, op.eo ? "evenodd" : "nonzero")) return op.f === "skin2" ? "skin" : op.f;
  }
  if (art.line === 0) return null;
  const { fills, lines } = silhouette(art);
  ctx.lineWidth = (el.strokeWidth * 2 * (x1 - x0)) / el.width + 4;
  if (ctx.isPointInPath(fills, x, y) || ctx.isPointInStroke(fills, x, y)) return "ink";
  return lines.some((l) => ctx.isPointInStroke(l.path, x, y)) ? "ink" : null;
}

// ---------------------------------------------------------------------------
// Ready-made looks
// ---------------------------------------------------------------------------

export type Look = { name: string; kit: CharacterKit; parts: Record<string, string | null>; colors: Record<string, string> };

export const CAST: Look[] = [
  { name: "Omar", kit: "peep", parts: { body: "bust-hoodie", hair: "volume", face: "smile" }, colors: { skin: "#d29b6e", hair: "#1d1a1a", top: "#f97316" } },
  { name: "Laila", kit: "peep", parts: { body: "bust-tee", hair: "long", face: "calm" }, colors: { skin: "#e8b48c", hair: "#3b2314", top: "#0e9aa7" } },
  { name: "Nour", kit: "peep", parts: { body: "bust-coat", hair: "hijab", face: "smile" }, colors: { skin: "#f0c29b", hat: "#d6336c", inner: "#fce7f3", top: "#3a3f4b" } },
  { name: "Zack", kit: "peep", parts: { body: "bust-suit", hair: "pomp", face: "driven", glasses: "wayfarer" }, colors: { skin: "#fbd7b5", hair: "#b5652b", top: "#1e3a8a", inner: "#f4f4f5" } },
  { name: "Maya", kit: "peep", parts: { body: "bust-bolt", hair: "bigafro", face: "bigsmile" }, colors: { skin: "#8d5524", hair: "#1d1a1a", top: "#eab308", inner: "#ffffff" } },
  { name: "Professor", kit: "peep", parts: { body: "bust-buttons", hair: "baldsides", face: "old", beard: "medium", glasses: "round" }, colors: { skin: "#fde3cf", hair: "#e8e8ea", top: "#8e6e53" } },
  { name: "Sam", kit: "peep", parts: { body: "bust-stripes", hair: "messy", face: "cheeky" }, colors: { skin: "#fbd7b5", hair: "#e0a33a", top: "#e53935" } },
  { name: "Boss", kit: "peep", parts: { body: "bust-turtleneck", hair: "bald", face: "serious", beard: "goatee" }, colors: { skin: "#6b3f1d", hair: "#1d1a1a", top: "#3a3f4b" } },
  { name: "Rana", kit: "peep", parts: { body: "bust-explain", hair: "topbun", face: "explaining" }, colors: { skin: "#d29b6e", hair: "#3b2314", top: "#6c5ce7" } },
  { name: "Tarek", kit: "peep", parts: { body: "bust-fur", hair: "wild", face: "angry" }, colors: { skin: "#c98a5b", hair: "#1d1a1a", top: "#7c4a21", inner: "#c0392b" } },
];

export const HEAD_CAST: Look[] = [
  { name: "Hero", kit: "head", parts: { head: "3", hair: "8", eyes: "2", brows: "3", mouth: "happy01", nose: "1", top: "cape" }, colors: { skin: "#f0c29b", hair: "#1d1a1a", top: "#2b59c3", inner: "#c0392b" } },
  { name: "Heroine", kit: "head", parts: { head: "4", hair: "15", eyes: "9", brows: "5", mouth: "happy02", nose: "2", top: "tee" }, colors: { skin: "#e8b48c", hair: "#c0392b", top: "#111827" } },
  { name: "Rebel", kit: "head", parts: { head: "1", hair: "5", eyes: "6", brows: "10", mouth: "happy13", nose: "4", top: "jacket" }, colors: { skin: "#d29b6e", hair: "#5b5f97", top: "#1f2937", inner: "#f4f4f5" } },
  { name: "Student", kit: "head", parts: { head: "4", hair: "19", eyes: "16", brows: "7", mouth: "happy10", nose: "3", glasses: "4", top: "collar" }, colors: { skin: "#fbd7b5", hair: "#1d1a1a", top: "#f4f4f5", inner: "#f4f4f5" } },
  { name: "Villain", kit: "head", parts: { head: "2", hair: "1", eyes: "8", brows: "13", mouth: "happy13", nose: "1", top: "jacket" }, colors: { skin: "#fde3cf", hair: "#1d1a1a", top: "#4a0e0e", inner: "#111111" } },
  { name: "Captain", kit: "head", parts: { head: "2", hair: "7", eyes: "13", brows: "8", mouth: "happy05", nose: "5", beard: "1", top: "collar" }, colors: { skin: "#c98a5b", hair: "#5a3519", top: "#155e75", inner: "#f4f4f5" } },
];

export type Expression = {
  id: string;
  label: string;
  /** Face of the people kit (also used by posable figures). */
  face: string;
  /** The same feeling in the portrait kit. */
  head: { eyes: string; brows: string; mouth: string };
};

/** One tap for a feeling, whichever kit the character is from. */
export const EXPRESSIONS: Expression[] = [
  { id: "smile", label: "Friendly", face: "smile", head: { eyes: "2", brows: "3", mouth: "happy01" } },
  { id: "happy", label: "Happy", face: "bigsmile", head: { eyes: "19", brows: "9", mouth: "happy05" } },
  { id: "talk", label: "Talking", face: "explaining", head: { eyes: "2", brows: "9", mouth: "sad02" } },
  { id: "laugh", label: "Laughing", face: "lol", head: { eyes: "1", brows: "9", mouth: "happy16" } },
  { id: "love", label: "In love", face: "love", head: { eyes: "9", brows: "9", mouth: "happy02" } },
  { id: "shout", label: "Shouting", face: "rage", head: { eyes: "2", brows: "13", mouth: "sad01" } },
  { id: "angry", label: "Angry", face: "veryangry", head: { eyes: "8", brows: "13", mouth: "sad06" } },
  { id: "determined", label: "Determined", face: "driven", head: { eyes: "4", brows: "13", mouth: "sad09" } },
  { id: "shock", label: "Shocked", face: "awe", head: { eyes: "5", brows: "5", mouth: "sad01" } },
  { id: "scared", label: "Scared", face: "scared", head: { eyes: "5", brows: "1", mouth: "sad06" } },
  { id: "worried", label: "Worried", face: "concerned", head: { eyes: "2", brows: "11", mouth: "sad05" } },
  { id: "sad", label: "Sad", face: "solemn", head: { eyes: "12", brows: "1", mouth: "sad04" } },
  { id: "smug", label: "Smug", face: "contempt", head: { eyes: "11", brows: "12", mouth: "happy13" } },
  { id: "suspicious", label: "Suspicious", face: "suspicious", head: { eyes: "3", brows: "10", mouth: "sad09" } },
  { id: "tired", label: "Tired", face: "tired", head: { eyes: "8", brows: "7", mouth: "sad03" } },
  { id: "calm", label: "Eyes closed", face: "closed", head: { eyes: "19", brows: "7", mouth: "happy14" } },
];

/** The parts to swap for a feeling. */
export const expressionParts = (kit: CharacterKit, e: Expression): Record<string, string | null> => (kit === "peep" ? { face: e.face } : { ...e.head });

const any = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

const CLOTHES = ["#e4572e", "#17a398", "#ffd23f", "#6c5ce7", "#2ecc71", "#f4f4f5", "#3a3f4b", "#c0392b", "#2b59c3", "#ec4899", "#8e6e53", "#0e9aa7"];
const TROUSERS = ["#2b59c3", "#3a3f4b", "#8e6e53", "#4b5563", "#1f2937", "#a16207", "#556b2f"];

/** A new random person. `kind` keeps the framing: standing, sitting, bust or portrait. */
export function randomLook(kit: CharacterKit, group: "standing" | "sitting" | "bust" = "bust"): Look | null {
  const colors: Record<string, string> = {
    skin: any(SKIN.slice(0, 9)),
    hair: any(HAIR),
    top: any(CLOTHES),
    inner: any(CLOTHES),
    bottom: any(TROUSERS),
    shoes: any(["#f4f4f5", "#1f2937", "#c0392b", "#8e6e53"]),
    hat: any(CLOTHES),
  };
  if (kit === "head") {
    const art = heads();
    if (!art) return null;
    const keys = (k: "heads" | "eyes" | "brows" | "mouth" | "nose" | "glasses") => Object.keys(art[k]);
    return {
      name: "",
      kit,
      parts: {
        head: any(keys("heads")),
        hair: any(Object.keys(art.hair)),
        eyes: any(keys("eyes")),
        brows: any(keys("brows")),
        mouth: any(keys("mouth")),
        nose: any(keys("nose")),
        glasses: Math.random() < 0.18 ? any(keys("glasses")) : null,
        top: any(Object.keys(HEAD_TOPS).filter((t) => t !== "cape")),
      },
      colors,
    };
  }
  const art = people();
  if (!art) return null;
  const hair = any(Object.keys(art.hair));
  const man = art.hair[hair].who === "m";
  return {
    name: "",
    kit,
    parts: {
      body: any(Object.keys(art.bodies).filter((b) => art.bodies[b].group === group)),
      hair,
      face: any(Object.keys(art.faces).filter((f) => !["cyclops", "monster", "old"].includes(f))),
      beard: man && Math.random() < 0.3 ? any(Object.keys(art.beards)) : null,
      glasses: Math.random() < 0.2 ? any(Object.keys(art.glasses).filter((g) => g !== "eyepatch")) : null,
    },
    colors,
  };
}
