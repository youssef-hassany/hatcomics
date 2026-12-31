// The comic file.
//
// Everything on a page is a plain data element, in the same shape Excalidraw
// uses for its drawings (https://github.com/excalidraw/excalidraw, MIT): the
// base fields below have the same names and meaning there. Comic-only things
// (panels, bubbles, characters…) are extra element types on top.

export type Point = [x: number, y: number];

export type FillStyle = "solid" | "hachure" | "cross-hatch" | "dots";
export type StrokeStyle = "solid" | "dashed" | "dotted";
/** 1 or -1 on each axis; -1 mirrors the drawing. */
export type Flip = [1 | -1, 1 | -1];

export type Base = {
  id: string;
  /** Top-left corner on the page, before `angle` is applied. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Radians, clockwise, around the centre. */
  angle: number;
  strokeColor: string;
  backgroundColor: string;
  fillStyle: FillStyle;
  strokeWidth: number;
  strokeStyle: StrokeStyle;
  roundness: { type: number; value?: number } | null;
  /** 0 is a clean line, 1 and 2 are hand-drawn wobble. */
  roughness: number;
  /** 0–100 */
  opacity: number;
  groupIds: string[];
  /** The panel this belongs to. */
  frameId: string | null;
  /** Fractional index: elements are painted in this order. */
  index: string;
  /** Makes random-looking details (wobble, spikes, buildings) come out the same every time. */
  seed: number;
  version: number;
  versionNonce: number;
  isDeleted: boolean;
  boundElements: { id: string; type: string }[] | null;
  updated: number;
  created: number;
  link: string | null;
  locked: boolean;
  /** Comic only: false lets it stick out over the panel's border. */
  clip: boolean;
  /** Comic only: a blue-pencil guide. Shown while drawing, never printed. */
  guide: boolean;
};

// ---------------------------------------------------------------------------
// Elements
// ---------------------------------------------------------------------------

/** A panel. Like an Excalidraw frame, but any straight-edged shape. */
export type PanelElement = Base & {
  type: "panel";
  /** Corners, relative to x/y. */
  points: Point[];
};

export type ShapeElement = Base & { type: "rectangle" | "ellipse" | "diamond" };

export type Arrowhead = "arrow" | "triangle" | "dot" | null;

export type LinearElement = Base & {
  type: "line" | "arrow";
  points: Point[];
  /** Closed: triangles, stars and paint-bucket fills. */
  polygon: boolean;
  startArrowhead: Arrowhead;
  endArrowhead: Arrowhead;
};

export type BrushId = "pen" | "brush" | "marker" | "pencil" | "shade";

export type FreedrawElement = Base & {
  type: "freedraw";
  points: Point[];
  /** One per point, 0–1. Empty when the device has no pressure. */
  pressures: number[];
  simulatePressure: boolean;
  brush: BrushId;
  strokeOptions: { variability: number; streamline: number };
};

export type FontId =
  | "comic"
  | "hand"
  | "loud"
  | "block"
  | "marker"
  | "scary"
  | "type"
  | "robot"
  | "drip"
  | "clean";

export type TextAlign = "left" | "center" | "right";

/** Lettering shared by text and bubbles. *Stars* around words make them bold. */
type Lettering = {
  text: string;
  fontSize: number;
  fontFamily: FontId;
  textAlign: TextAlign;
  lineHeight: number;
  /** Draw Latin letters as capitals, the way comics are lettered. */
  caps: boolean;
};

export type Warp = "none" | "rise" | "arc" | "bulge" | "wave" | "shrink" | "grow";

export type TextEffect = {
  outline: number;
  outlineColor: string;
  /** Second outline around the first. */
  halo: number;
  haloColor: string;
  /** Depth of the 3D block behind the letters. */
  depth: number;
  depthColor: string;
  warp: Warp;
  /** 0–1 */
  bend: number;
  /** Second fill colour at the bottom of the letters. */
  gradient: string | null;
};

export type TextElement = Base &
  Lettering & {
    type: "text";
    verticalAlign: "top" | "middle" | "bottom";
    containerId: string | null;
    originalText: string;
    /** True: the box follows the text. False: the text wraps at `width`. */
    autoResize: boolean;
    effect: TextEffect | null;
  };

export type BalloonKind =
  | "speech"
  | "round"
  | "thought"
  | "shout"
  | "whisper"
  | "wobbly"
  | "electric"
  | "scary"
  | "caption"
  | "inner"
  | "note"
  | "torn";

export type Tail = {
  /** Where it points, relative to x/y. */
  tip: Point;
  /** Width where it meets the bubble. */
  width: number;
  /** -1–1: how much it curves. */
  bend: number;
};

/** Keeps a tail on whoever is talking, like Excalidraw's arrow bindings. */
export type Binding = {
  elementId: string;
  /** Position inside that element, 0–1 on each axis. */
  fixedPoint: Point;
  /** How far short of that point the tail stops. */
  gap: number;
};

export type BalloonElement = Base &
  Lettering & {
    type: "balloon";
    balloon: BalloonKind;
    textColor: string;
    /** True: the bubble grows and shrinks with its text. */
    autoResize: boolean;
    tail: Tail | null;
    speaker: Binding | null;
  };

