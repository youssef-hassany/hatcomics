// The comic being made, what's selected, and everything that can be done to it.
import { create } from "zustand";
import { toast } from "sonner";
import { refitCharacter } from "./art";
import { fromClipboard, toClipboard, writeClipboard } from "./clipboard";
import {
  assignFrames,
  boundsOfAll,
  change,
  childrenOf,
  copyElements,
  fitText,
  keepInside,
  moveBy,
  newId,
  onTop,
  panelsOf,
  randomInt,
  removeElements,
  reorder,
  speakerBinding,
  syncTails,
  withChildren,
  withGroups,
  type Move,
} from "./elements";
import { fontReady, hasArabic, needFont } from "./fonts";
import { balloonChoice, isSample } from "./balloons";
import { centerOf, clamp, dist } from "./geometry";
import { buildItem, itemArt, type LibraryItem } from "./library";
import { ACTING, looksOf, makePanel, place, recognise, replaceBalloon, type Spot } from "./make";
import { applyLayout, halvePanel, joinPanels, readingOrder, settle, splitPanel } from "./page-ops";
import { layoutPage } from "./example";
import { panelShape, type Layout } from "./panels";
import { addPicture, readPhoto } from "./pictures";
import { isSmall, keyNames, TOUCH } from "./screen";
import { fillPanel, starterFonts, STARTERS } from "./starters";
import { saveFile } from "./storage";
import { textStyle } from "./lettering";
import type { BalloonElement, BrushId, CharacterElement, Comic, ComicElement, FillStyle, Page, PanelElement, Point } from "./types";

export type ToolId = "select" | "hand" | "draw" | "erase" | "fill" | "text" | "cut" | "line" | "arrow" | "rectangle" | "ellipse" | "diamond" | "panel";
export type DrawerId = "pages" | "starters" | "panels" | "people" | "bubbles" | "sounds" | "scenes" | "props" | "effects" | "photos" | "mocks";
export type SideId = "edit" | "data";

export type InkSettings = { brush: BrushId; color: string; size: number; steady: number; tidy: boolean; mirror: boolean };
export type ShapeSettings = { stroke: string; fill: string; width: number; rough: boolean; fillStyle: FillStyle };
export type View = { x: number; y: number; zoom: number };

type Snapshot = Pick<Comic, "pages" | "title" | "direction"> & { pageId: string; selection: string[] };

type EditOptions = {
  /** Changes with the same key in quick succession are undone together. */
  key?: string;
  select?: string[];
};

export type CreatorState = {
  comic: Comic | null;
  pageId: string;
  selection: string[];
  /** Taps add to what's picked, as Shift does with a mouse. Ends once something is done with it. */
  adding: boolean;
  /** The panel new things go into. */
  activePanel: string | null;
  tool: ToolId;
  drawer: DrawerId | null;
  side: SideId | null;
  /** Text or bubble being typed in. */
  typing: string | null;
  ink: InkSettings;
  shape: ShapeSettings;
  eraser: { whole: boolean; size: number };
  bucket: string;
  /** Sample words in Arabic. Null follows the comic. */
  arabic: boolean | null;
  /** Blue-pencil guides on screen. */
  guides: boolean;
  view: View;
  viewport: { width: number; height: number };
  past: Snapshot[];
  future: Snapshot[];
  gesture: { comic: Comic; selection: string[] } | null;
  /** Goes up on every undo and redo: open menus refresh. */
  rewinds: number;
};

const NEW: CreatorState = {
  comic: null,
  pageId: "",
  selection: [],
  adding: false,
  activePanel: null,
  tool: "select",
  drawer: "starters",
  side: "edit",
  typing: null,
  ink: { brush: "pen", color: "#111111", size: 6, steady: 0.45, tidy: false, mirror: false },
  shape: { stroke: "#111111", fill: "transparent", width: 5, rough: false, fillStyle: "solid" },
  eraser: { whole: false, size: 26 },
  bucket: "#ffd23f",
  arabic: null,
  guides: true,
  view: { x: 0, y: 0, zoom: 1 },
  viewport: { width: 0, height: 0 },
  past: [],
  future: [],
  gesture: null,
  rewinds: 0,
};

export const useCreator = create<CreatorState>(() => NEW);

const get = useCreator.getState;
const set = useCreator.setState;

const HISTORY = 200;
const SAME_EDIT = 1200;
let lastKey = "";
let lastTime = 0;

// ---------------------------------------------------------------------------
// Reading
// ---------------------------------------------------------------------------

const EMPTY: Page = { id: "", width: 1200, height: 1840, backgroundColor: "#ffffff", elements: [] };

export const pageOf = (s: CreatorState): Page => s.comic?.pages.find((p) => p.id === s.pageId) ?? EMPTY;
export const currentPage = () => pageOf(get());

export function selectedOf(page: Page, selection: readonly string[]): ComicElement[] {
  if (!selection.length) return [];
  const ids = new Set(selection);
  return page.elements.filter((e) => ids.has(e.id));
}

