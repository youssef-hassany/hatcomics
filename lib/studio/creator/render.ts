// Paints pages. The editor, the thumbnails and the exported pictures all go
// through paintPage, so what you see is what gets saved.
import { artGeneration, paintCharacter, paintDrawing, pathOf, type Tint } from "./art";
import { balloonShape } from "./balloons";
import { Cache } from "./cache";
import { GUIDE_BLUE, isNone, luminance, mix } from "./colors";
import { paintEffect } from "./effects";
import { balloonText, byIndex, visualBounds } from "./elements";
import { paintFigure } from "./figure";
import { fontGeneration, needFont } from "./fonts";
import { clamp, inflate, linePath, rectsMeet, type Rect } from "./geometry";
import { freedrawPath } from "./ink";
import { paintMock } from "./mock";
import { panelPolygon } from "./panels";
import { picture, pictureBroken } from "./pictures";
import { paintScene } from "./scenes";
import { arrowhead, linearPath, paintPattern, roughen, shapePath } from "./shapes";
import { paintLettering, paintText } from "./text";
import type {
  BalloonElement,
  ComicElement,
  FreedrawElement,
  ImageElement,
  LinearElement,
  Page,
  PanelElement,
  ShapeElement,
} from "./types";

export type PaintOptions = {
  /** Device pixels per page unit. */
  scale: number;
  /** Show blue-pencil guides. Off for exports. */
  guides: boolean;
  /** Skipped, such as the text being typed. */
  hide?: ReadonlySet<string>;
  /** Changing right now: painted straight, not kept as pictures. */
  live?: ReadonlySet<string>;
  /** Keep pictures of finished elements to repaint faster. Off for exports. */
  cache: boolean;
  /** Part of the page on screen: things outside it are skipped. */
  view?: Rect;
};

const plain: Tint = (c) => c;

/** Blue pencil: dark ink becomes blue line, everything else a pale wash. */
const pencil: Tint = (c) => {
  if (c.startsWith("rgba")) return "rgba(74,163,223,0.08)";
  const l = c.startsWith("#") ? luminance(c.slice(0, 7)) : 0.5;
  return l < 0.32 ? GUIDE_BLUE : mix("#d3eaf8", "#ffffff", clamp((l - 0.3) * 1.3, 0, 1));
};

// ---------------------------------------------------------------------------
// Order
// ---------------------------------------------------------------------------

export type PaintPlan = {
  /** On the page itself, under every panel. */
  behind: ComicElement[];
  panels: { panel: PanelElement; inside: ComicElement[] }[];
  /** Over the panels: loose elements and anything breaking out of its panel. */
  above: ComicElement[];
};

const plans = new WeakMap<readonly ComicElement[], PaintPlan>();

/** What is painted when. Panels first with their contents, then what sits on top of them. */
export function paintPlan(elements: readonly ComicElement[]): PaintPlan {
  let plan = plans.get(elements);
  if (plan) return plan;
  const all = [...elements].sort(byIndex);
  const panels = all.filter((e): e is PanelElement => e.type === "panel").map((panel) => ({ panel, inside: [] as ComicElement[] }));
  const home = new Map(panels.map((p) => [p.panel.id, p]));
  const first = panels[0]?.panel.index;
  plan = { behind: [], panels, above: [] };
  for (const e of all) {
    if (e.type === "panel") continue;
    const frame = e.frameId ? home.get(e.frameId) : undefined;
    if (frame && e.clip) frame.inside.push(e);
    else if (!frame && first !== undefined && e.index < first) plan.behind.push(e);
    else plan.above.push(e);
  }
  plans.set(elements, plan);
  return plan;
}

// ---------------------------------------------------------------------------
// Pictures of finished elements
// ---------------------------------------------------------------------------

type Raster = { canvas: HTMLCanvasElement; pad: number };

const phone = typeof navigator !== "undefined" && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
const BUDGET = phone ? 14_000_000 : 34_000_000;
const rasters = new Map<string, Raster>();
let used = 0;