export type PhotoFilter = "none" | "ink" | "comic" | "halftone" | "trace";

export type ImageElement = Base & {
  type: "image";
  fileId: string;
  status: "saved";
  scale: Flip;
  /** Part of the picture to show, 0–1 on each axis. */
  crop: { x: number; y: number; width: number; height: number } | null;
  filter: PhotoFilter;
};

/** "peep" is a whole person, "head" a comic portrait. */
export type CharacterKit = "peep" | "head";

export type CharacterElement = Base & {
  type: "character";
  kit: CharacterKit;
  /** Which drawing fills each slot: body, hair, face… `null` for none. */
  parts: Record<string, string | null>;
  colors: Record<string, string>;
  scale: Flip;
  /** Same person, different pose: shared by every copy. */
  castId: string;
};

export type DrawingElement = Base & {
  type: "drawing";
  asset: string;
  /** Recoloured parts: original colour → new colour. */
  colors: Record<string, string>;
  scale: Flip;
};

export type Build = "man" | "woman" | "child";

/** A head to draw over: turn it to any angle, then ink your own face on top. */
export type MockElement = Base & {
  type: "mock";
  build: Build;
  /** Degrees. */
  yaw: number;
  pitch: number;
  /** Show the brow, nose and centre lines. */
  lines: boolean;
};

export type Joint =
  | "head"
  | "neck"
  | "chest"
  | "hips"
  | "shoulderL"
  | "elbowL"
  | "handL"
  | "shoulderR"
  | "elbowR"
  | "handR"
  | "hipL"
  | "kneeL"
  | "footL"
  | "hipR"
  | "kneeR"
  | "footR";

export type Limb = "armL" | "armR" | "legL" | "legR";

/** A person you pose by dragging their joints. L and R are as seen on the page. */
export type FigureElement = Base & {
  type: "figure";
  build: Build;
  /** Height when standing up straight; sets how thick the limbs are. */
  size: number;
  view: "front" | "side";
  /** Limbs drawn behind the body. */
  behind: Limb[];
  /** Joint positions as fractions of width and height. */
  joints: Record<Joint, Point>;
  colors: Record<string, string>;
  outfit: "mannequin" | "clothes" | "dress" | "hero";
  /** Head from the people kit; `null` draws the plain mannequin head. */
  head: { hair: string | null; face: string; beard: string | null; glasses: string | null } | null;
  scale: Flip;
};

export type SceneId =
  | "city"
  | "street"
  | "rooftop"
  | "room"
  | "classroom"
  | "forest"
  | "desert"
  | "sea"
  | "mountains"
  | "space"
  | "sky"
  | "cave"
  | "nile";

export type SceneTime = "day" | "sunset" | "night";

export type SceneElement = Base & {
  type: "scene";
  scene: SceneId;
  time: SceneTime;
  /** Always fill the panel, whatever its size. */
  cover: boolean;
};

export type EffectId =
  | "focus"
  | "speed"
  | "burst"
  | "impact"
  | "dots"
  | "glow"
  | "rain"
  | "snow"
  | "smoke"
  | "boom"
  | "shock"
  | "gloom"
  | "sweat"
  | "vein"
  | "sparkle"
  | "hearts"
  | "motion"
  | "grid";

export type EffectElement = Base & {
  type: "effect";
  effect: EffectId;
  /** Where lines point to, or where the light comes from; 0–1 on each axis. */
  focus: Point;
  /** 0–1 */
  density: number;
  cover: boolean;
};

export type ComicElement =
  | PanelElement
  | ShapeElement
  | LinearElement
  | FreedrawElement
  | TextElement
  | BalloonElement
  | ImageElement
  | CharacterElement
  | DrawingElement
  | MockElement
  | FigureElement
  | SceneElement
  | EffectElement;

export type ElementType = ComicElement["type"];
/** The element with this `type`. Lines and arrows share one shape, so a plain Extract would miss them. */
export type ElementOf<T extends ElementType> = ComicElement extends infer E ? (E extends { type: infer U } ? (T extends U ? E : never) : never) : never;

// ---------------------------------------------------------------------------
// Pages, comics, files
// ---------------------------------------------------------------------------

export type Page = {
  id: string;
  width: number;
  height: number;
  backgroundColor: string;
  elements: ComicElement[];
};

export type Comic = {
  id: string;
  title: string;
  /** Reading direction: right to left for Arabic and manga. */
  direction: "ltr" | "rtl";
  pages: Page[];
  created: number;
  updated: number;
};

/** A picture used by `image` elements, as Excalidraw stores them. */
export type BinaryFile = { id: string; mimeType: string; dataURL: string; created: number };

/** What "Save file" writes and "Open file" reads. */
export type ComicFile = {
  type: "hatcomics/comic";
  version: 1;
  source: string;
  title: string;
  direction: "ltr" | "rtl";
  pages: Page[];
  files: Record<string, BinaryFile>;
};

/** What copying puts on the clipboard. */
export type ComicClipboard = {
  type: "hatcomics/clipboard";
  elements: ComicElement[];
  files: Record<string, BinaryFile>;
};