export const selected = () => selectedOf(currentPage(), get().selection);

const isRtl = () => get().comic?.direction === "rtl";

const languages = new WeakMap<Comic, boolean>();

/** Should sample words be Arabic? Follows the comic's title and most of its words, unless switched by hand. */
export function inArabic({ arabic, comic }: Pick<CreatorState, "arabic" | "comic">): boolean {
  if (arabic !== null || !comic) return !!arabic;
  let found = languages.get(comic);
  if (found === undefined) {
    let more = 0;
    for (const p of comic.pages) for (const e of p.elements) if (e.type === "text" || (e.type === "balloon" && !isSample(e.balloon, e.text))) more += hasArabic(e.text) ? 1 : -1;
    found = hasArabic(comic.title) || more > 0;
    languages.set(comic, found);
  }
  return found;
}

const snapshot = (s: CreatorState, comic = s.comic!, selection = s.selection): Snapshot => ({ pages: comic.pages, title: comic.title, direction: comic.direction, pageId: s.pageId, selection });

// ---------------------------------------------------------------------------
// Changing
// ---------------------------------------------------------------------------

const withPage = (comic: Comic, page: Page): Comic => ({ ...comic, pages: comic.pages.map((p) => (p.id === page.id ? page : p)), updated: Date.now() });

function remember(s: CreatorState, key?: string): Pick<CreatorState, "past" | "future"> {
  const now = Date.now();
  const same = key !== undefined && key === lastKey && now - lastTime < SAME_EDIT;
  lastKey = key ?? "";
  lastTime = now;
  return same ? { past: s.past, future: [] } : { past: [...s.past, snapshot(s)].slice(-HISTORY), future: [] };
}

/** What to select, with the panel it's in: new things go there next. */
function selecting(page: Page | undefined, wanted: string[]): Partial<CreatorState> {
  const ids = wanted.filter((id) => page?.elements.some((e) => e.id === id));
  const first = page?.elements.find((e) => e.id === ids[0]);
  const panel = first ? (first.type === "panel" ? first.id : first.frameId) : null;
  return { selection: ids, ...(panel ? { activePanel: panel } : {}) };
}

/** Change the comic as a whole: pages, title, direction. */
export function editComic(recipe: (comic: Comic) => Comic, options: EditOptions & { pageId?: string } = {}) {
  stopTyping();
  const s = get();
  if (!s.comic) return;
  const next = recipe(s.comic);
  if (next === s.comic) return;
  const page = next.pages.find((p) => p.id === s.pageId);
  set({
    comic: { ...next, updated: Date.now() },
    ...remember(s, options.key),
    ...(page?.elements.some((e) => e.id === s.activePanel) ? {} : { activePanel: null }),
    ...(options.select ? selecting(page, options.select) : {}),
    ...(options.pageId ? { pageId: options.pageId, activePanel: null, selection: options.select ?? [] } : {}),
  });
}

/** Change the page on screen. */
export function edit(recipe: (page: Page) => Page, options: EditOptions = {}) {
  stopTyping();
  const page = currentPage();
  const next = recipe(page);
  if (next === page) {
    if (options.select) select(options.select);
    return;
  }
  editComic((c) => withPage(c, next), options);
}

const editElements = (recipe: (elements: ComicElement[], page: Page) => ComicElement[], options?: EditOptions) =>
  edit((p) => ({ ...p, elements: recipe(p.elements, p) }), options);

/** A new bubble nobody has moved yet: once it has its words, it may still find a better place. */
let unmoved: string | null = null;

/** Start dragging: nothing goes into the history until `commit`. */
export function begin() {
  const { comic, selection, gesture } = get();
  unmoved = null;
  if (comic && !gesture) set({ gesture: { comic, selection } });
}

/** Show a change while dragging. The recipe always starts from the page as it was at `begin`. */
export function live(recipe: (page: Page) => Page) {
  const { gesture, pageId } = get();
  const page = gesture?.comic.pages.find((p) => p.id === pageId);
  if (!gesture || !page) return;
  const next = recipe(page);
  set({ comic: next === page ? gesture.comic : withPage(gesture.comic, next) });
}

export function commit() {
  const s = get();
  if (!s.gesture) return;
  const { comic, selection } = s.gesture;
  if (comic === s.comic) return set({ gesture: null });
  lastKey = "";
  set({ gesture: null, past: [...s.past, snapshot(s, comic, selection)].slice(-HISTORY), future: [] });
}

export function cancel() {
  const { gesture } = get();
  if (gesture) set({ comic: gesture.comic, selection: gesture.selection, gesture: null });
}

