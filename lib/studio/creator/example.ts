// The example comic: two pages made only of things from the library, so people
// can take it apart and see how it was put together.
import { loadArt } from "./art";
import { newId, onTop } from "./elements";
import { makeEffect, makePanel, recognise } from "./make";
import { gutterFor, layoutPolygons, LAYOUTS, panelArea, type Layout } from "./panels";
import { Builder, cast, fontsOf } from "./starters";
import type { Comic, ComicElement, Page, PanelElement } from "./types";

const SIZE = { width: 1200, height: 1840 };

/** A blank page divided into panels. */
export function layoutPage({ width, height }: { width: number; height: number }, layout: Layout | null, rtl = false, paper = "#ffffff"): Page {
  const page: Page = { id: newId(), width, height, backgroundColor: paper, elements: [] };
  if (!layout) return page;
  const polygons = layoutPolygons(layout, panelArea(width, height), gutterFor(width, height), rtl);
  return { ...page, elements: onTop(page, polygons.map((p) => makePanel(page, p))) };
}

const ZACK = cast("Zack");
const HEAD = { hair: "pomp", beard: null, glasses: null };
const CLOTHES = { skin: "#fbd7b5", hair: "#b5652b", top: "#1e3a8a", bottom: "#1f2937", shoes: "#f4f4f5" };

function build(page: Page, panels: ((b: Builder) => void)[]): Page {
  const ids = page.elements.map((e) => e.id);
  return panels.reduce((p, fn, i) => {
    const b = new Builder(p, p.elements.find((e) => e.id === ids[i]) as PanelElement, false);
    fn(b);
    b.tails();
    return b.page;
  }, page);
}

export async function exampleComic(): Promise<Comic> {
  await Promise.all([loadArt("people"), loadArt("heads"), loadArt("props-animals"), loadArt("props-things"), loadArt("props-vehicles")]);
  // Bubbles are sized and placed by their words, so those need their real fonts first.
  await Promise.race([Promise.all(pages().map((p) => fontsOf(p.elements))), new Promise((r) => setTimeout(r, 3000))]);
  const now = Date.now();
  return { id: newId(), title: "The missing hat", direction: "ltr", pages: pages(), created: now, updated: now };
}

function pages(): Page[] {
  const zack = (face: string): typeof ZACK => ({ ...ZACK, parts: { ...ZACK.parts, body: "bust-suit", face, glasses: null } });

  const one = build(layoutPage(SIZE, LAYOUTS.find((l) => l.id === "story")!), [
    (b) => {
      b.scene("nile", "sunset");
      const title = b.sound("title", "The missing hat");
      b.at(title, 0.5, 0.3, 1);
      b.say("caption", null, "Cairo, just before sunset.");
    },
    (b) => {
      b.effect("burst", { density: 0.55 });
      const who = b.person(zack("awe"));
      b.at(who, 0.42, 0.66, 1.05);
      b.say("shout", b.find(who), "My *hat!*");
    },
    (b) => {
      b.scene("room");
      const a = b.person({ ...cast("Laila"), ...{ parts: { ...cast("Laila").parts, face: "explaining" } } });
      const z = b.person(zack("concerned"));
      b.say("speech", a, "Okay, calm down. Where did you *last* have it?");
      b.say("speech", z, "Upstairs… on the roof!");
    },
    (b) => {
      b.scene("street", "sunset");
      b.effect("speed", { density: 0.4, strokeColor: "#fff3d6" });
      const run = b.figure("run", "man", "clothes", { colors: CLOTHES, head: { ...HEAD, face: "driven" } });
      b.at(run, 0.5, 0.62);
      const whoosh = b.sound("whoosh", "Whoosh!");
      b.at(whoosh, 0.5, 0.16, 1);
    },
    (b) => {
      b.scene("rooftop", "sunset");
      const z = b.figure("walk", "man", "clothes", { colors: CLOTHES, head: { ...HEAD, face: "suspicious" } });
      b.at(z, 0.24, 0.6);
      b.say("thought", b.find(z), "Something moved behind that box…");
    },
  ]);

  /** The cat, wearing the hat. */
  const captain = (b: Builder, x: number, y: number, scale: number) => {
    const cat = b.at(b.prop("cat"), x, y, scale);
    const hat = b.prop("top-hat");
    const k = (cat.width * 0.42) / hat.width;
    b.edit(hat, { x: cat.x + cat.width * 0.02, y: cat.y - hat.height * k * 0.74, width: hat.width * k, height: hat.height * k, angle: -0.16 } as Partial<Omit<ComicElement, "id" | "type">>);
    return cat;
  };

  const finale: Layout = { id: "finale", label: "Finale", cut: { dir: "h", at: 0.58, b: { dir: "v", at: 0.5, to: 0.42 } } };
  const two = build(layoutPage(SIZE, finale), [
    (b) => {
      b.effect("burst", { density: 0.6, focus: [0.5, 0.6] });
      const cat = captain(b, 0.54, 0.66, 1.35);
      const shine = b.add(makeEffect(b.spot, "sparkle"));
      b.at(shine, 0.8, 0.42, 1.2);
      const tada = b.sound("boom", "Ta-da!");
      b.at(tada, 0.5, 0.15, 1);
      const meow = b.say("speech", b.find(cat), "Meow.");
      b.at(meow, 0.17, 0.44);
    },
    (b) => {
      b.paint("#fde68a");
      b.effect("glow", { strokeColor: "#f59e0b", density: 0.45 });
      const who = b.person(zack("smile"));
      b.say("speech", who, "Keep it. It looks better on *you.*");
    },
    (b) => {
      b.scene("nile", "night");
      const boat = b.prop("sailboat");
      b.at(boat, 0.6, 0.56, 1.25);
      captain(b, 0.5, 0.62, 0.34);
      b.say("inner", null, "And that's how the cat became *captain.*");
      const end = b.sound("title", "The end");
      b.at(end, 0.5, 0.88, 0.7);
    },
  ]);

  // The same man all along.
  const all = recognise([], [...one.elements, ...two.elements]);
  return [
    { ...one, elements: all.slice(0, one.elements.length) },
    { ...two, elements: all.slice(one.elements.length) },
  ];
}
