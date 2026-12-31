// Random editing against the real store. After every step the comic must still make sense.
import * as st from "@/lib/studio/creator/store";
import { loadArt, CAST, HEAD_CAST, EXPRESSIONS, expressionParts } from "@/lib/studio/creator/art";
import { BALLOONS } from "@/lib/studio/creator/balloons";
import { toClipboard } from "@/lib/studio/creator/clipboard";
import { boundsOfAll, panelsOf, withGroups } from "@/lib/studio/creator/elements";
import { EFFECTS } from "@/lib/studio/creator/effects";
import { toComicFile } from "@/lib/studio/creator/export";
import { POSES } from "@/lib/studio/creator/figure";
import { FONTS, needFont } from "@/lib/studio/creator/fonts";
import { TEXT_STYLES } from "@/lib/studio/creator/lettering";
import { layoutPage } from "@/lib/studio/creator/example";
import { LAYOUTS, panelGeometry } from "@/lib/studio/creator/panels";
import { paintPage } from "@/lib/studio/creator/render";
import { restoreComicFile } from "@/lib/studio/creator/restore";
import { SCENES } from "@/lib/studio/creator/scenes";
import { STARTERS } from "@/lib/studio/creator/starters";
import { reshapePanel, resizeMany, resizeOne, turnTo } from "@/lib/studio/creator/transform";
import { settle } from "@/lib/studio/creator/page-ops";
import type { Comic, ComicElement } from "@/lib/studio/creator/types";

let seed = 1;
const r = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const pick = <T,>(a: readonly T[]): T => a[Math.floor(r() * a.length)];
const at = (p: { width: number; height: number }): [number, number] => [r() * p.width * 1.2 - p.width * 0.1, r() * p.height * 1.2 - p.height * 0.1];
const state = st.useCreator.getState;
const PROPS = ["cat", "bomb", "top-hat", "sailboat"];
const WORDS = ["", "Hi", "What *is* that thing over there by the river?", "يا جماعة *حد* شاف القبعة؟", "one\ntwo\nthree", "Supercalifragilisticexpialidocious!", "*", "a *b* c **d**"];