function rewind(from: "past" | "future") {
  const s = get();
  if (s.gesture || !s.comic) return;
  const stack = s[from];
  const to = stack[stack.length - 1];
  if (!to) return;
  lastKey = "";
  const here = snapshot(s);
  const page = to.pages.find((p) => p.id === to.pageId) ?? to.pages[0];
  const alive = new Set(page.elements.map((e) => e.id));
  const still = (ids: string[]) => ids.filter((id) => alive.has(id));
  const selection = page.id === s.pageId ? still(s.selection) : [];
  set({
    comic: { ...s.comic, pages: to.pages, title: to.title, direction: to.direction, updated: Date.now() },
    pageId: page.id,
    // What was deleted, or added again, comes back selected.
    selection: selection.length ? selection : still(to.selection),
    activePanel: s.activePanel && alive.has(s.activePanel) ? s.activePanel : null,
    typing: null,
    rewinds: s.rewinds + 1,
    ...(from === "past" ? { past: stack.slice(0, -1), future: [...s.future, here] } : { future: stack.slice(0, -1), past: [...s.past, here] }),
  });
}

export const undo = () => rewind("past");
export const redo = () => rewind("future");

/** Fonts change the size of words: fit text again once its real letters are here. Not a step to undo. */
export function refitWords() {
  const { comic, gesture, typing } = get();
  if (!comic || gesture) return;
  let touched = false;
  const pages = comic.pages.map((p) => {
    const ids = new Set<string>();
    const elements = p.elements.map((e) => {
      if ((e.type !== "text" && e.type !== "balloon") || e.id === typing || !fontReady(e.fontFamily, e.text)) return e;
      const next = fitText(e);
      if (next !== e) ids.add(e.id);
      return next;
    });
    if (!ids.size) return p;
    touched = true;
    return { ...p, elements: syncTails(elements, ids) };
  });
  if (touched) set({ comic: { ...comic, pages } });
}

// ---------------------------------------------------------------------------
// Opening
// ---------------------------------------------------------------------------

export function open(comic: Comic) {
  const s = get();
  lastKey = "";
  const first = comic.pages[0];
  set({
    ...NEW,
    // Drawing settings are worth keeping from one comic to the next.
    ink: s.ink,
    shape: s.shape,
    eraser: s.eraser,
    bucket: s.bucket,
    viewport: s.viewport,
    comic,
    pageId: first.id,
    activePanel: readingOrder(panelsOf(first), comic.direction === "rtl")[0]?.id ?? null,
  });
}

export const close = () => set({ ...NEW, ink: get().ink, shape: get().shape, eraser: get().eraser, bucket: get().bucket });

// ---------------------------------------------------------------------------
// Selecting
// ---------------------------------------------------------------------------

export const select = (ids: string[]) => set(selecting(currentPage(), ids));

export function toggleSelected(id: string) {
  const { selection } = get();
  select(selection.includes(id) ? selection.filter((i) => i !== id) : [...selection, id]);
}

export function selectAll() {
  const page = currentPage();
  const { activePanel } = get();
  const inPanel = activePanel ? childrenOf(page, activePanel).filter((e) => !e.locked) : [];
  const all = inPanel.length ? inPanel : page.elements.filter((e) => !e.locked && e.type !== "panel");
  set({ selection: all.map((e) => e.id) });
}

export function setTool(tool: ToolId) {
  stopTyping();
  set((s) => ({ tool, selection: tool === "select" ? s.selection : [] }));
}
export const setDrawer = (drawer: DrawerId | null) => set({ drawer });
export const setSide = (side: SideId | null) => set({ side });
export const setInk = (patch: Partial<InkSettings>) => set((s) => ({ ink: { ...s.ink, ...patch } }));
export const setShape = (patch: Partial<ShapeSettings>) => set((s) => ({ shape: { ...s.shape, ...patch } }));
export const setEraser = (patch: Partial<CreatorState["eraser"]>) => set((s) => ({ eraser: { ...s.eraser, ...patch } }));

// ---------------------------------------------------------------------------
// The view
// ---------------------------------------------------------------------------

export const ZOOM = { min: 0.08, max: 8 };

/** The last view made by `fitView` for the whole page: kept fitting when the window changes. */
let fitted: View | null = null;

/** The drawing area changed size: a page that fitted still fits, anything else stays centred. */
export function resizeViewport(viewport: CreatorState["viewport"]) {
  const { view, viewport: old } = get();
  set({ viewport });
  if (!old.width || view === fitted) fitView();
  else set({ view: { ...view, x: view.x + (old.width - viewport.width) / 2 / view.zoom, y: view.y + (old.height - viewport.height) / 2 / view.zoom } });
}

/** Show the whole page, or one thing on it, with some room around. */
export function fitView(box?: { x: number; y: number; width: number; height: number }, room = 28) {
  const { viewport } = get();
  const page = currentPage();
  const b = box ?? { x: 0, y: 0, width: page.width, height: page.height };
  if (!viewport.width || !viewport.height) return;
  // On a phone every bit counts, but the page number floats at the top.
  const phone = isSmall();
  const pad = phone ? 12 : room;
  const top = phone ? 44 : 0;
  const zoom = clamp(Math.min((viewport.width - pad * 2) / b.width, (viewport.height - top - pad * 2) / b.height), ZOOM.min, box ? 3 : 1.6);
  const view = { zoom, x: b.x + b.width / 2 - viewport.width / 2 / zoom, y: b.y + b.height / 2 - (viewport.height + top) / 2 / zoom };
  if (!box) fitted = view;
  set({ view });
}

