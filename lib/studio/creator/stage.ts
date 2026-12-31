// The drawing surface: paints the page and turns pointer moves into changes.
import { onArtLoaded } from "./art";
import { pour } from "./bucket";
import { NONE } from "./colors";
import {
  assignFrames,
  boundsOfAll,
  canSpeak,
  change,
  copyElements,
  create,
  frameFor,
  keysAt,
  moveBy,
  newId,
  onTop,
  panelsOf,
  toLocal,
  toPage,
  visualBounds,
  withChildren,
  withGroups,
} from "./elements";
import { dragJoint } from "./figure";
import { needFont, onFontsLoaded } from "./fonts";
import { boundsOf, centerOf, clamp, dist, inflate, lerp, rectHas, rectsMeet, rotate, type Rect } from "./geometry";
import { hitElement, hitsAt, isBackdrop, pickAt } from "./hit";
import { brushOf, outlinePath, pressureOf, rubOut, steady, strokeOutline } from "./ink";
import { makePanel, makeText, place } from "./make";
import { settle } from "./page-ops";
import { cutPanel, gutterAt, gutterFor, moveGutter, panelAt, panelGeometry, panelPolygon, type GutterGrip } from "./panels";
import { onPictureReady } from "./pictures";
import { paintInk, paintPage } from "./render";
import {
  addElements,
  addItem,
  addPhotos,
  begin,
  cancel,
  commit,
  currentPage,
  cutAt,
  edit,
  live,
  refitWords,
  resizeViewport,
  select,
  selectedOf,
  setTool,
  startTyping,
  stopTyping,
  toggleSelected,
  useCreator,
  ZOOM,
  zoomTo,
  type CreatorState,
} from "./store";
import { DRAG_TYPE, type LibraryItem } from "./library";
import { tidyShape, type TidyShape } from "./tidy";
import {
  cursorFor,
  handleAt,
  handlesFor,
  isFixed,
  outlineOf,
  reshapePanel,
  resizeMany,
  resizeOne,
  snapBox,
  snapLines,
  turnTo,
  type Guide,
  type Handle,
  type Keys,
  type SnapLines,
} from "./transform";
import type { ComicElement, FreedrawElement, Joint, LinearElement, Page, PanelElement, Point } from "./types";

const ORANGE = "#ea580c";
const HOLD = 450;

type Action =
  | { type: "pan"; from: Point; view: CreatorState["view"] }
  | { type: "pinch"; span: number; middle: Point; view: CreatorState["view"] }
  | { type: "press"; from: Point; screen: Point; hit: ComicElement | null; grab: Set<string> | null; shift: boolean; alt: boolean; touch: boolean }
  | { type: "move"; from: Point; ids: Set<string>; top: Set<string>; box: Rect; lines: SnapLines; copies: ComicElement[] | null }
  | { type: "handle"; handle: Handle; from: Point; screen: Point; touch: boolean; still: boolean; items: ComicElement[]; lines: SnapLines | null; over: string | null }
  | { type: "gutter"; grip: GutterGrip; from: Point }
  | { type: "marquee"; from: Point; to: Point; keep: string[] }
  | { type: "draw"; points: Point[]; pressures: number[]; pen: boolean; panel: PanelElement | null; still: Point; timer: number; shape: TidyShape | null }
  | { type: "erase"; last: Point; page: Page }
  | { type: "cut"; from: Point; to: Point }
  | { type: "shape"; from: Point; to: Point }
  | { type: "fill"; from: Point }
  | { type: "text"; from: Point };

type Hover = { id: string | null; handle: Handle | null; gutter: GutterGrip | null };

export type StageEvents = {
  /** Right click or long press: where to open the menu, in screen pixels from the stage's corner. */
  menu(at: Point): void;
  notice(text: string): void;
};

/** Raster sizes go up in steps, so zooming a little reuses the same pictures. */
const step = (k: number) => 2 ** (Math.ceil(Math.log2(k) * 2 - 0.02) / 2);

export class Stage {
  private paper: CanvasRenderingContext2D;
  private over: CanvasRenderingContext2D;
  private dpr = 1;
  private rect: DOMRect;
  private action: Action | null = null;
  private pointers = new Map<number, Point>();
  private hover: Hover = { id: null, handle: null, gutter: null };
  private at: Point | null = null;
  private guides: Guide[] = [];
  private changing = new Set<string>();
  private frame = 0;
  private dirty = { paper: true, over: true };
  private raster = 1;
  private rasterTimer = 0;
  private space = false;
  private sawPen = false;
  private lastTap = { time: 0, at: [0, 0] as Point };
  private longPress = 0;
  private drop: string | null = null;
  private off: (() => void)[] = [];

  constructor(
    private root: HTMLElement,
    paper: HTMLCanvasElement,
    over: HTMLCanvasElement,
    private events: StageEvents
  ) {
    this.paper = paper.getContext("2d")!;
    this.over = over.getContext("2d")!;
    this.rect = root.getBoundingClientRect();

    const on = <K extends keyof HTMLElementEventMap>(name: K, fn: (e: HTMLElementEventMap[K]) => void, options?: AddEventListenerOptions) => {
      root.addEventListener(name, fn, options);
      this.off.push(() => root.removeEventListener(name, fn, options));
    };
    on("pointerdown", this.down);
    on("pointermove", this.move);
    on("pointerup", this.up);
    on("pointercancel", this.abort);
    on("pointerleave", () => {
      this.at = null;
      this.setHover({ id: null, handle: null, gutter: null });
      this.draw("over");
    });
    on("wheel", this.wheel, { passive: false });
    on("contextmenu", this.context);
    // Fingers are handled as pointers above. Left alone, browsers also turn a tap into
    // a mouse click, which would land on whatever just opened there, and zoom the site.
    const ours = (e: TouchEvent) => {
      if (e.cancelable && !(e.target as HTMLElement).closest("[data-stage-ui]")) e.preventDefault();
    };
    for (const name of ["touchstart", "touchmove", "touchend"] as const) on(name, ours, { passive: false });
    // Pinching on a trackpad: Safari has events of its own for that.
    let zoom = 1;
    const gesture = (e: Event) => {
      e.preventDefault();
      if (this.pointers.size) return; // fingers on a screen
      const { scale, clientX, clientY } = e as Event & { scale: number; clientX: number; clientY: number };
      if (e.type === "gesturestart") zoom = useCreator.getState().view.zoom;
      else if (e.type === "gesturechange") zoomTo(zoom * scale, Number.isFinite(clientX) ? this.screen({ clientX, clientY }) : undefined);
    };
    for (const name of ["gesturestart", "gesturechange", "gestureend"]) {
      root.addEventListener(name, gesture);
      this.off.push(() => root.removeEventListener(name, gesture));
    }
    on("dragover", this.dragOver);
    on("dragleave", () => this.setDrop(null));
    on("drop", this.dropped);

    const key = (e: KeyboardEvent) => {
      if (e.code !== "Space" || isTyping(e.target)) return;
      if (e.type === "keydown" && (e.target as HTMLElement).closest?.("button, a, input, select")) return;
      e.preventDefault();
      this.space = e.type === "keydown";
      this.cursor();
    };
    const blur = () => {
      this.space = false;
      this.cursor();
    };
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    window.addEventListener("blur", blur);
    this.off.push(() => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
      window.removeEventListener("blur", blur);
    });

    const size = new ResizeObserver(() => this.resize());
    size.observe(root);
    this.off.push(() => size.disconnect());