const ops: Record<string, () => unknown> = {
  add: () => st.addItem(pick<any>([
    { kind: "balloon", id: pick(BALLOONS).id }, { kind: "sound", ...(() => { const s = pick(TEXT_STYLES); return { style: s.id, text: pick([...s.words, ...s.arabic]) }; })() },
    { kind: "scene", id: pick(SCENES).id, time: pick(["day", "sunset", "night"]) }, { kind: "effect", id: pick(EFFECTS).id }, { kind: "prop", id: pick(PROPS) },
    { kind: "character", look: pick([...CAST, ...HEAD_CAST]) }, { kind: "figure", pose: pick(POSES).id, build: pick(["man", "woman", "child"]), outfit: pick(["clothes", "hero", "dress", "mannequin"]) },
    { kind: "mock", build: pick(["man", "woman", "child"]), yaw: r() * 180 - 90, pitch: r() * 40 - 20 }, { kind: "panel", shape: pick(["box", "slant", "burst", "round", "cut"]) },
  ]), r() < 0.4 ? at(st.currentPage()) : undefined),
  starter: () => st.addItem({ kind: "starter", id: pick(STARTERS).id }),
  select: () => st.select(st.currentPage().elements.filter(() => r() < 0.15).map((e) => e.id)),
  selectOne: () => { const e = pick(st.currentPage().elements); if (e) st.select([e.id]); },
  selectAll: st.selectAll,
  toggle: () => { const e = pick(st.currentPage().elements); if (e) st.toggleSelected(e.id); },
  remove: () => r() < 0.5 && st.removeSelected(),
  duplicate: () => st.currentPage().elements.length < 90 && st.duplicateSelected(),
  nudge: () => st.moveSelected(r() * 80 - 40, r() * 80 - 40),
  order: () => st.reorderSelected(pick(["front", "forward", "backward", "back"] as const)),
  flip: () => st.flipSelected(pick([0, 1] as const)),
  group: st.groupSelected, ungroup: st.ungroupSelected,
  align: () => st.alignSelected(pick(["left", "center", "right", "top", "middle", "bottom"] as const)),
  layout: () => st.setLayout(pick(LAYOUTS)),
  halve: () => { const p = pick(panelsOf(st.currentPage())); if (p) st.halve(p, pick(["beside", "stacked"] as const)); },
  cut: () => { const p = pick(panelsOf(st.currentPage())); if (p) { const a = r() * 7; const c = [p.x + p.width * (0.3 + r() * 0.4), p.y + p.height * (0.3 + r() * 0.4)]; st.cutAt(p.id, [c[0] - Math.cos(a) * 3000, c[1] - Math.sin(a) * 3000], [c[0] + Math.cos(a) * 3000, c[1] + Math.sin(a) * 3000]); } },
  join: () => { const p = panelsOf(st.currentPage()); if (p.length > 1) { st.select([pick(p).id, pick(p).id].filter((v, i, a) => a.indexOf(v) === i)); st.joinSelected(); } },
  page: () => state().comic!.pages.length < 6 && st.addPage(r() < 0.2 ? null : pick(LAYOUTS)),
  copyPage: () => state().comic!.pages.length < 6 && st.duplicatePage(pick(state().comic!.pages).id),
  dropPage: () => r() < 0.6 && st.deletePage(pick(state().comic!.pages).id),
  movePage: () => st.movePage(pick(state().comic!.pages).id, pick([-1, 1])),
  goto: () => st.goToPage(pick(state().comic!.pages).id),
  type: () => { const e = pick(st.currentPage().elements.filter((e) => e.type === "balloon" || e.type === "text")); if (!e) return; st.startTyping(e.id); if (state().typing !== e.id) return; const w = pick(WORDS); for (let i = 1; i <= w.length; i += 5) st.typeText(e.id, w.slice(0, i)); st.typeText(e.id, w); st.stopTyping(); },
  direction: () => st.setDirection(pick(["ltr", "rtl"] as const)),
  resize: () => { const items = st.selected().filter((e) => e.type !== "panel" && !e.locked); if (!items.length) return; st.begin(); const h = pick(["nw", "ne", "se", "sw"] as const); for (let i = 0; i < 3; i++) { const to = at(st.currentPage()); st.live((p) => { const next = new Map((items.length === 1 ? [resizeOne(items[0], h, to, { shift: r() < 0.3, alt: r() < 0.3 })] : resizeMany(items, h, to, { shift: false, alt: r() < 0.3 })).map((e) => [e.id, e])); return settle(p, p.elements.map((e) => next.get(e.id) ?? e)); }); } r() < 0.85 ? st.commit() : st.cancel(); },
  turn: () => { const items = st.selected().filter((e) => e.type !== "panel" && !e.locked); if (!items.length) return; st.begin(); const a = at(st.currentPage()), b = at(st.currentPage()); st.live((p) => { const next = new Map(turnTo(items, a, b, { shift: r() < 0.3, alt: false }).map((e) => [e.id, e])); return settle(p, p.elements.map((e) => next.get(e.id) ?? e)); }); st.commit(); },
  shape: () => { const p = pick(panelsOf(st.currentPage())); if (!p) return; const poly = reshapePanel(p, pick(["edge:0", "edge:1", "corner:0", "corner:2"] as const), at(st.currentPage()), r() < 0.5); if (poly) st.update([p.id], () => panelGeometry(poly) as any); },
  props: () => st.updateSelected<any>(() => pick<any>([{ opacity: Math.round(r() * 100) }, { strokeWidth: r() * 10 }, { locked: r() < 0.3 }, { clip: r() < 0.5 }, { guide: r() < 0.5 }])),
  unlock: () => st.update(st.currentPage().elements.map((e) => e.id), (e) => (e.locked ? { locked: false } : null)),
  parts: () => { const e = pick(st.currentPage().elements.filter((e) => e.type === "character")); if (e?.type === "character") st.changeParts([e.id], expressionParts(e.kit, pick(EXPRESSIONS)) as any); },
  paste: async () => { const p = st.currentPage(); if (p.elements.length > 90) return; const ids = withGroups(p.elements, state().selection); if (!ids.size) return; const text = JSON.stringify(await toClipboard(p.elements, ids)); if (r() < 0.5) st.goToPage(pick(state().comic!.pages).id); st.pasteText(text, r() < 0.3 ? at(p) : undefined); },
  undo: () => { for (let i = 0; i < 1 + r() * 4; i++) st.undo(); },
  redo: () => { for (let i = 0; i < 1 + r() * 4; i++) st.redo(); },
};

function badNumber(v: unknown, path = ""): string | null {
  if (typeof v === "number") return Number.isFinite(v) ? null : `${path}=${v}`;
  if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) { const b = badNumber(v[i], `${path}[${i}]`); if (b) return b; } return null; }
  if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) { if (x === undefined) return `${path}.${k} is undefined`; const b = badNumber(x, `${path}.${k}`); if (b) return b; }
  return null;
}