/** Zoom, keeping the point under the pointer (screen pixels) where it is. */
export function zoomTo(zoom: number, at?: Point) {
  const { view, viewport } = get();
  const [sx, sy] = at ?? [viewport.width / 2, viewport.height / 2];
  const z = clamp(zoom, ZOOM.min, ZOOM.max);
  set({ view: { zoom: z, x: view.x + sx / view.zoom - sx / z, y: view.y + sy / view.zoom - sy / z } });
}

export const viewCenter = (): Point => {
  const { view, viewport } = get();
  return [view.x + viewport.width / 2 / view.zoom, view.y + viewport.height / 2 / view.zoom];
};

// ---------------------------------------------------------------------------
// Adding things
// ---------------------------------------------------------------------------

/** Panel new things go into: the one last worked in, or the one nearest the middle of the screen. */
export function targetPanel(): PanelElement | null {
  const page = currentPage();
  const panels = panelsOf(page);
  const { activePanel } = get();
  const active = panels.find((p) => p.id === activePanel);
  if (active) return active;
  const c = viewCenter();
  return panels.length ? panels.reduce((a, b) => (dist(centerOf(a), c) <= dist(centerOf(b), c) ? a : b)) : null;
}

const everything = () => get().comic?.pages.flatMap((p) => p.elements) ?? [];

/** Returns the ids of what was added. A new background only changes the one already in the panel, and that's the one returned. */
export function addElements(fresh: ComicElement[], options?: EditOptions): string[] {
  stopTyping();
  const elements = place(currentPage(), recognise(everything(), fresh));
  const ids = fresh.flatMap((el) => (elements.find((e) => e.id === el.id) ?? elements.find((e) => e.type === "scene" && e.cover && e.frameId === el.frameId))?.id ?? []);
  edit((p) => ({ ...p, elements }), { select: ids, ...options });
  return ids;
}

const wordsOf = (item: LibraryItem): { font: Parameters<typeof needFont>[0]; text: string } | null => {
  if (item.kind === "balloon") {
    const c = balloonChoice(item.id);
    return { font: c.look?.fontFamily ?? "comic", text: item.text ?? c.sample };
  }
  if (item.kind === "sound") return { font: textStyle(item.style).fontFamily, text: item.text };
  return null;
};

/**
 * Put something from the library on the page. Without a point it finds its own
 * place in the panel being worked on; dropped at a point, it stays there.
 */
export async function addItem(wanted: LibraryItem, at?: Point, options: { select?: boolean } = {}): Promise<string | null> {
  const arabic = inArabic(get());
  const item = wanted.kind === "balloon" && !wanted.text && arabic ? { ...wanted, text: balloonChoice(wanted.id).arabic } : wanted;
  const words = wordsOf(item);
  await itemArt(item);
  const starter = item.kind === "starter" ? STARTERS.find((s) => s.id === item.id) : undefined;
  // Words are measured with their real font; give up waiting on a slow connection.
  const fonts = words ? needFont(words.font, words.text) : starter && starterFonts(starter, arabic);
  if (fonts) await Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))]);
  const page = currentPage();
  if (!page.id) return null;
  const dropped = at ? (panelsOf(page).findLast((p) => at[0] >= p.x && at[0] <= p.x + p.width && at[1] >= p.y && at[1] <= p.y + p.height) ?? null) : undefined;
  const panel = dropped === undefined ? targetPanel() : dropped;
  const spot: Spot = { page, panel, at: at ?? viewCenter(), rtl: isRtl() };

  if (item.kind === "starter") {
    if (!starter) return null;
    if (!panel) {
      toast.info("Add a panel first: ready-made scenes go inside one.");
      return null;
    }
    edit(
      (p) => {
        const filled = fillPanel(p, panel, starter, isRtl(), arabic);
        return { ...filled, elements: recognise(everything(), filled.elements) };
      },
      { select: [panel.id] }
    );
    return panel.id;
  }
  if (item.kind === "panel") {
    const s = Math.min(page.width, page.height) * 0.4;
    const c = at ?? viewCenter();
    const x = clamp(c[0] - s * 0.6, 0, page.width - s * 1.2);
    const y = clamp(c[1] - s * 0.45, 0, page.height - s * 0.9);
    const el = makePanel(page, panelShape(item.shape, { x, y, width: s * 1.2, height: s * 0.9 }));
    addElements([el]);
    return el.id;
  }

  // A bubble belongs to whoever is selected, if they can talk.
  const chosen = selected();
  const speaker = item.kind === "balloon" && chosen.length === 1 && chosen[0].frameId === (panel?.id ?? null) && ["character", "figure", "mock", "drawing"].includes(chosen[0].type) ? chosen[0] : undefined;
  let el = buildItem(item, spot, at ? (speaker ?? null) : speaker);
  if (!el) return null;
  if (at && !(("cover" in el) && el.cover)) {
    el = moveBy(el, at[0] - el.x - el.width / 2, at[1] - el.y - el.height / 2);
    if (el.type === "balloon" && el.speaker) el = syncTails([...page.elements, el]).find((e) => e.id === el!.id)!;
  }
  const [id] = addElements([el], options.select === false ? { select: undefined } : undefined);
  if (!at && el.type === "balloon") unmoved = id;
  return id;
}