    this.off.push(
      useCreator.subscribe((s, was) => {
        if (s.view !== was.view) {
          if (s.view.zoom !== was.view.zoom) this.sharpen();
          this.draw("paper", "over");
        }
        if (s.comic !== was.comic || s.pageId !== was.pageId || s.typing !== was.typing || s.guides !== was.guides) this.draw("paper", "over");
        if (s.selection !== was.selection || s.tool !== was.tool || s.activePanel !== was.activePanel || s.drawer !== was.drawer || s.ink !== was.ink || s.eraser !== was.eraser) this.draw("over");
        if (s.tool !== was.tool || s.selection !== was.selection) this.cursor();
        if (s.adding && (!s.selection.length || s.comic !== was.comic || s.tool !== "select")) useCreator.setState({ adding: false });
      }),
      onArtLoaded(() => this.draw("paper", "over")),
      onPictureReady(() => this.draw("paper")),
      onFontsLoaded(() => {
        refitWords();
        this.draw("paper", "over");
      })
    );
    this.resize();
  }

  dispose() {
    this.abort();
    this.off.forEach((fn) => fn());
    cancelAnimationFrame(this.frame);
    clearTimeout(this.rasterTimer);
    clearTimeout(this.longPress);
    this.root.style.cursor = "";
  }

  // -------------------------------------------------------------------------
  // Painting
  // -------------------------------------------------------------------------

  private draw(...what: ("paper" | "over")[]) {
    for (const w of what) this.dirty[w] = true;
    if (!this.frame) this.frame = requestAnimationFrame(this.render);
  }

  private resize() {
    this.rect = this.root.getBoundingClientRect();
    const { width, height } = this.rect;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    for (const { canvas } of [this.paper, this.over]) {
      canvas.width = Math.round(width * this.dpr);
      canvas.height = Math.round(height * this.dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    }
    resizeViewport({ width, height });
    // Repaint right away: a resized canvas is blank until then.
    this.dirty = { paper: true, over: true };
    cancelAnimationFrame(this.frame);
    this.render();
  }

  /** After zooming stops, heavy art is redrawn at its new size. */
  private sharpen() {
    clearTimeout(this.rasterTimer);
    const settle = () => {
      const next = step(useCreator.getState().view.zoom * this.dpr);
      if (next !== this.raster) {
        this.raster = next;
        this.draw("paper");
      }
    };
    this.rasterTimer = window.setTimeout(settle, 170);
  }

  private render = () => {
    this.frame = 0;
    const s = useCreator.getState();
    const page = currentPage();
    if (this.dirty.paper) this.paintPaper(s, page);
    if (this.dirty.over) this.paintOver(s, page);
    this.dirty = { paper: false, over: false };
  };

  private into(ctx: CanvasRenderingContext2D, { x, y, zoom }: CreatorState["view"]) {
    const k = zoom * this.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.setTransform(k, 0, 0, k, -x * k, -y * k);
  }

  private paintPaper(s: CreatorState, page: Page) {
    const ctx = this.paper;
    this.into(ctx, s.view);
    if (!page.id) return;
    const { zoom } = s.view;
    ctx.fillStyle = "#000000";
    ctx.fillRect(7 / zoom, 7 / zoom, page.width, page.height);
    const k = zoom * this.dpr;
    // The first paint, and anything far off, is sharp at once.
    if (this.raster / k > 3 || this.raster / k < 0.3) this.raster = step(k);
    paintPage(ctx, page, {
      scale: this.raster,
      guides: s.guides,
      hide: s.typing && !this.hasEffect(page, s.typing) ? new Set([s.typing]) : undefined,
      live: this.changing.size ? this.changing : undefined,
      cache: true,
      view: { x: s.view.x, y: s.view.y, width: s.viewport.width / zoom, height: s.viewport.height / zoom },
    });
  }

  /** Lettering with an effect is typed in a separate box and stays visible. */
  private hasEffect(page: Page, id: string) {
    const el = page.elements.find((e) => e.id === id);
    return el?.type === "text" && !!el.effect;
  }

  private outline(points: readonly Point[], closed = true) {
    const ctx = this.over;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    if (closed) ctx.closePath();
  }

  private paintOver(s: CreatorState, page: Page) {
    const ctx = this.over;
    this.into(ctx, s.view);
    if (!page.id) return;
    const u = 1 / s.view.zoom;
    const a = this.action;
    const picked = selectedOf(page, s.selection);
    const dragging = a && a.type !== "press" && a.type !== "pan" && a.type !== "pinch";

    // Where the next thing from the library goes.
    const target = page.elements.find((e) => e.id === (this.drop ?? s.activePanel));
    if (target?.type === "panel" && (this.drop || (s.drawer && s.tool === "select" && !dragging && !s.selection.length))) {
      ctx.save();
      this.outline(panelPolygon(target));
      ctx.strokeStyle = ORANGE;
      ctx.lineWidth = (this.drop ? 5 : 3) * u;
      ctx.setLineDash(this.drop ? [] : [10 * u, 7 * u]);
      ctx.stroke();
      ctx.restore();
    }

    // What a click would pick.
    if (!dragging && this.hover.id && !s.selection.includes(this.hover.id) && s.tool === "select") {
      const el = page.elements.find((e) => e.id === this.hover.id);
      if (el) {
        this.outline(outlineOf(el));
        ctx.strokeStyle = ORANGE;
        ctx.globalAlpha = 0.75;
        ctx.lineWidth = 1.5 * u;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    const grip = a?.type === "gutter" ? null : this.hover.gutter;
    if (grip && s.tool === "select" && !dragging) {
      ctx.strokeStyle = ORANGE;
      ctx.lineCap = "round";
      ctx.lineWidth = Math.max(4 * u, gutterFor(page.width, page.height) * 0.45);
      this.outline([grip.from, grip.to], false);
      ctx.stroke();
    }

    if (a?.type === "handle" && a.over) {
      const el = page.elements.find((e) => e.id === a.over);
      if (el) {
        this.outline(outlineOf(el));
        ctx.strokeStyle = ORANGE;
        ctx.lineWidth = 3 * u;
        ctx.stroke();
      }
    }

    if (picked.length && s.tool === "select" && !s.typing) this.paintSelection(picked, u, a?.type === "move" || (a?.type === "handle" && a.handle.kind === "joint"));

    ctx.strokeStyle = "#0ea5e9";
    ctx.lineWidth = 1.25 * u;
    for (const g of this.guides) {
      this.outline(g.axis === "x" ? [[g.at, g.from], [g.at, g.to]] : [[g.from, g.at], [g.to, g.at]], false);
      ctx.stroke();
    }

    if (a?.type === "marquee") {
      const b = boundsOf([a.from, a.to]);
      ctx.fillStyle = "rgba(234,88,12,0.12)";
      ctx.strokeStyle = ORANGE;
      ctx.lineWidth = 1.5 * u;
      ctx.fillRect(b.x, b.y, b.width, b.height);
      ctx.strokeRect(b.x, b.y, b.width, b.height);
    }
    if (a?.type === "shape") this.paintShapePreview(s, page, a);
    if (a?.type === "cut") this.paintCut(page, a, u);
    if (a?.type === "draw") this.paintStroke(s, page, a);
    if (s.tool === "draw" && s.ink.mirror) this.paintMirror(page, u);

    if (this.at && !this.space && a?.type !== "pan") {
      const ring = s.tool === "erase" ? (s.eraser.size * unit(page)) / 2 : s.tool === "draw" && a?.type !== "draw" ? (s.ink.size * unit(page) * brushOf(s.ink.brush).size) / 2 : 0;
      if (ring) {
        ctx.beginPath();
        ctx.arc(this.at[0], this.at[1], Math.max(ring, 1.5 * u), 0, Math.PI * 2);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3 * u;
        ctx.stroke();
        ctx.strokeStyle = "#111111";
        ctx.lineWidth = 1.25 * u;
        ctx.stroke();
      }
    }
  }

  private paintSelection(picked: ComicElement[], u: number, bare: boolean) {
    const ctx = this.over;
    ctx.strokeStyle = ORANGE;
    ctx.lineJoin = "miter";
    for (const el of picked) {
      this.outline(outlineOf(el));
      ctx.lineWidth = (el.type === "panel" ? 3 : 1.75) * u;
      ctx.setLineDash(el.locked ? [5 * u, 5 * u] : []);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    if (picked.length > 1) {
      const b = boundsOfAll(picked);
      ctx.lineWidth = 1.25 * u;
      ctx.setLineDash([6 * u, 4 * u]);
      ctx.strokeRect(b.x, b.y, b.width, b.height);
      ctx.setLineDash([]);
    }
    if (bare) return;
    const handles = handlesFor(picked, 1 / u);
    const el = picked[0];
    // The bubble's own tail is the line to its handle, so only aim points get one.
    const spin = handles.find((h) => h.kind === "rotate");
    if (spin) {
      const top = picked.length > 1 ? null : rotate([el.x + el.width / 2, el.y], centerOf(el), el.angle);
      if (top) {
        this.outline([top, spin.at], false);
        ctx.lineWidth = 1.5 * u;
        ctx.stroke();
      }
    }
    for (const h of handles) this.paintHandle(h, u);
  }

  private paintHandle(h: Handle, u: number) {
    const ctx = this.over;
    const [x, y] = h.at;
    const hot = this.hover.handle?.id === h.id;
    ctx.save();
    ctx.translate(x, y);
    ctx.lineWidth = 1.75 * u;
    ctx.strokeStyle = "#111111";
    ctx.fillStyle = hot ? ORANGE : "#ffffff";
    const box = (w: number, hgt: number) => {
      ctx.beginPath();
      ctx.rect((-w / 2) * u, (-hgt / 2) * u, w * u, hgt * u);
      ctx.fill();
      ctx.stroke();
    };
    const dot = (r: number) => {
      ctx.beginPath();
      ctx.arc(0, 0, r * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };
    switch (h.kind) {
      case "box":
        ctx.rotate(h.turn > 0.8 || h.turn < -0.8 ? h.turn : 0);
        box(10, 10);
        break;
      case "side":
      case "edge":
        ctx.rotate(h.turn);
        box(18, 7);
        break;
      case "point":
        dot(5.5);
        break;
      case "joint":
        ctx.fillStyle = hot ? ORANGE : "#fde047";
        dot(5.5);
        break;
      case "tail":
        ctx.fillStyle = hot ? ORANGE : "#fde047";
        dot(7);
        break;
      case "focus":
        ctx.fillStyle = hot ? ORANGE : "#fde047";
        dot(9);
        ctx.beginPath();
        ctx.moveTo(-14 * u, 0);
        ctx.lineTo(14 * u, 0);
        ctx.moveTo(0, -14 * u);
        ctx.lineTo(0, 14 * u);
        ctx.stroke();
        break;
      case "rotate": {
        dot(8);
        ctx.strokeStyle = hot ? "#ffffff" : "#111111";
        ctx.beginPath();
        ctx.arc(0, 0, 3.6 * u, -2.4, 1.6);
        ctx.stroke();
        break;
      }
      case "move": {
        ctx.fillStyle = hot ? "#111111" : ORANGE;
        box(30, 20);
        ctx.strokeStyle = "#ffffff";
        ctx.beginPath();
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          ctx.moveTo(0, 0);
          ctx.lineTo(a * 6.5 * u, b * 6.5 * u);
          ctx.lineTo((a * 4 - b * 2.5) * u, (b * 4 - a * 2.5) * u);
          ctx.moveTo(a * 6.5 * u, b * 6.5 * u);
          ctx.lineTo((a * 4 + b * 2.5) * u, (b * 4 + a * 2.5) * u);
        }
        ctx.stroke();
        break;
      }
    }
    ctx.restore();
  }

  private paintStroke(s: CreatorState, page: Page, a: Extract<Action, { type: "draw" }>) {
    const ctx = this.over;
    const brush = brushOf(s.ink.brush);
    const width = s.ink.size * unit(page);
    ctx.save();
    if (a.panel) {
      this.outline(panelPolygon(a.panel));
      ctx.clip();
    }
    ctx.globalAlpha = brush.opacity / 100;
    const paint = (points: Point[]) => {
      if (a.shape) {
        ctx.strokeStyle = s.ink.color;
        ctx.lineWidth = width * brush.size;
        ctx.lineJoin = ctx.lineCap = "round";
        ctx.stroke(shapePreview(a.shape));
      } else
        paintInk(
          ctx,
          { brush: s.ink.brush, strokeColor: s.ink.color },
          new Path2D(outlinePath(strokeOutline(points, a.pressures, { brush: s.ink.brush, width, variability: brush.variability, simulatePressure: !a.pen, done: false }))),
          (c) => c
        );
    };
    paint(a.points);
    if (s.ink.mirror) {
      const x = mirrorAt(page, a.panel);
      ctx.translate(x * 2, 0);
      ctx.scale(-1, 1);
      paint(a.points);
    }
    ctx.restore();
  }

  private paintMirror(page: Page, u: number) {
    const a = this.action;
    const panel = a?.type === "draw" ? a.panel : (this.at && panelAt(panelsOf(page), this.at)) || null;
    const x = mirrorAt(page, panel);
    const box = panel ?? { y: 0, height: page.height };
    const ctx = this.over;
    ctx.strokeStyle = "#0ea5e9";
    ctx.lineWidth = 1.5 * u;
    ctx.setLineDash([8 * u, 6 * u]);
    this.outline([[x, box.y], [x, box.y + box.height]], false);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  private paintCut(page: Page, a: Extract<Action, { type: "cut" }>, u: number) {
    const ctx = this.over;
    const panel = panelUnder(page, a.from, a.to);
    const halves = panel && cutPanel(panelPolygon(panel), a.from, a.to, gutterFor(page.width, page.height), true);
    if (halves) {
      ctx.save();
      this.outline(panelPolygon(panel));
      ctx.clip();
      ctx.fillStyle = "rgba(17,17,17,0.45)";
      ctx.fillRect(panel.x, panel.y, panel.width, panel.height);
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "#000";
      for (const h of halves) {
        this.outline(h);
        ctx.fill();
      }
      ctx.restore();
      ctx.strokeStyle = ORANGE;
      ctx.lineWidth = 3 * u;
      for (const h of halves) {
        this.outline(h);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = halves ? "#111111" : "#e11d48";
    ctx.lineWidth = 2 * u;
    ctx.setLineDash([9 * u, 6 * u]);
    this.outline([a.from, a.to], false);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  private paintShapePreview(s: CreatorState, page: Page, a: Extract<Action, { type: "shape" }>) {
    const el = this.shapeFrom(s, page, a);
    if (!el) return;
    paintPage(this.over, { ...page, backgroundColor: NONE, elements: [{ ...el, frameId: null }] }, { scale: 1, guides: true, cache: false });
  }

  // -------------------------------------------------------------------------
  // Pointer
  // -------------------------------------------------------------------------

  private screen = (e: { clientX: number; clientY: number }): Point => [e.clientX - this.rect.left, e.clientY - this.rect.top];

  private point = (e: { clientX: number; clientY: number }): Point => {
    const { view } = useCreator.getState();
    const [x, y] = this.screen(e);
    return [view.x + x / view.zoom, view.y + y / view.zoom];
  };

  private down = (e: PointerEvent) => {
    // Buttons and text boxes lying on the stage take their own clicks.
    if ((e.target as HTMLElement).closest("[data-stage-ui]")) return;
    this.rect = this.root.getBoundingClientRect();
    const s = useCreator.getState();
    const page = currentPage();
    if (!page.id) return;
    const touch = e.pointerType === "touch";
    if (e.pointerType === "pen") this.sawPen = true;
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (s.typing) {
      stopTyping();
      if (s.tool === "select") this.lastTap.time = 0;
    }

    this.pointers.set(e.pointerId, this.screen(e));
    try {
      this.root.setPointerCapture(e.pointerId);
    } catch {
      // The pointer may already be gone.
    }
    if (touch && this.pointers.size === 2) return this.startPinch();
    if (this.pointers.size > 1) return;

    const p = this.point(e);
    this.at = p;
    if (e.button === 1 || this.space || s.tool === "hand" || (touch && this.sawPen && ["draw", "erase"].includes(s.tool))) {
      e.preventDefault();
      this.action = { type: "pan", from: this.screen(e), view: s.view };
      return this.cursor();
    }
    if (e.button !== 0) return;
    if (e.pointerType === "mouse") e.preventDefault();

    switch (s.tool) {
      case "select":
        return this.press(e, p);
      case "draw": {
        const panel = panelAt(panelsOf(page), p);
        this.action = { type: "draw", points: [p], pressures: [pressureOf(e)], pen: e.pointerType === "pen", panel, still: p, timer: 0, shape: null };
        this.hold(p);
        return this.draw("over");
      }
      case "erase":
        begin();
        this.action = { type: "erase", last: p, page };
        return this.rub(p);
      case "fill":
        this.action = { type: "fill", from: p };
        return;
      case "cut":
        this.action = { type: "cut", from: p, to: p };
        return;
      case "text":
        // When it's lifted: a second finger may follow, to zoom.
        this.action = { type: "text", from: p };
        return;
      default:
        this.action = { type: "shape", from: this.snapPoint(page, p), to: p };
    }
  };

  /** Pointer down with the selection tool. What it does depends on whether it moves. */
  private press(e: PointerEvent, p: Point) {
    const s = useCreator.getState();
    const page = currentPage();
    const touch = e.pointerType === "touch";
    const picked = selectedOf(page, s.selection);
    const reach = (touch ? 22 : 11) / s.view.zoom;
    const handle = handleAt(picked, s.view.zoom, p, reach);
    if (handle) {
      this.guides = [];
      const lines = handle.kind === "edge" || (picked[0].type === "panel" && handle.kind === "box") ? snapLines(page, new Set([picked[0].id]), null) : null;
      begin();
      if (handle.kind === "move") {
        this.startMove(p, picked, false);
        return this.cursor();
      }
      this.action = { type: "handle", handle, from: p, screen: this.screen(e), touch, still: true, items: picked, lines, over: null };
      if (touch) this.waitForMenu(e, picked[0]);
      return this.cursor();
    }
    const slack = (touch ? 10 : 4) / s.view.zoom;
    const several = e.shiftKey || s.adding;
    const hit = this.under(p, touch, several);
    if (!hit || hit.type === "panel") {
      const grip = gutterAt(panelsOf(page), p, gutterFor(page.width, page.height) + slack);
      if (grip) {
        begin();
        this.action = { type: "gutter", grip, from: p };
        return this.cursor();
      }
    }
    // Something already selected can be dragged even when something else covers it.
    const held = picked.filter((el) => el.type !== "panel" && !el.locked && !isFixed(el) && hitElement(el, p, slack));
    const border = picked.find((el) => el.type === "panel" && !el.locked && nearEdge(el, p, 7 / s.view.zoom));
    let grab: Set<string> | null = null;
    if (held.length || border) grab = new Set(s.selection);
    else if (hit && hit.type !== "panel" && !isFixed(hit)) grab = withGroups(page.elements, [hit.id]);
    this.action = { type: "press", from: p, screen: this.screen(e), hit, grab, shift: several, alt: e.altKey, touch };
    if (hit?.type === "panel" || hit?.frameId) useCreator.setState({ activePanel: hit.type === "panel" ? hit.id : hit.frameId });
    if (touch) this.waitForMenu(e, hit);
  }

  /** What a click here is about. When picking several, panels are added to panels and things to things. */
  private under(p: Point, touch: boolean, several: boolean): ComicElement | null {
    const s = useCreator.getState();
    const page = currentPage();
    const hit = pickAt(page, p, (touch ? 10 : 4) / s.view.zoom);
    const picked = several ? selectedOf(page, s.selection) : [];
    if (!picked.length) return hit;
    if (picked.every((el) => el.type === "panel")) return panelAt(panelsOf(page).filter((el) => !el.locked), p);
    return hit?.type === "panel" ? null : hit;
  }

  /** Holding a finger still opens the menu. */
  private waitForMenu(e: PointerEvent, hit: ComicElement | null) {
    clearTimeout(this.longPress);
    this.longPress = window.setTimeout(() => {
      const a = this.action;
      if (a?.type === "handle" && a.still) cancel();
      else if (a?.type !== "press") return;
      this.action = null;
      const s = useCreator.getState();
      if (hit && !s.selection.includes(hit.id)) select([...withGroups(currentPage().elements, [hit.id])]);
      this.events.menu(this.screen(e));
    }, 550);
  }

  private startMove(from: Point, items: ComicElement[], copy: boolean) {
    const page = useCreator.getState().gesture?.comic.pages.find((q) => q.id === currentPage().id) ?? currentPage();
    const loose = items.filter((el) => !el.locked && !isFixed(el));
    if (!loose.length) {
      cancel();
      this.action = null;
      return;
    }
    let ids = withChildren(page.elements, loose.map((el) => el.id));
    let top = new Set(loose.map((el) => el.id));
    let copies: ComicElement[] | null = null;
    if (copy) {
      const source = page.elements.filter((el) => ids.has(el.id));
      copies = onTop(page, copyElements(source, 0, 0));
      top = new Set(copies.filter((_, i) => top.has(source[i].id)).map((el) => el.id));
      ids = new Set(copies.map((el) => el.id));
      // They have to be on the page before they can be selected.
      const added = copies;
      live((q) => ({ ...q, elements: [...q.elements, ...added] }));
      select([...top]);
    }
    const frames = new Set(loose.map((el) => el.frameId));
    this.action = {
      type: "move",
      from,
      ids,
      top,
      box: boundsOfAll(loose),
      lines: snapLines(page, ids, frames.size === 1 ? [...frames][0] : null),
      copies,
    };
  }

  private move = (e: PointerEvent): void => {
    if ((e.target as HTMLElement).closest("[data-stage-ui]") && !this.action) return;
    if (this.pointers.has(e.pointerId)) this.pointers.set(e.pointerId, this.screen(e));
    const s = useCreator.getState();
    const p = this.point(e);
    this.at = e.pointerType === "touch" ? null : p;
    const a = this.action;
    const keys: Keys = { shift: e.shiftKey, alt: e.altKey };
    if (!a) {
      if (e.pointerType !== "touch" && !this.pointers.size) this.look(p);
      return this.draw("over");
    }

    switch (a.type) {
      case "pinch":
        return this.pinch(a);
      case "pan": {
        if (!this.pointers.has(e.pointerId)) return;
        const [x, y] = this.screen(e);
        const { zoom } = a.view;
        return useCreator.setState({ view: { zoom, x: a.view.x - (x - a.from[0]) / zoom, y: a.view.y - (y - a.from[1]) / zoom } });
      }
      case "press": {
        if (dist(this.screen(e), a.screen) < (a.touch ? 9 : 4)) return;
        clearTimeout(this.longPress);
        const page = currentPage();
        if (a.grab) {
          if (!s.selection.length || ![...a.grab].every((id) => s.selection.includes(id))) select([...a.grab]);
          begin();
          this.startMove(a.from, selectedOf(page, useCreator.getState().selection), a.alt);
          return this.move(e);
        }
        if (a.touch) {
          this.action = { type: "pan", from: a.screen, view: s.view };
          return this.move(e);
        }
        this.action = { type: "marquee", from: a.from, to: p, keep: a.shift ? s.selection : [] };
        return this.draw("over");
      }
      case "move":
        return this.drag(a, p, keys);
      case "handle":
        if (a.still && dist(this.screen(e), a.screen) < (a.touch ? 6 : 2)) return;
        a.still = false;
        clearTimeout(this.longPress);
        return this.pull(a, p, keys);
      case "gutter": {
        const by = (p[0] - a.from[0]) * a.grip.normal[0] + (p[1] - a.from[1]) * a.grip.normal[1];
        const page = s.gesture?.comic.pages.find((q) => q.id === s.pageId);
        const moved = page && moveGutter(panelsOf(page), a.grip, by);
        if (!moved) return;
        this.changing = coversIn(page, new Set(moved.keys()));
        return live((q) => settle(q, q.elements.map((el) => (moved.has(el.id) ? change(el, panelGeometry(moved.get(el.id)!)) : el)), new Set(moved.keys())));
      }
      case "marquee": {
        a.to = p;
        const box = boundsOf([a.from, a.to]);
        const page = currentPage();
        const inside = page.elements.filter((el) => el.type !== "panel" && !el.locked && !isBackdrop(el) && touches(el, box));
        select([...withGroups(page.elements, [...a.keep, ...inside.map((el) => el.id)])]);
        return this.draw("over");
      }
      case "draw": {
        const events = e.getCoalescedEvents?.() ?? [];
        for (const c of events.length ? events : [e]) {
          const q = this.point(c);
          const last = a.points[a.points.length - 1];
          if (dist(q, last) * s.view.zoom < 0.7) continue;
          a.points.push(q);
          a.pressures.push(pressureOf(c));
        }
        if (dist(p, a.still) * s.view.zoom > 5) this.hold(p);
        return this.draw("over");
      }
      case "erase":
        return this.rub(p);
      case "cut":
        a.to = p;
        return this.draw("over");
      case "shape":
        a.to = keys.shift ? square(s.tool, a.from, p) : this.snapPoint(currentPage(), p);
        return this.draw("over");
    }
  };

  private up = (e: PointerEvent) => {
    this.pointers.delete(e.pointerId);
    clearTimeout(this.longPress);
    const a = this.action;
    if (!a) return;
    if (a.type === "pinch") {
      // One finger may stay down after pinching: it does nothing until lifted.
      if (!this.pointers.size) this.action = null;
      return;
    }
    this.action = null;
    this.guides = [];
    this.changing = new Set();
    const p = this.point(e);
    const s = useCreator.getState();
    switch (a.type) {
      case "press":
        this.click(a, e);
        break;
      case "move":
        commit();
        select(s.selection); // it may be in another panel now: new things go there next
        break;
      case "gutter":
        commit();
        break;
      case "handle":
        if (a.still) {
          // Not dragged: a click on the thing it belongs to, or on the next one to pick.
          cancel();
          const shift = e.shiftKey || s.adding;
          const hit = this.under(a.from, a.touch, shift);
          if (hit && (shift || s.selection.includes(hit.id))) this.click({ type: "press", from: a.from, screen: a.screen, hit, grab: null, shift, alt: false, touch: a.touch }, e);
          break;
        }
        this.release(a, p);
        commit();
        break;
      case "marquee":
        break;
      case "draw":
        clearTimeout(a.timer);
        this.finishStroke(a);
        break;
      case "erase":
        commit();
        break;
      case "cut": {
        const page = currentPage();
        const panel = panelUnder(page, a.from, a.to);
        if (dist(a.from, a.to) * s.view.zoom < 12) this.events.notice("Drag a line across a panel to cut it in two.");
        else if (!panel || !cutAt(panel.id, a.from, a.to)) this.events.notice("Drag the line all the way across one panel to cut it.");
        break;
      }
      case "shape": {
        const el = this.shapeFrom(s, currentPage(), a);
        if (el) {
          addElements([el]);
          setTool("select");
          select([el.id]);
        }
        break;
      }
      case "fill": {
        const done = pour(currentPage(), p, s.bucket, 6 / s.view.zoom);
        if ("elements" in done) edit((page) => ({ ...page, elements: done.elements }));
        else if (done.reason) this.events.notice(done.reason);
        break;
      }
      case "text":
        this.write(a.from);
        break;
    }
    if (e.pointerType !== "touch") this.look(p);
    this.cursor();
    this.draw("paper", "over");
  };

  /** Drop whatever is being dragged and put things back. */
  private abort = () => {
    const a = this.action;
    this.pointers.clear();
    clearTimeout(this.longPress);
    if (a?.type === "draw") clearTimeout(a.timer);
    this.action = null;
    this.guides = [];
    this.changing = new Set();
    cancel();
    this.cursor();
    this.draw("paper", "over");
  };

  /** Escape while dragging. Returns false if nothing was going on. */
  escape(): boolean {
    if (!this.action || this.action.type === "press") return false;
    this.abort();
    return true;
  }

  private click(a: Extract<Action, { type: "press" }>, e: PointerEvent) {
    const page = currentPage();
    const s = useCreator.getState();
    const now = performance.now();
    const at = this.screen(e);
    const twice = now - this.lastTap.time < 380 && dist(at, this.lastTap.at) < (a.touch ? 26 : 7);
    this.lastTap = { time: twice ? 0 : now, at };
    if (twice) return this.doubleClick(a.from, a.hit);
    if (!a.hit) {
      // Picking several by touch ends with a tap beside the panels.
      if (!a.shift || (s.adding && !panelAt(panelsOf(page), a.from))) select([]);
      return;
    }
    const group = [...withGroups(page.elements, [a.hit.id])];
    if (a.shift) {
      if (group.length > 1) select(group.every((id) => s.selection.includes(id)) ? s.selection.filter((id) => !group.includes(id)) : [...new Set([...s.selection, ...group])]);
      else toggleSelected(a.hit.id);
    } else select(group);
  }

  private doubleClick(p: Point, hit: ComicElement | null) {
    const page = currentPage();
    if (hit && (hit.type === "balloon" || hit.type === "text")) return startTyping(hit.id);
    if (hit && hit.type !== "panel") return select([hit.id]); // one thing out of a group
    // On a panel: its background, which a single click leaves alone.
    const back = hitsAt(page, p, 0).find((el) => isBackdrop(el) && !el.locked);
    if (back) select([back.id]);
    else if (!hit) this.write(p);
  }

  private async write(p: Point) {
    const page = currentPage();
    const slack = 4 / useCreator.getState().view.zoom;
    const words = hitsAt(page, p, slack).find((el) => el.type === "text" || el.type === "balloon");
    if (words) {
      setTool("select");
      return startTyping(words.id);
    }
    await needFont("comic", "Abc");
    const panel = panelAt(panelsOf(page), p);
    const el = makeText({ page, panel, at: p }, "plain", "Your text");
    addElements([moveBy(el, p[0] - el.x - el.width / 2, p[1] - el.y - el.height / 2)]);
    setTool("select");
    startTyping(el.id);
  }

  // -------------------------------------------------------------------------
  // Dragging
  // -------------------------------------------------------------------------

  private drag(a: Extract<Action, { type: "move" }>, p: Point, keys: Keys) {
    const { zoom } = useCreator.getState().view;
    let dx = p[0] - a.from[0];
    let dy = p[1] - a.from[1];
    // Shift keeps to one direction.
    if (keys.shift) {
      if (Math.abs(dx) > Math.abs(dy)) dy = 0;
      else dx = 0;
    }
    const box = { ...a.box, x: a.box.x + dx, y: a.box.y + dy };
    const snap = keys.alt && !a.copies ? { dx: 0, dy: 0, guides: [] } : snapBox(box, a.lines, 6 / zoom);
    if (!keys.shift || dx) dx += snap.dx;
    if (!keys.shift || dy) dy += snap.dy;
    this.guides = snap.guides;
    live((page) => {
      const all = a.copies ? [...page.elements, ...a.copies] : page.elements;
      const moved = all.map((el) => (a.ids.has(el.id) ? moveBy(el, dx, dy) : el));
      return settle(page, assignFrames(moved, a.top), new Set([...a.ids]));
    });
  }

  private pull(a: Extract<Action, { type: "handle" }>, p: Point, keys: Keys): void {
    const { handle, items } = a;
    const el = items[0];
    const page = currentPage();
    const { zoom } = useCreator.getState().view;
    let next: ComicElement[] = [];
    const [kind, arg] = handle.id.split(":");
    this.guides = [];
    // Keep the pointer's distance to the handle, so nothing jumps at the start.
    const to: Point = [p[0] + handle.at[0] - a.from[0], p[1] + handle.at[1] - a.from[1]];

    if (kind === "rotate") next = turnTo(items, a.from, p, keys);
    else if (kind === "tail" && el.type === "balloon" && el.tail) {
      const who = hitsAt(page, p, 6 / zoom).find((h) => h.id !== el.id && canSpeak(h) && h.type !== "image");
      a.over = who?.id ?? null;
      next = [change(el, { tail: { ...el.tail, tip: toLocal(el, p) }, speaker: null })];
    } else if (kind === "focus" && el.type === "effect") {
      next = [change(el, { focus: [clamp((p[0] - el.x) / el.width, -0.5, 1.5), clamp((p[1] - el.y) / el.height, -0.5, 1.5)] })];
    } else if (kind === "joint" && el.type === "figure") {
      const [x, y] = toLocal(el, to);
      next = [change(el, dragJoint(el, arg as Joint, [el.scale[0] < 0 ? el.width - x : x, y]))];
    } else if (kind === "point" && (el.type === "line" || el.type === "arrow")) {
      const pts = el.points.map((q) => toPage(el, q));
      const i = Number(arg);
      pts[i] = keys.shift ? square("line", pts[i ? i - 1 : 1], to) : to;
      next = [change(el, fromPoints(pts))];
    } else if (el.type === "panel" && (kind === "edge" || kind === "corner")) {
      const at = a.lines && !keys.alt ? this.stick(to, a.lines, 7 / zoom, handle) : to;
      const poly = reshapePanel(el, handle.id, at, keys.alt);
      if (!poly) return;
      next = [change(el, panelGeometry(poly))];
    } else if (items.length > 1) next = resizeMany(items, kind as "nw", to, keys);
    else next = [resizeOne(el, kind as "nw", to, keys)];

    const byId = new Map(next.map((n) => [n.id, n]));
    this.changing = new Set([...byId.keys(), ...(el.type === "panel" ? coversIn(page, new Set([el.id])) : [])]);
    live((q) => settle(q, q.elements.map((x) => byId.get(x.id) ?? x), el.type === "panel" ? new Set([el.id]) : undefined));
  }

  private release(a: Extract<Action, { type: "handle" }>, p: Point) {
    const el = a.items[0];
    if (a.handle.id === "tail" && el.type === "balloon" && a.over) {
      // Let go on someone: the tail stays with them from now on.
      const who = currentPage().elements.find((x) => x.id === a.over);
      if (!who) return;
      const [x, y] = toLocal(who, p);
      live((q) =>
        settle(
          q,
          q.elements.map((e) => (e.id === el.id && e.type === "balloon" && e.tail ? change(e, { tail: { ...e.tail, tip: toLocal(e, p) }, speaker: { elementId: who.id, fixedPoint: [x / who.width, y / who.height], gap: 0 } }) : e))
        )
      );
      return;
    }
    if (el.type !== "panel" && a.handle.kind !== "tail" && a.handle.kind !== "focus") live((q) => ({ ...q, elements: assignFrames(currentPage().elements, new Set(a.items.map((i) => i.id))) }));
  }

  /** Stick a dragged panel edge or corner to nearby lines. */
  private stick(p: Point, lines: SnapLines, reach: number, handle: Handle): Point {
    const out: Point = [...p];
    const flat = handle.kind === "edge" ? Math.abs(Math.sin(handle.turn)) : null;
    const pull = (axis: 0 | 1) => {
      let best = reach;
      for (const l of axis ? lines.y : lines.x)
        if (Math.abs(l.at - p[axis]) < best) {
          best = Math.abs(l.at - p[axis]);
          out[axis] = l.at;
        }
    };
    if (flat === null || flat > 0.98) pull(0);
    if (flat === null || flat < 0.02) pull(1);
    return out;
  }

  /** New panels and shapes start and end on the edges of what's already there. */
  private snapPoint(page: Page, p: Point): Point {
    if (useCreator.getState().tool !== "panel") return p;
    const lines = snapLines(page, new Set(), null);
    for (const panel of panelsOf(page)) {
      lines.x.push({ at: panel.x, box: panel }, { at: panel.x + panel.width, box: panel });
      lines.y.push({ at: panel.y, box: panel }, { at: panel.y + panel.height, box: panel });
    }
    return this.stick(p, lines, 8 / useCreator.getState().view.zoom, { id: "corner:0", at: p, kind: "box", turn: 0 });
  }

  // -------------------------------------------------------------------------
  // Drawing
  // -------------------------------------------------------------------------

  /** Holding still at the end of a line turns it into a clean shape. */
  private hold(p: Point) {
    const a = this.action;
    if (a?.type !== "draw") return;
    clearTimeout(a.timer);
    a.still = p;
    a.shape = null;
    a.timer = window.setTimeout(() => {
      if (this.action !== a || a.points.length < 6) return;
      a.shape = tidyShape(a.points, 24 / useCreator.getState().view.zoom, 0.72);
      if (a.shape) {
        navigator.vibrate?.(12);
        this.draw("over");
      }
    }, HOLD);
  }

  private finishStroke(a: Extract<Action, { type: "draw" }>) {
    const s = useCreator.getState();
    const page = currentPage();
    const brush = brushOf(s.ink.brush);
    const width = s.ink.size * unit(page);
    let points = a.points;
    if (points.length === 1) points = [points[0], [points[0][0] + 0.6, points[0][1] + 0.6]];
    const shape = a.shape ?? (s.ink.tidy ? tidyShape(points, 40 / s.view.zoom) : null);
    let el: ComicElement;
    if (shape) el = this.tidied(shape, s, width * brush.size);
    else {
      const done = steady(points, a.pen ? a.pressures : [], s.ink.steady, s.view.zoom);
      const box = boundsOf(done.points);
      el = create({
        type: "freedraw",
        x: box.x,
        y: box.y,
        width: Math.max(box.width, 1),
        height: Math.max(box.height, 1),
        points: done.points.map(([x, y]): Point => [x - box.x, y - box.y]),
        pressures: done.pressures,
        simulatePressure: !a.pen,
        brush: s.ink.brush,
        strokeOptions: { variability: brush.variability, streamline: s.ink.steady },
        strokeColor: s.ink.color,
        strokeWidth: width,
      });
    }
    el = { ...el, opacity: brush.opacity, frameId: a.panel?.id ?? null } as ComicElement;
    if (!a.panel) el = { ...el, frameId: frameFor(panelsOf(page), el) } as ComicElement;
    const fresh = [el];
    if (s.ink.mirror) {
      const x = mirrorAt(page, a.panel);
      const twin = { ...el, id: newId(), x: x * 2 - el.x - el.width } as ComicElement;
      if ("points" in twin) (twin as FreedrawElement).points = (el as FreedrawElement).points.map(([px, py]): Point => [el.width - px, py]);
      if (twin.angle) twin.angle = -twin.angle;
      fresh.push(twin);
    }
    edit((q) => ({ ...q, elements: place(q, fresh) }), { select: [] });
  }

  private tidied(shape: TidyShape, s: CreatorState, width: number): ComicElement {
    const look = { strokeColor: s.ink.color, strokeWidth: width };
    if (!("box" in shape))
      return create({
        type: shape.kind === "arrow" ? "arrow" : "line",
        ...fromPoints(shape.points),
        polygon: shape.kind === "polygon",
        startArrowhead: null,
        endArrowhead: shape.kind === "arrow" ? "arrow" : null,
        ...look,
      });
    return create({ type: shape.kind, ...shape.box, angle: shape.angle, ...look });
  }

  private rub(p: Point) {
    const a = this.action;
    if (a?.type !== "erase") return;
    const s = useCreator.getState();
    const r = (s.eraser.size * unit(a.page)) / 2;
    const reach = inflate(boundsOf([a.last, p]), r);
    let touched = false;
    const made: ComicElement[] = [];
    const elements = a.page.elements.flatMap((el): ComicElement[] => {
      const drawn = el.type === "freedraw" || ((el.type === "line" || el.type === "arrow" || el.type === "rectangle" || el.type === "ellipse" || el.type === "diamond") && !el.locked);
      if (!drawn || el.locked || !rectsMeet(inflate(visualBounds(el), el.strokeWidth), reach)) return [el];
      if (el.type === "freedraw" && !s.eraser.whole) {
        const half = (el.strokeWidth * brushOf(el.brush).size) / 2;
        const pieces = rubOut(el.points, el.pressures, toLocal(el, a.last), toLocal(el, p), Math.max(r - half * 0.35, r * 0.4));
        if (!pieces) return [el];
        touched = true;
        return pieces.map((piece, i) => {
          const box = boundsOf(piece.points);
          const c = toPage(el, centerOf(box));
          const width = Math.max(box.width, 1);
          const height = Math.max(box.height, 1);
          // A line cut in two becomes two elements, one just above the other.
          const part = i ? { ...el, id: newId(), index: keysAt([...a.page.elements, ...made], el.index, null)[0] } : el;
          if (i) made.push(part);
          return change(part, {
            x: c[0] - width / 2,
            y: c[1] - height / 2,
            width,
            height,
            points: piece.points.map(([x, y]): Point => [x - box.x, y - box.y]),
            pressures: piece.pressures,
          });
        });
      }
      const n = Math.max(1, Math.ceil(dist(a.last, p) / Math.max(r, 1)));
      for (let i = 0; i <= n; i++)
        if (hitElement(el, [lerp(a.last[0], p[0], i / n), lerp(a.last[1], p[1], i / n)], r)) {
          touched = true;
          return [];
        }
      return [el];
    });
    a.last = p;
    if (touched) {
      a.page = { ...a.page, elements };
      const page = a.page;
      live(() => page);
    }
    this.draw("over");
  }

  private shapeFrom(s: CreatorState, page: Page, a: Extract<Action, { type: "shape" }>): ComicElement | null {
    const tool = s.tool;
    if (dist(a.from, a.to) * s.view.zoom < 6) return null;
    const box = boundsOf([a.from, a.to]);
    if (tool === "panel") return box.width * s.view.zoom < 14 || box.height * s.view.zoom < 14 ? null : makePanel(page, [[box.x, box.y], [box.x + box.width, box.y], [box.x + box.width, box.y + box.height], [box.x, box.y + box.height]]);
    const { stroke, fill, width, rough, fillStyle } = s.shape;
    const look = { strokeColor: stroke, backgroundColor: fill, strokeWidth: width * unit(page), roughness: rough ? 1 : 0, fillStyle, seed: 11 };
    const panel = panelAt(panelsOf(page), a.from);
    const frameId = panel?.id ?? null;
    if (tool === "line" || tool === "arrow")
      return create({ type: tool, ...fromPoints([a.from, a.to]), polygon: false, startArrowhead: null, endArrowhead: tool === "arrow" ? "arrow" : null, ...look, backgroundColor: NONE, frameId });
    if (tool === "rectangle" || tool === "ellipse" || tool === "diamond") return create({ type: tool, x: box.x, y: box.y, width: Math.max(box.width, 2), height: Math.max(box.height, 2), ...look, frameId });
    return null;
  }

  // -------------------------------------------------------------------------
  // Looking around
  // -------------------------------------------------------------------------

  private startPinch() {
    const a = this.action;
    if (a?.type === "draw") clearTimeout(a.timer);
    // A second finger means zooming: undo what the first one began.
    if (a && a.type !== "pan") cancel();
    clearTimeout(this.longPress);
    this.guides = [];
    this.changing = new Set();
    const [p, q] = [...this.pointers.values()];
    this.action = { type: "pinch", span: dist(p, q) || 1, middle: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], view: useCreator.getState().view };
    this.draw("paper", "over");
  }

  private pinch(a: Extract<Action, { type: "pinch" }>) {
    const [p, q] = [...this.pointers.values()];
    if (!p || !q) return;
    const zoom = clamp((a.view.zoom * dist(p, q)) / a.span, ZOOM.min, ZOOM.max);
    const now: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    // The page point that was between the fingers stays between them.
    const x = a.view.x + a.middle[0] / a.view.zoom;
    const y = a.view.y + a.middle[1] / a.view.zoom;
    useCreator.setState({ view: { zoom, x: x - now[0] / zoom, y: y - now[1] / zoom } });
  }

  private wheel = (e: WheelEvent) => {
    if ((e.target as HTMLElement).closest("[data-stage-ui]")) return;
    e.preventDefault();
    const { view } = useCreator.getState();
    const line = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 320 : 1;
    if (e.ctrlKey || e.metaKey) {
      // Trackpads send many small steps, mouse wheels a few big ones.
      const by = clamp(-e.deltaY * line, -60, 60);
      return zoomTo(view.zoom * Math.exp(by * 0.0085), this.screen(e));
    }
    const dx = (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * line;
    const dy = (e.shiftKey && !e.deltaX ? 0 : e.deltaY) * line;
    useCreator.setState({ view: { ...view, x: view.x + dx / view.zoom, y: view.y + dy / view.zoom } });
  };

  private look(p: Point) {
    const s = useCreator.getState();
    if (s.tool !== "select" || this.space || s.typing) return this.setHover({ id: null, handle: null, gutter: null });
    const page = currentPage();
    const picked = selectedOf(page, s.selection);
    const handle = handleAt(picked, s.view.zoom, p, 11 / s.view.zoom);
    if (handle) return this.setHover({ id: null, handle, gutter: null });
    const slack = 4 / s.view.zoom;
    const hit = pickAt(page, p, slack);
    const gutter = !hit || hit.type === "panel" ? gutterAt(panelsOf(page), p, gutterFor(page.width, page.height) + slack) : null;
    this.setHover({ id: gutter ? null : (hit?.id ?? null), handle: null, gutter });
  }

  private setHover(next: Hover) {
    const h = this.hover;
    if (h.id === next.id && h.handle?.id === next.handle?.id && !h.gutter === !next.gutter && (!next.gutter || dist(h.gutter!.from, next.gutter.from) < 0.5)) {
      this.hover = next;
      return;
    }
    this.hover = next;
    this.cursor();
    this.draw("over");
  }

  private cursor() {
    const { tool, selection } = useCreator.getState();
    const a = this.action;
    const { handle, gutter, id } = this.hover;
    let c = "default";
    if (a?.type === "pan") c = "grabbing";
    else if (this.space || tool === "hand") c = "grab";
    else if (a?.type === "handle") c = a.handle.kind === "rotate" || a.handle.kind === "tail" || a.handle.kind === "joint" ? "grabbing" : cursorFor(a.handle);
    else if (a?.type === "move") c = "move";
    else if (tool === "erase") c = "none";
    else if (tool === "draw") c = "crosshair";
    else if (tool === "fill") c = BUCKET;
    else if (tool === "text") c = "text";
    else if (tool !== "select") c = "crosshair";
    else if (handle) c = cursorFor(handle);
    else if (gutter || a?.type === "gutter") c = Math.abs((gutter ?? (a as { grip: GutterGrip }).grip).normal[0]) > 0.7 ? "col-resize" : "row-resize";
    else if (id) {
      const el = currentPage().elements.find((e) => e.id === id);
      c = el?.type === "panel" ? "default" : selection.includes(id) ? "move" : "pointer";
    }
    if (this.root.style.cursor !== c) this.root.style.cursor = c;
  }

  // -------------------------------------------------------------------------
  // Menus and dropping
  // -------------------------------------------------------------------------

  private context = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest("[data-stage-ui]")) return;
    e.preventDefault();
    if (this.action) this.abort();
    const s = useCreator.getState();
    if (s.tool !== "select") return;
    const page = currentPage();
    const p = this.point(e);
    const hits = hitsAt(page, p, 4 / s.view.zoom);
    const hit = hits.find((h) => !isBackdrop(h));
    // The menu is for what's selected if that's here. One panel gives way to the things in it.
    const here = hits.some((h) => s.selection.includes(h.id) && (h === hit || h.type !== "panel" || s.selection.length > 1));
    if (!here) select(hit ? [...withGroups(page.elements, [hit.id])] : []);
    this.events.menu(this.screen(e));
  };

  private setDrop(id: string | null) {
    if (this.drop === id) return;
    this.drop = id;
    this.draw("over");
  }

  private dragOver = (e: DragEvent) => {
    const types = e.dataTransfer?.types ?? [];
    if (!types.includes(DRAG_TYPE) && !types.includes("Files")) return;
    e.preventDefault();
    e.dataTransfer!.dropEffect = "copy";
    this.setDrop(panelAt(panelsOf(currentPage()), this.point(e))?.id ?? null);
  };

  private dropped = (e: DragEvent) => {
    const data = e.dataTransfer;
    if (!data) return;
    this.setDrop(null);
    const p = this.point(e);
    const files = [...data.files].filter((f) => f.type.startsWith("image/"));
    const raw = data.getData(DRAG_TYPE);
    if (!files.length && !raw) return;
    e.preventDefault();
    if (useCreator.getState().tool !== "select") setTool("select");
    if (files.length) return void addPhotos(files, p);
    try {
      void addItem(JSON.parse(raw) as LibraryItem, p);
    } catch {
      // Something else was dropped here.
    }
  };
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/** Pen sizes are for a 1200-wide page; other pages scale them. */
const unit = (page: Page) => Math.min(page.width, page.height) / 1200;

export const isTyping = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || (t.tagName === "INPUT" && !["button", "checkbox", "radio", "range", "color", "file"].includes((t as HTMLInputElement).type)));

const mirrorAt = (page: Page, panel: PanelElement | null) => (panel ? panel.x + panel.width / 2 : page.width / 2);

/** Which backdrops change size along with these panels. */
const coversIn = (page: Page, panels: ReadonlySet<string>) => new Set(page.elements.filter((e) => e.frameId && panels.has(e.frameId) && isFixed(e)).map((e) => e.id));

const nearEdge = (panel: ComicElement, p: Point, reach: number) => {
  const poly = outlineOf(panel);
  return poly.some((a, i) => {
    const b = poly[(i + 1) % poly.length];
    const t = clamp(((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (dist(a, b) ** 2 || 1), 0, 1);
    return dist(p, [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]) <= reach;
  });
};

/** In a dragged box: mostly inside it, or a small thing it touches. */
function touches(el: ComicElement, box: Rect): boolean {
  const b = visualBounds(el);
  if (!rectsMeet(b, box)) return false;
  return rectHas(box, centerOf(b)) || (b.x >= box.x && b.y >= box.y && b.x + b.width <= box.x + box.width && b.y + b.height <= box.y + box.height);
}

/** The panel a cut line runs through the most. */
function panelUnder(page: Page, from: Point, to: Point): PanelElement | null {
  const panels = panelsOf(page);
  const count = new Map<PanelElement, number>();
  for (let i = 0; i <= 40; i++) {
    const p = panelAt(panels, [lerp(from[0], to[0], i / 40), lerp(from[1], to[1], i / 40)]);
    if (p) count.set(p, (count.get(p) ?? 0) + 1);
  }
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

/** Line fields from points on the page. */
function fromPoints(points: Point[]): Pick<LinearElement, "x" | "y" | "width" | "height" | "points" | "angle"> {
  const box = boundsOf(points);
  return { x: box.x, y: box.y, width: Math.max(box.width, 1), height: Math.max(box.height, 1), angle: 0, points: points.map(([x, y]): Point => [x - box.x, y - box.y]) };
}

/** With Shift: squares, circles, and lines at 15° steps. */
function square(tool: string, from: Point, to: Point): Point {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  if (tool === "line" || tool === "arrow") {
    const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 12)) * (Math.PI / 12);
    const len = Math.hypot(dx, dy);
    return [from[0] + Math.cos(a) * len, from[1] + Math.sin(a) * len];
  }
  const s = Math.max(Math.abs(dx), Math.abs(dy));
  return [from[0] + Math.sign(dx || 1) * s, from[1] + Math.sign(dy || 1) * s];
}

function shapePreview(shape: TidyShape): Path2D {
  const path = new Path2D();
  if (!("box" in shape)) {
    shape.points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    if (shape.kind === "polygon") path.closePath();
    return path;
  }
  const { box, angle, kind } = shape;
  const c = centerOf(box);
  if (kind === "ellipse") {
    path.ellipse(c[0], c[1], box.width / 2, box.height / 2, angle, 0, Math.PI * 2);
    return path;
  }
  const corners: Point[] =
    kind === "diamond"
      ? [[c[0], box.y], [box.x + box.width, c[1]], [c[0], box.y + box.height], [box.x, c[1]]]
      : [[box.x, box.y], [box.x + box.width, box.y], [box.x + box.width, box.y + box.height], [box.x, box.y + box.height]];
  corners.map((p) => rotate(p, c, angle)).forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  return path;
}

const BUCKET = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2c.8.8 2 .8 2.8 0L19 11Z"/><path d="m5 2 5 5" fill="none"/><path d="M2 13h15" fill="none"/><path fill="#ea580c" d="M22 20a2 2 0 1 1-4 0c0-1.6 1.7-2.4 2-4 .3 1.6 2 2.4 2 4Z"/></svg>')}") 24 24, crosshair`;