function keep(key: string, r: Raster) {
  rasters.set(key, r);
  used += r.canvas.width * r.canvas.height;
  for (const [old, o] of rasters) {
    if (used <= BUDGET || old === key) break;
    rasters.delete(old);
    used -= o.canvas.width * o.canvas.height;
    o.canvas.width = 0; // frees the memory now, not whenever it's collected
  }
}

/** Give the memory back when the editor closes. */
export function forgetRasters() {
  for (const r of rasters.values()) r.canvas.width = 0;
  rasters.clear();
  used = 0;
}

type Painter = (ctx: CanvasRenderingContext2D) => boolean;

function makeRaster(el: Rect, pad: number, scale: number, paint: Painter): { raster: Raster; done: boolean } | null {
  const w = el.width + pad * 2;
  const h = el.height + pad * 2;
  // Browsers refuse very large canvases; phones sooner than computers.
  const k = Math.min(scale, 4000 / Math.max(w, h), Math.sqrt((phone ? 5e6 : 1.4e7) / (w * h)));
  if (!(k > 0) || !Number.isFinite(k)) return null;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(w * k));
  canvas.height = Math.max(1, Math.ceil(h * k));
  const c = canvas.getContext("2d");
  if (!c) return null;
  c.scale(canvas.width / w, canvas.height / h);
  c.translate(pad, pad);
  return { raster: { canvas, pad }, done: paint(c) };
}

/** Paint through a kept picture, or straight to the page while it's changing. */
function viaRaster(ctx: CanvasRenderingContext2D, el: ComicElement, key: string, pad: number, o: PaintOptions, paint: Painter): boolean {
  const solid = el.opacity >= 100;
  const changing = o.live?.has(el.id) || !o.cache;
  if (changing && solid) return paint(ctx);
  const full = `${el.guide ? "g" : ""}${key}|${el.width.toFixed(1)}x${el.height.toFixed(1)}@${o.scale.toFixed(3)}|${artGeneration()}.${fontGeneration()}`;
  let r = changing ? undefined : rasters.get(full);
  let done = true;
  if (r) {
    rasters.delete(full);
    rasters.set(full, r);
  } else {
    const made = makeRaster(el, pad, o.scale, paint);
    if (!made) return paint(ctx);
    r = made.raster;
    done = made.done;
    // Art still on its way: paint it, but don't remember it.
    if (!changing && done) keep(full, r);
  }
  ctx.drawImage(r.canvas, -r.pad, -r.pad, el.width + r.pad * 2, el.height + r.pad * 2);
  return done;
}

// ---------------------------------------------------------------------------
// Elements
// ---------------------------------------------------------------------------

function dash(ctx: CanvasRenderingContext2D, el: { strokeStyle: string; strokeWidth: number }) {
  if (el.strokeStyle === "dashed") ctx.setLineDash([el.strokeWidth * 2.6 + 4, el.strokeWidth * 1.8 + 5]);
  else if (el.strokeStyle === "dotted") ctx.setLineDash([0.01, el.strokeWidth * 1.7 + 3]);
}

function fillShape(ctx: CanvasRenderingContext2D, path: Path2D, el: ComicElement, tint: Tint) {
  if (isNone(el.backgroundColor)) return;
  ctx.fillStyle = ctx.strokeStyle = tint(el.backgroundColor);
  if (el.fillStyle === "solid") ctx.fill(path);
  else paintPattern(ctx, path, el.fillStyle, el.width, el.height, el.strokeWidth);
}

function strokeShape(ctx: CanvasRenderingContext2D, d: string, el: ComicElement, tint: Tint) {
  if (isNone(el.strokeColor) || el.strokeWidth <= 0) return;
  ctx.save();
  ctx.strokeStyle = tint(el.strokeColor);
  ctx.lineWidth = el.strokeWidth;
  ctx.lineCap = "round";
  dash(ctx, el);
  ctx.stroke(pathOf(roughen(d, el.roughness, el.seed, el.strokeWidth)));
  ctx.restore();
}

function paintShape(ctx: CanvasRenderingContext2D, el: ShapeElement, tint: Tint) {
  const d = shapePath(el);
  ctx.lineJoin = "round";
  fillShape(ctx, pathOf(d), el, tint);
  strokeShape(ctx, d, el, tint);
}