/** Add a bubble for this person and start typing in it. */
export async function say(speaker: ComicElement, kind: BalloonElement["balloon"] = "speech") {
  select([speaker.id]);
  const id = await addItem({ kind: "balloon", id: kind });
  if (id) startTyping(id);
}

export async function addPhotos(files: Iterable<File | Blob>, at?: Point) {
  for (const file of files) {
    if (!file.type.startsWith("image/")) continue;
    try {
      const { blob, width, height } = await readPhoto(file);
      const fileId = newId();
      addPicture(fileId, blob);
      saveFile(fileId, blob).catch(() => toast.error("This photo couldn't be saved on this device. Save the comic as a file to keep it."));
      await addItem({ kind: "image", fileId, width, height }, at);
    } catch {
      toast.error("This picture couldn't be read. Try a JPG, PNG or WebP.");
    }
  }
}

// ---------------------------------------------------------------------------
// Changing what's selected
// ---------------------------------------------------------------------------

/** Change some elements, then bring everything that depends on them up to date. */
export function update<E extends ComicElement = ComicElement>(ids: readonly string[], recipe: (el: E) => Partial<E> | ComicElement | null, key?: string) {
  const picked = new Set(ids);
  editElements(
    (elements, page) => {
      const next = elements.map((e) => {
        if (!picked.has(e.id)) return e;
        const patch = recipe(e as E);
        if (!patch) return e;
        const changed = "id" in patch && "version" in patch && (patch as ComicElement).version !== e.version ? (patch as ComicElement) : change(e, patch as Partial<Omit<ComicElement, "id" | "type">>);
        return changed.type === "text" || changed.type === "balloon" ? fitText(changed) : changed;
      });
      return settle(page, next).elements;
    },
    { key: key && `${key}:${ids.join()}` }
  );
}

export const updateSelected = <E extends ComicElement = ComicElement>(recipe: (el: E) => Partial<E> | ComicElement | null, key?: string) => update<E>(get().selection, recipe, key);

export function removeSelected() {
  const { selection } = get();
  const page = currentPage();
  const items = selectedOf(page, selection).filter((e) => !e.locked);
  if (!items.length) return;
  const inside = items.filter((e) => e.type === "panel").reduce((n, p) => n + childrenOf(page, p.id).length, 0);
  editElements((elements) => removeElements(elements, items.map((e) => e.id)), { select: [] });
  if (inside) toast(`Panel deleted with ${inside} ${inside === 1 ? "thing" : "things"} in it.`, { action: { label: "Undo", onClick: undo } });
}

export function duplicateSelected() {
  const page = currentPage();
  const ids = withGroups(page.elements, get().selection);
  const source = page.elements.filter((e) => withChildren(page.elements, ids).has(e.id));
  if (!source.length) return;
  const by = Math.min(page.width, page.height) * 0.025;
  const copies = copyElements(source, by, by).map((e) => {
    // A second background can't sit in the same panel; its copy is a loose picture.
    if ((e.type === "scene" || e.type === "effect") && e.cover && ids.has(source[0].id) && source.length === 1) return { ...e, cover: false };
    return e;
  });
  const top = copies.filter((e) => !e.frameId || !copies.some((p) => p.id === e.frameId));
  editElements((elements, p) => [...elements, ...onTop({ ...p, elements }, copies)], { select: top.map((e) => e.id) });
}

export function moveSelected(dx: number, dy: number) {
  const page = currentPage();
  const items = selectedOf(page, get().selection).filter((e) => !e.locked && !(("cover" in e) && e.cover));
  if (!items.length) return;
  const ids = withChildren(page.elements, items.map((e) => e.id));
  editElements(
    (elements, p) => {
      const moved = elements.map((e) => (ids.has(e.id) ? moveBy(e, dx, dy) : e));
      return settle(p, assignFrames(moved, new Set(items.map((e) => e.id)))).elements;
    },
    { key: "nudge" }
  );
}

export const reorderSelected = (move: Move) => editElements((elements) => reorder(elements, withGroups(elements, get().selection), move), { key: move === "forward" || move === "backward" ? `order-${move}` : undefined });