function problems(comic: Comic): string[] {
  const out: string[] = [];
  const s = state();
  const ids = comic.pages.map((p) => p.id);
  if (new Set(ids).size !== ids.length) out.push("two pages share an id");
  if (!ids.includes(s.pageId)) out.push("the open page is gone");
  if (s.gesture) out.push("a gesture was left open");
  if (s.typing) out.push("still typing");
  const every = new Map<string, string>();
  for (const [n, p] of comic.pages.entries()) {
    const here = new Map(p.elements.map((e) => [e.id, e]));
    if (here.size !== p.elements.length) out.push(`page ${n}: two elements share an id`);
    const order = new Set<string>();
    for (const e of p.elements) {
      if (every.has(e.id) && every.get(e.id) !== p.id) out.push(`page ${n}: ${e.type} has the same id as something on another page`);
      every.set(e.id, p.id);
      if (order.has(e.index)) out.push(`page ${n}: ${e.type} shares its place in the order`);
      order.add(e.index);
      if (e.frameId) { const f = here.get(e.frameId); if (!f || f.type !== "panel") out.push(`page ${n}: ${e.type} is in a panel that isn't there`); if (e.type === "panel") out.push("a panel inside a panel"); }
      if (e.type === "balloon" && e.speaker && !here.has(e.speaker.elementId)) out.push(`page ${n}: a bubble's speaker is gone`);
      if (e.width < 0 || e.height < 0) out.push(`page ${n}: ${e.type} is inside out`);
      if (Math.abs(e.x) > 30000 || Math.abs(e.y) > 30000 || e.width > 30000) out.push(`page ${n}: ${e.type} flew away (${Math.round(e.x)}, ${Math.round(e.y)}, ${Math.round(e.width)})`);
      const bad = badNumber(e); if (bad) out.push(`page ${n}: ${e.type} ${bad}`);
    }
  }
  const page = st.currentPage();
  if (s.activePanel && !page.elements.some((e) => e.id === s.activePanel && e.type === "panel")) out.push("the active panel isn't on this page");
  if (s.selection.some((id) => !page.elements.some((e) => e.id === id))) out.push("something selected isn't on this page");
  return out;
}

const plain = (c: Comic) => JSON.stringify(c.pages.map((p) => ({ ...p, elements: [...p.elements].sort((a, b) => (a.id < b.id ? -1 : 1)).map((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !["updated", "version", "versionNonce"].includes(k)).sort(([a], [b]) => (a < b ? -1 : 1)))) })));
const firstDifference = (a: string, b: string) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return `…${a.slice(Math.max(0, i - 120), i + 60)}…  became  …${b.slice(Math.max(0, i - 20), i + 60)}…`; };

export async function run(from: number, rounds: number, steps: number) {
  await Promise.all(["people", "heads", "props-animals", "props-things", "props-vehicles"].map((a) => loadArt(a as any)));
  for (const f of FONTS) await needFont(f.id, "*Ab* بوم");
  const canvas = document.createElement("canvas"); canvas.width = 300; canvas.height = 460; const ctx = canvas.getContext("2d")!;
  const found = new Map<string, string>(); const counts: Record<string, number> = {}; let total = 0, slow = 0, slowest = "";
  const report = (what: string, how: string) => { const key = what.replace(/page \d+: /, "").replace(/\(.*\)/, ""); if (!found.has(key)) found.set(key, `${what}  ← ${how}`); };
  for (let round = 0; round < rounds; round++) {
    seed = from + round * 7919;
    const size = pick([{ width: 1200, height: 1840 }, { width: 1800, height: 600 }, { width: 1000, height: 3000 }]);
    const now = Date.now();
    st.open({ id: "c" + round, title: "Test", direction: pick(["ltr", "rtl"] as const), pages: [layoutPage(size, pick(LAYOUTS))], created: now, updated: now });
    const history: string[] = [];
    for (let i = 0; i < steps; i++) {
      const name = pick(Object.keys(ops)); history.push(name); counts[name] = (counts[name] ?? 0) + 1; total++;
      const how = `seed ${from + round * 7919}, step ${i}: ${history.slice(-4).join(" → ")}`;
      const t = performance.now();
      try { await ops[name](); } catch (e) { report(`crash in ${name}: ${(e as Error).message}`, how + " " + ((e as Error).stack ?? "").split("\n").slice(1, 4).join(" | ")); if (state().gesture) st.cancel(); }
      const ms = performance.now() - t; if (ms > slow) { slow = ms; slowest = `${name} with ${st.currentPage().elements.length} things`; }
      for (const p of problems(state().comic!)) report(p, how);
      if (i % 12 === 0) try { ctx.setTransform(0.25, 0, 0, 0.25, 0, 0); paintPage(ctx, st.currentPage(), { scale: 0.25, guides: true, cache: false }); } catch (e) { report(`painting crashed: ${(e as Error).message}`, how + ((e as Error).stack ?? "").split("\n").slice(1, 4).join(" | ")); }
    }
    // Undo everything, redo everything.
    const end = plain(state().comic!); let n = 0; while (state().past.length) { st.undo(); n++; } for (const p of problems(state().comic!)) report(p, `seed ${from + round * 7919}: after undoing all`);
    while (n--) st.redo();
    const again = plain(state().comic!); if (again !== end) report("undo all, redo all: not the same", `seed ${from + round * 7919}: ${firstDifference(end, again)}`);
    // Save to a file and open it.
    const { file } = restoreComicFile(await (await toComicFile(state().comic!)).text());
    const back = plain({ ...state().comic!, pages: file.pages }); if (back !== end) report("not the same after saving and opening", `seed ${from + round * 7919}: ${firstDifference(end, back)}`);
  }
  return `${total} steps, slowest ${Math.round(slow)}ms (${slowest})\n${found.size ? [...found.values()].join("\n") : "no problems"}`;
}
export const a = () => run(3, 40, 150);
export const b = () => run(900000, 40, 150);