function paintLinear(ctx: CanvasRenderingContext2D, el: LinearElement, tint: Tint) {
  const d = linearPath(el);
  ctx.lineJoin = "round";
  if (el.polygon) {
    const path = pathOf(d);
    fillShape(ctx, path, el, tint);
    if (isNone(el.strokeColor) && el.fillStyle === "solid" && !isNone(el.backgroundColor)) {
      // Paint-bucket colour: a hair wider, so no gap shows next to the line.
      ctx.strokeStyle = tint(el.backgroundColor);
      ctx.lineWidth = 1;
      ctx.stroke(path);
    }
  }
  strokeShape(ctx, d, el, tint);
  if (isNone(el.strokeColor)) return;
  for (const end of ["start", "end"] as const) {
    const head = arrowhead(el, end);
    if (!head) continue;
    const path = pathOf(head.d);
    ctx.fillStyle = ctx.strokeStyle = tint(el.strokeColor);
    ctx.lineWidth = el.strokeWidth;
    ctx.lineCap = "round";
    if (head.filled) ctx.fill(path);
    ctx.stroke(path);
  }
}

const strokes = new WeakMap<object, { key: string; path: Path2D }>();

/** Outline of a drawn line. Kept with its points, so moving a line costs nothing. */
export function inkPath(el: FreedrawElement): Path2D {
  const key = `${el.brush}|${el.strokeWidth}|${el.strokeOptions.variability}|${el.simulatePressure}`;
  const known = strokes.get(el.points);
  if (known?.key === key) return known.path;
  const path = new Path2D(freedrawPath(el));
  strokes.set(el.points, { key, path });
  return path;
}

let grain: HTMLCanvasElement | null = null;
const pencils = new Cache<CanvasPattern | null>(24);

/** Paper grain showing through soft pencil. */
export function pencilFill(ctx: CanvasRenderingContext2D, color: string): CanvasPattern | string {
  const pattern = pencils.get(color, () => {
    const size = 96;
    grain ??= document.createElement("canvas");
    grain.width = grain.height = size;
    const g = grain.getContext("2d")!;
    g.fillStyle = color;
    g.fillRect(0, 0, size, size);
    const image = g.getImageData(0, 0, size, size);
    let s = 7;
    for (let i = 3; i < image.data.length; i += 4) {
      s = (s * 16807) % 2147483647;
      image.data[i] = 90 + (s / 2147483647) ** 0.6 * 165;
    }
    g.putImageData(image, 0, 0);
    return ctx.createPattern(grain, "repeat");
  });
  return pattern ?? color;
}

export function paintInk(ctx: CanvasRenderingContext2D, el: Pick<FreedrawElement, "brush" | "strokeColor">, path: Path2D, tint: Tint) {
  ctx.fillStyle = el.brush === "pencil" ? pencilFill(ctx, tint(el.strokeColor)) : tint(el.strokeColor);
  if (el.brush === "shade") ctx.globalCompositeOperation = "multiply";
  ctx.fill(path);
}

const shapes = new Cache<ReturnType<typeof balloonShape>>(200);

export const balloonOutline = (el: BalloonElement) => {
  const t = el.tail;
  const key = `${el.balloon}|${el.width.toFixed(1)}|${el.height.toFixed(1)}|${t ? `${t.tip[0].toFixed(1)},${t.tip[1].toFixed(1)},${t.width},${t.bend}` : ""}|${el.seed}`;
  return shapes.get(key, () => balloonShape(el.balloon, el.width, el.height, t, el.seed));
};

function paintBalloon(ctx: CanvasRenderingContext2D, el: BalloonElement, tint: Tint, hideText: boolean) {
  const shape = balloonOutline(el);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const line = !isNone(el.strokeColor) && el.strokeWidth > 0;
  for (const d of [shape.dots, shape.body]) {
    if (!d) continue;
    fillShape(ctx, pathOf(d), el, tint);
    if (line) {
      ctx.save();
      ctx.strokeStyle = tint(el.strokeColor);
      ctx.lineWidth = el.strokeWidth;
      dash(ctx, el);
      ctx.stroke(pathOf(d));
      ctx.restore();
    }
  }
  if (shape.shade) {
    ctx.fillStyle = "rgba(0,0,0,0.14)";
    ctx.fill(pathOf(shape.shade));
  }
  if (shape.lines && line) {
    ctx.strokeStyle = tint(el.strokeColor);
    ctx.lineWidth = el.strokeWidth * 0.5;
    ctx.stroke(pathOf(shape.lines));
  }
  if (hideText || !el.text) return;
  void needFont(el.fontFamily, el.text);
  const text = balloonText(el);
  const room = el.textAlign === "center" ? text.width : Math.max(text.width, 0);
  paintText(ctx, text, el, el.textAlign, (el.width - room) / 2, (el.height - text.height) / 2, room, tint(el.textColor));
}