/** Mirror the selection. Several things swap sides around their middle. */
export function flipSelected(axis: 0 | 1) {
  const items = selected().filter((e) => !e.locked);
  if (!items.length) return;
  const box = boundsOfAll(items);
  update(
    items.map((e) => e.id),
    (el) => {
      const patch: Record<string, unknown> = {};
      const c = centerOf(el);
      const m = centerOf(box);
      if (items.length > 1) patch[axis ? "y" : "x"] = m[axis] * 2 - c[axis] - (axis ? el.height : el.width) / 2;
      if (el.angle) patch.angle = -el.angle;
      if ("scale" in el) patch.scale = axis ? [el.scale[0], -el.scale[1]] : [-el.scale[0], el.scale[1]];
      else if ("points" in el) patch.points = el.points.map(([x, y]) => (axis ? [x, el.height - y] : [el.width - x, y]));
      else if (el.type === "balloon" && el.tail && !el.speaker) patch.tail = { ...el.tail, tip: axis ? [el.tail.tip[0], el.height - el.tail.tip[1]] : [el.width - el.tail.tip[0], el.tail.tip[1]], bend: -el.tail.bend };
      else if (el.type === "effect") patch.focus = axis ? [el.focus[0], 1 - el.focus[1]] : [1 - el.focus[0], el.focus[1]];
      return patch as Partial<ComicElement>;
    }
  );
  // A mirrored person's mouth moved: aim their bubbles again.
  const flipped = new Set(items.map((e) => e.id));
  const { comic } = get();
  if (!comic) return;
  const page = currentPage();
  const elements = page.elements.map((e) => {
    if (e.type !== "balloon" || !e.speaker || !flipped.has(e.speaker.elementId) || e.speaker.gap === 0) return e;
    const who = page.elements.find((x) => x.id === e.speaker!.elementId);
    return who ? { ...e, speaker: { ...e.speaker, ...speakerBinding(who) } } : e;
  });
  set({ comic: withPage(comic, { ...page, elements: syncTails(elements) }) });
}

export function groupSelected() {
  const items = selected().filter((e) => e.type !== "panel");
  if (items.length < 2) return;
  const g = newId();
  update(items.map((e) => e.id), (el) => ({ groupIds: [...el.groupIds, g] }));
}

export function ungroupSelected() {
  update(get().selection, (el) => (el.groupIds.length ? { groupIds: el.groupIds.slice(0, -1) } : null));
}

export type Align = "left" | "center" | "right" | "top" | "middle" | "bottom";

/** Line things up with each other, or one thing with its panel. */
export function alignSelected(how: Align) {
  const page = currentPage();
  const items = selected().filter((e) => !e.locked);
  if (!items.length) return;
  const home = items.length === 1 ? (panelsOf(page).find((p) => p.id === items[0].frameId) ?? { x: 0, y: 0, width: page.width, height: page.height }) : boundsOfAll(items);
  update(items.map((e) => e.id), (el) => {
    const b = boundsOfAll([el]);
    const dx = how === "left" ? home.x - b.x : how === "right" ? home.x + home.width - b.x - b.width : how === "center" ? home.x + home.width / 2 - b.x - b.width / 2 : 0;
    const dy = how === "top" ? home.y - b.y : how === "bottom" ? home.y + home.height - b.y - b.height : how === "middle" ? home.y + home.height / 2 - b.y - b.height / 2 : 0;
    return { x: el.x + dx, y: el.y + dy };
  });
}

/** Put edited data back: same ids are changed, new ones added, missing ones removed. */
export function replaceElements(before: readonly string[], next: ComicElement[]) {
  edit(
    (page) => {
      const mine = new Set(before);
      const taken = new Set(page.elements.flatMap((e) => (mine.has(e.id) ? [] : [e.id])));
      const list = next.map((e) => (taken.has(e.id) ? { ...e, id: newId() } : e));
      const byId = new Map(list.map((e) => [e.id, e]));
      const kept = removeElements(page.elements, before.filter((id) => !byId.has(id))).map((e) => {
        const to = mine.has(e.id) ? byId.get(e.id) : undefined;
        byId.delete(e.id);
        return to ? { ...to, version: e.version + 1, versionNonce: randomInt(), updated: Date.now() } : e;
      });
      return settle(page, [...kept, ...byId.values()]);
    },
    { select: next.map((e) => e.id) }
  );
}

/** New hair, clothes, face…: the head stays where it is. */
export const changeParts = (ids: readonly string[], parts: Record<string, string | null>, colors?: CharacterElement["colors"]) =>
  update<CharacterElement>(ids, (el) => {
    if (el.type !== "character") return null;
    const next = { ...el.parts, ...parts };
    return { parts: next, ...(colors && { colors }), ...refitCharacter(el, next) };
  });

/** Every copy of this person in the comic gets the same clothes, hair and colours. */
export function updateCast(el: CharacterElement) {
  let count = 0;
  editComic((comic) => ({
    ...comic,
    pages: comic.pages.map((p) => ({
      ...p,
      elements: p.elements.map((e) => {
        if (e.type !== "character" || e.castId !== el.castId || e.kit !== el.kit || looksOf(e) === looksOf(el)) return e;
        count++;
        // Poses and expressions are what differs between panels, so those stay.
        const parts = { ...el.parts, ...Object.fromEntries(ACTING[el.kit].map((k) => [k, e.parts[k] ?? null])) };
        return change(e, { parts, colors: { ...el.colors }, ...refitCharacter(e, parts) });
      }),
    })),
  }));
  return count;
}