function paintImage(ctx: CanvasRenderingContext2D, el: ImageElement): boolean {
  const source = picture(el.fileId, el.filter);
  if (!source) {
    ctx.fillStyle = "#e4e4e7";
    ctx.fillRect(0, 0, el.width, el.height);
    if (pictureBroken(el.fileId, el.filter)) {
      ctx.fillStyle = "#71717a";
      ctx.font = `${Math.min(40, el.width / 9)}px sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("Picture missing", el.width / 2, el.height / 2);
    }
    return false;
  }
  const c = el.crop ?? { x: 0, y: 0, width: 1, height: 1 };
  if (el.scale[0] < 0) {
    ctx.translate(el.width, 0);
    ctx.scale(-1, 1);
  }
  if (el.scale[1] < 0) {
    ctx.translate(0, el.height);
    ctx.scale(1, -1);
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, c.x * source.width, c.y * source.height, c.width * source.width, c.height * source.height, 0, 0, el.width, el.height);
  if (!isNone(el.strokeColor) && el.strokeWidth > 0) {
    ctx.strokeStyle = el.strokeColor;
    ctx.lineWidth = el.strokeWidth;
    ctx.strokeRect(0, 0, el.width, el.height);
  }
  return true;
}

/** Shown while a drawing's file is on its way. */
function paintWaiting(ctx: CanvasRenderingContext2D, el: Rect) {
  ctx.save();
  ctx.globalAlpha *= 0.5;
  ctx.fillStyle = "#d4d4d8";
  ctx.beginPath();
  ctx.ellipse(el.width / 2, el.height / 2, el.width / 2.4, el.height / 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Paint one element. The canvas is in page units. Returns false if something it needs is still loading. */
export function paintElement(ctx: CanvasRenderingContext2D, el: ComicElement, o: PaintOptions): boolean {
  if (el.guide && !o.guides) return true;
  if (o.view && !rectsMeet(inflate(visualBounds(el), Math.max(el.width, el.height) * 0.5 + 60), o.view)) return true;
  const tint = el.guide ? pencil : plain;
  let done = true;
  ctx.save();
  ctx.translate(el.x + el.width / 2, el.y + el.height / 2);
  if (el.angle) ctx.rotate(el.angle);
  ctx.translate(-el.width / 2, -el.height / 2);
  ctx.globalAlpha = (el.opacity / 100) * (el.guide ? 0.8 : 1);

  switch (el.type) {
    case "rectangle":
    case "ellipse":
    case "diamond":
      paintShape(ctx, el, tint);
      break;
    case "line":
    case "arrow":
      paintLinear(ctx, el, tint);
      break;
    case "freedraw":
      paintInk(ctx, el, inkPath(el), tint);
      break;
    case "balloon":
      paintBalloon(ctx, el, tint, !!o.hide?.has(el.id));
      break;
    case "text": {
      if (o.hide?.has(el.id) || !el.text) break;
      void needFont(el.fontFamily, el.text);
      if (el.effect) {
        const key = `t|${el.text}|${el.fontFamily}|${el.fontSize.toFixed(2)}|${el.strokeColor}|${el.textAlign}|${el.lineHeight}|${el.caps}|${el.autoResize}|${JSON.stringify(el.effect)}`;
        done = viaRaster(ctx, el, key, 4, o, (c) => {
          paintLettering(c, el, o.scale);
          return true;
        });
      } else paintLettering(ctx, { ...el, strokeColor: tint(el.strokeColor) }, o.scale);
      break;
    }
    case "image":
      done = paintImage(ctx, el);
      break;
    case "character": {
      const key = `c|${el.kit}|${JSON.stringify(el.parts)}|${JSON.stringify(el.colors)}|${el.scale}`;
      done = viaRaster(ctx, el, key, 8, o, (c) => paintCharacter(c, el, tint));
      if (!done) paintWaiting(ctx, el);
      break;
    }
    case "drawing": {
      const key = `d|${el.asset}|${JSON.stringify(el.colors)}|${el.strokeColor}|${el.strokeWidth}|${el.scale}`;
      done = viaRaster(ctx, el, key, el.strokeWidth + 6, o, (c) => paintDrawing(c, el, tint));
      if (!done) paintWaiting(ctx, el);
      break;
    }
    case "figure": {
      const key = `f|${el.build}|${el.outfit}|${el.view}|${el.behind}|${JSON.stringify(el.joints)}|${JSON.stringify(el.colors)}|${JSON.stringify(el.head)}|${el.scale}|${el.strokeWidth}|${el.strokeColor}`;
      done = viaRaster(ctx, el, key, el.size * 0.5, o, (c) => paintFigure(c, el, tint));
      break;
    }
    case "mock":
      paintMock(ctx, el, tint);
      break;
    case "scene": {
      const key = `s|${el.scene}|${el.time}|${el.seed}|${el.strokeWidth}`;
      done = viaRaster(ctx, el, key, 0, o, (c) => {
        paintScene(c, el, tint);
        return true;
      });
      break;
    }
    case "effect": {
      const key = `e|${el.effect}|${el.seed}|${el.focus}|${el.density}|${el.strokeColor}|${el.backgroundColor}|${el.strokeWidth}|${el.cover}`;
      done = viaRaster(ctx, el, key, el.cover ? 0 : el.strokeWidth * 2 + 4, o, (c) => {
        paintEffect(c, el, tint);
        return true;
      });
      break;
    }
  }
  ctx.restore();
  return done;
}

/** A panel's outline, wobbly if asked. */
export const panelPath = (p: PanelElement) => linePath(p.points, true);

function paintPanel(ctx: CanvasRenderingContext2D, panel: PanelElement, inside: ComicElement[], o: PaintOptions): boolean {
  if (o.view && !rectsMeet(inflate(panel, panel.strokeWidth), o.view)) return true;
  let done = true;
  ctx.save();
  ctx.translate(panel.x, panel.y);
  ctx.globalAlpha = panel.opacity / 100;
  const shape = pathOf(panelPath(panel));
  fillShape(ctx, shape, panel, plain);
  if (inside.length) {
    ctx.save();
    ctx.clip(shape);
    ctx.translate(-panel.x, -panel.y);
    for (const el of inside) done = paintElement(ctx, el, o) && done;
    ctx.restore();
  }
  ctx.globalAlpha = panel.opacity / 100;
  ctx.lineJoin = "miter";
  strokeShape(ctx, panelPath(panel), panel, plain);
  ctx.restore();
  return done;
}

/**
 * Paint a whole page. The canvas must already be scaled so that one unit is one
 * page unit. Returns false if some art or picture is still loading.
 */
export function paintPage(ctx: CanvasRenderingContext2D, page: Page, o: PaintOptions): boolean {
  const { behind, panels, above } = paintPlan(page.elements);
  let done = true;
  ctx.save();
  ctx.fillStyle = page.backgroundColor;
  ctx.fillRect(0, 0, page.width, page.height);
  ctx.beginPath();
  ctx.rect(0, 0, page.width, page.height);
  ctx.clip();
  for (const el of behind) done = paintElement(ctx, el, o) && done;
  for (const { panel, inside } of panels) done = paintPanel(ctx, panel, inside, o) && done;
  for (const el of above) done = paintElement(ctx, el, o) && done;
  ctx.restore();
  return done;
}

/** A page as a picture. */
export function pageCanvas(page: Page, width: number, options: Partial<PaintOptions> = {}): HTMLCanvasElement {
  const scale = width / page.width;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width);
  canvas.height = Math.round(page.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  paintPage(ctx, page, { scale, guides: false, cache: false, ...options });
  return canvas;
}

export { panelPolygon };