// ---------------------------------------------------------------------------
// Typing
// ---------------------------------------------------------------------------

/** Start typing in a bubble or text; the words that were there can be undone. */
export function startTyping(id: string) {
  const el = currentPage().elements.find((e) => e.id === id);
  if (!el || el.locked || (el.type !== "balloon" && el.type !== "text")) return;
  stopTyping();
  const fresh = unmoved === id;
  begin();
  if (fresh) unmoved = id;
  set({ typing: id, selection: [id] });
}

/** Put these words in a bubble or text, which grows to fit without leaving its panel. */
function letter(id: string, text: string, done: boolean) {
  live((p) => {
    const was = p.elements.find((e) => e.id === id);
    if (was?.type !== "balloon" && was?.type !== "text") return p;
    const patch = { text, ...(was.type === "text" ? { originalText: text } : {}) } as Partial<Omit<ComicElement, "id" | "type">>;
    let el = fitText(change<ComicElement>(was, patch), !done);
    const panel = p.elements.find((e): e is PanelElement => e.id === was.frameId && e.type === "panel") ?? null;
    if (panel) el = keepInside(panel, was, el, Math.min(p.width, p.height) * 0.012);
    if (done && unmoved === id && el.type === "balloon") el = replaceBalloon({ page: p, panel, at: centerOf(el), rtl: isRtl() }, el);
    return { ...p, elements: syncTails(p.elements.map((e) => (e.id === id ? el : e)), new Set([id])) };
  });
}

export function typeText(id: string, text: string) {
  const el = currentPage().elements.find((e) => e.id === id);
  if (!get().gesture || (el?.type !== "balloon" && el?.type !== "text")) return;
  void needFont(el.fontFamily, text);
  letter(id, text, false);
}

/** Finish typing. Empty text is removed; an empty bubble keeps its shape. */
export function stopTyping() {
  const { typing } = get();
  if (!typing) return;
  const el = currentPage().elements.find((e) => e.id === typing);
  if (el?.type === "text" && !el.text.trim()) live((p) => ({ ...p, elements: p.elements.filter((e) => e.id !== typing) }));
  else if ((el?.type === "text" || el?.type === "balloon") && get().comic !== get().gesture?.comic) letter(typing, el.text, true);
  commit();
  const alive = currentPage().elements.some((e) => e.id === typing);
  set({ typing: null, selection: alive ? [typing] : [] });
}

// ---------------------------------------------------------------------------
// Copy and paste
// ---------------------------------------------------------------------------

/** What was copied here last, and whether the browser let it onto the clipboard. */
let copied: { text: string; shared: boolean } | null = null;
/** Something copied that only this tab has. */
export const keptCopy = () => (copied && !copied.shared ? copied.text : null);

export async function copySelected(cut = false) {
  const page = currentPage();
  const ids = withGroups(page.elements, get().selection);
  if (!ids.size) return;
  const text = toClipboard(page.elements, ids).then((c) => JSON.stringify(c));
  const shared = writeClipboard(text).then(
    () => true,
    () => false
  );
  if (cut) removeSelected();
  copied = { text: await text, shared: await shared };
}

export function pasteText(text: string, at?: Point): boolean {
  const found = fromClipboard(text);
  if (!found) {
    const words = text.trim().slice(0, 1000);
    if (!words) return false;
    void addItem({ kind: "balloon", id: "speech", text: words }, at);
    return true;
  }
  for (const [id, blob] of found.files) {
    addPicture(id, blob);
    void saveFile(id, blob).catch(() => {});
  }
  const page = currentPage();
  let { elements } = found;
  const hasPanels = elements.some((e) => e.type === "panel");
  const box = boundsOfAll(elements);
  const inside = box.x > -box.width / 2 && box.y > -box.height / 2 && box.x + box.width / 2 < page.width && box.y + box.height / 2 < page.height;
  const target = at ?? (hasPanels || inside ? null : centerOf(targetPanel() ?? { x: 0, y: 0, width: page.width, height: page.height }));
  const step = Math.min(page.width, page.height) * 0.025;
  const dx = target ? target[0] - box.x - box.width / 2 : step;
  const dy = target ? target[1] - box.y - box.height / 2 : step;
  elements = elements.map((e) => ({ ...e, x: e.x + dx, y: e.y + dy }));
  const ids = elements.map((e) => e.id);
  edit(
    (p) => {
      const added = [...p.elements, ...onTop(p, elements)];
      return settle(p, assignFrames(added, new Set(ids)));
    },
    { select: elements.filter((e) => !e.frameId || !ids.includes(e.frameId)).map((e) => e.id) }
  );
  return true;
}

/** Paste from a button or menu, where there is no paste event to read. */
export async function paste(at?: Point) {
  const kept = keptCopy();
  if (kept) return void pasteText(kept, at);
  try {
    for (const item of await navigator.clipboard.read()) {
      const type = item.types.find((t) => t.startsWith("image/"));
      if (type) return void (await addPhotos([await item.getType(type)], at));
      if (item.types.includes("text/plain") && pasteText(await (await item.getType("text/plain")).text(), at)) return;
    }
    toast("There’s nothing to paste yet.", { id: "stage" });
  } catch {
    // Not allowed to read the clipboard: use what was copied here.
    if (copied) pasteText(copied.text, at);
    else toast(`The browser didn’t allow that.${TOUCH ? "" : ` Press ${keyNames("Ctrl V")} instead.`}`, { id: "stage" });
  }
}

// ---------------------------------------------------------------------------
// Panels
// ---------------------------------------------------------------------------

export function setLayout(layout: Layout) {
  const { comic, pageId } = get();
  if (!comic) return;
  const { page, extra, moved } = applyLayout(currentPage(), layout, isRtl());
  editComic((c) => ({
    ...c,
    pages: c.pages.flatMap((p) => (p.id === pageId ? (extra ? [page, extra] : [page]) : [p])),
  }));
  set({ selection: [], activePanel: readingOrder(panelsOf(page), isRtl())[0]?.id ?? null });
  if (moved) toast(`${moved} filled ${moved === 1 ? "panel" : "panels"} didn't fit and moved to a new page.`, { action: { label: "Undo", onClick: undo } });
}

export function cutAt(panelId: string, from: Point, to: Point): boolean {
  const cut = splitPanel(currentPage(), panelId, from, to);
  if (!cut) return false;
  edit((p) => ({ ...p, elements: cut.elements }), { select: [] });
  set({ activePanel: cut.panels[1] });
  return true;
}

export function halve(panel: PanelElement, dir: "beside" | "stacked") {
  const cut = halvePanel(currentPage(), panel, dir);
  if (cut) edit((p) => ({ ...p, elements: cut.elements }), { select: [cut.panels[0]] });
}

export function joinSelected() {
  const joined = joinPanels(currentPage(), get().selection, isRtl());
  if (!joined) return void toast("That would cover another panel. Pick that one too, or panels that sit side by side.", { id: "stage" });
  edit((p) => ({ ...p, elements: joined.elements }), { select: [joined.panel] });
}

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------

export function goToPage(id: string) {
  const { comic, pageId } = get();
  const page = comic?.pages.find((p) => p.id === id);
  if (!page || id === pageId) return;
  stopTyping();
  set({ pageId: id, selection: [], activePanel: readingOrder(panelsOf(page), comic?.direction === "rtl")[0]?.id ?? null });
}

export function addPage(layout: Layout | null, after = get().pageId) {
  const page = currentPage();
  const fresh = layoutPage(page, layout, isRtl(), page.backgroundColor);
  editComic((c) => {
    const at = c.pages.findIndex((p) => p.id === after);
    return { ...c, pages: [...c.pages.slice(0, at + 1), fresh, ...c.pages.slice(at + 1)] };
  }, { pageId: fresh.id });
  set({ activePanel: readingOrder(panelsOf(fresh), isRtl())[0]?.id ?? null });
}

export function duplicatePage(id: string) {
  editComicPages(id, (page) => {
    const copy: Page = { ...page, id: newId(), elements: copyElements(page.elements, 0, 0) };
    return { pages: [page, copy], show: copy.id };
  });
}

function editComicPages(id: string, recipe: (page: Page) => { pages: Page[]; show: string }) {
  const page = get().comic?.pages.find((p) => p.id === id);
  if (!page) return;
  const { pages, show } = recipe(page);
  editComic((c) => ({ ...c, pages: c.pages.flatMap((p) => (p.id === id ? pages : [p])) }), { pageId: show });
}

export function deletePage(id: string) {
  const { comic, pageId } = get();
  if (!comic) return;
  const at = comic.pages.findIndex((p) => p.id === id);
  if (at < 0) return;
  if (comic.pages.length === 1) {
    const blank = layoutPage(comic.pages[0], null, isRtl());
    editComic((c) => ({ ...c, pages: [blank] }), { pageId: blank.id });
  } else {
    const next = comic.pages[at + 1] ?? comic.pages[at - 1];
    editComic((c) => ({ ...c, pages: c.pages.filter((p) => p.id !== id) }), pageId === id ? { pageId: next.id } : {});
  }
  toast("Page deleted.", { action: { label: "Undo", onClick: undo } });
}

export function movePage(id: string, by: number) {
  editComic((c) => {
    const at = c.pages.findIndex((p) => p.id === id);
    const to = clamp(at + by, 0, c.pages.length - 1);
    if (at < 0 || to === at) return c;
    const pages = [...c.pages];
    pages.splice(to, 0, ...pages.splice(at, 1));
    return { ...c, pages };
  });
}

export const setTitle = (title: string) => editComic((c) => (c.title === title ? c : { ...c, title: title.slice(0, 120) }), { key: "title" });
export const setDirection = (direction: Comic["direction"]) => editComic((c) => (c.direction === direction ? c : { ...c, direction }));
