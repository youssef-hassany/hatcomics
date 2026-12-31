// Ready-made panels: a background, people, bubbles and effects already placed.
// Everything in them is an ordinary element, so all of it can be changed.
import { CAST, EXPRESSIONS, expressionParts, HEAD_CAST, loadArt, type Look } from "./art";
import { needFont } from "./fonts";
import { change, moveBy, resizeTo, syncTails, visualBounds } from "./elements";
import { clamp } from "./geometry";
import {
  crowding,
  makeBalloon,
  makeCharacter,
  makeEffect,
  makeFigure,
  makePanel,
  makeProp,
  makeScene,
  makeText,
  place,
  type Spot,
} from "./make";
import type { CharacterElement, ComicElement, Page, PanelElement } from "./types";

export type Starter = {
  id: string;
  label: string;
  hint: string;
  build: (b: Builder) => void;
};

/** Adds things to one panel, one after the other, so each finds its own spot. */
export class Builder {
  constructor(
    public page: Page,
    readonly panel: PanelElement,
    /** Read from the right: everything is placed the other way round. */
    readonly rtl = false,
    readonly arabic = false,
    /** Size of the people, 1 being usual. */
    readonly scale = 1
  ) {}

  /** Sample words in the comic's language. */
  t = (english: string, arabic: string) => (this.arabic ? arabic : english);

  get spot(): Spot {
    return { page: this.page, panel: this.panel, at: [this.panel.x + this.panel.width / 2, this.panel.y + this.panel.height / 2], rtl: this.rtl, scale: this.scale };
  }

  add<E extends ComicElement>(el: E): E {
    this.page = { ...this.page, elements: place(this.page, [el]) };
    return (this.page.elements.find((e) => e.id === el.id) as E | undefined) ?? el;
  }

  edit<E extends ComicElement>(el: E, patch: Partial<Omit<E, "id" | "type">>): E {
    const next = change(el, patch as Parameters<typeof change<E>>[1]);
    this.page = { ...this.page, elements: this.page.elements.map((e) => (e.id === el.id ? next : e)) };
    return next;
  }

  find = <E extends ComicElement>(el: E): E => (this.page.elements.find((e) => e.id === el.id) as E | undefined) ?? el;

  /** Point tails at their speakers again after moving things. */
  tails = () => {
    this.page = { ...this.page, elements: syncTails(this.page.elements) };
  };

  paint = (backgroundColor: string) => {
    this.page = { ...this.page, elements: this.page.elements.map((e) => (e.id === this.panel.id ? change(e, { backgroundColor }) : e)) };
  };

  scene = (...args: Parameters<typeof makeScene> extends [Spot, ...infer R] ? R : never) => this.add(makeScene(this.spot, ...args));
  effect = (id: Parameters<typeof makeEffect>[1], patch: { density?: number; focus?: [number, number]; strokeColor?: string; opacity?: number } = {}) =>
    this.add({ ...makeEffect(this.spot, id), ...patch, ...(patch.focus && this.rtl ? { focus: [1 - patch.focus[0], patch.focus[1]] } : {}) } as ComicElement);
  person = (look: Look, patch: Partial<Pick<Look, "parts" | "colors">> = {}): CharacterElement =>
    this.add(makeCharacter(this.spot, { ...look, parts: { ...look.parts, ...patch.parts }, colors: { ...look.colors, ...patch.colors } }));
  figure = (...args: Parameters<typeof makeFigure> extends [Spot, ...infer R] ? R : never) => this.add(makeFigure(this.spot, ...args));
  prop = (asset: string) => this.add(makeProp(this.spot, asset));
  say = (kind: Parameters<typeof makeBalloon>[1], who: ComicElement | null, text: string) => this.add(makeBalloon(this.spot, kind, who, text));
  sound = (style: string, text: string) => this.add(makeText(this.spot, style, text));

  /** Move something to a place in the panel, by its middle: 0–1 on each axis, from the side reading starts. */
  at = <E extends ComicElement>(el: E, x: number, y: number, scale = 1): E => {
    const width = el.width * scale;
    const height = el.height * scale;
    const p = this.panel;
    const box = { x: p.x + p.width * (this.rtl ? 1 - x : x) - width / 2, y: p.y + p.height * y - height / 2, width, height };
    let next = resizeTo(el, box, true);
    if (el.type === "balloon" || el.type === "text") {
      // Words stay inside the panel.
      const b = visualBounds(next);
      if (b.width < p.width && b.height < p.height) next = moveBy(next, clamp(b.x, p.x, p.x + p.width - b.width) - b.x, clamp(b.y, p.y, p.y + p.height - b.height) - b.y);
    }
    return this.edit(el, next as unknown as Partial<Omit<E, "id" | "type">>);
  };
}

/** Parts for a feeling, by the names in EXPRESSIONS. */
export const feel = (look: Look, id: string) => ({ parts: expressionParts(look.kit, EXPRESSIONS.find((e) => e.id === id) ?? EXPRESSIONS[0]) });
export const cast = (name: string) => CAST.find((c) => c.name === name) ?? CAST[0];
export const portrait = (name: string) => HEAD_CAST.find((c) => c.name === name) ?? HEAD_CAST[0];

export const STARTERS: Starter[] = [
  {
    id: "talk",
    label: "Two people talking",
    hint: "Room, two characters, two bubbles",
    build: (b) => {
      b.scene("room");
      const a = b.person(cast("Laila"), feel(cast("Laila"), "talk"));
      const c = b.person(cast("Omar"));
      b.say("speech", a, b.t("Did you finish the comic?", "خلصت الكوميكس؟"));
      b.say("speech", c, b.t("Almost!", "قربت!"));
    },
  },
  {
    id: "thought",
    label: "Lost in thought",
    hint: "Close-up portrait and a thought cloud",
    build: (b) => {
      b.paint("#dbeafe");
      b.effect("dots", { strokeColor: "#93c5fd", density: 0.6 });
      const who = b.person(portrait("Student"), { parts: { eyes: "2", brows: "11", mouth: "sad05" } });
      b.say("thought", who, b.t("Something isn't right here…", "في حاجة غلط هنا…"));
    },
  },
  {
    id: "impact",
    label: "Punch",
    hint: "Hero, focus lines, POW!",
    build: (b) => {
      b.paint("#ffd23f");
      b.effect("focus", { density: 0.6 });
      const f = b.figure("punch", "man", "hero", { colors: { top: "#2b59c3", bottom: "#2b59c3" } });
      b.at(f, 0.37, 0.56);
      const star = b.add(makeEffect(b.spot, "impact"));
      b.at({ ...star, strokeColor: "#111111", backgroundColor: "#ffffff" }, 0.77, 0.37, 1.35);
      const pow = b.sound("pow", b.t("POW!", "طاااخ!"));
      b.at(pow, 0.78, 0.36);
    },
  },
  {
    id: "place",
    label: "Meanwhile…",
    hint: "City at night with a caption",
    build: (b) => {
      b.scene("city", "night");
      b.say("caption", null, b.t("Meanwhile, across the city…", "في نفس الوقت، في آخر المدينة…"));
    },
  },
  {
    id: "run",
    label: "Running late",
    hint: "Street, speed lines, a runner",
    build: (b) => {
      b.scene("street");
      b.effect("speed", { density: 0.42, strokeColor: "#ffffff" });
      const f = b.figure("run", "woman", "clothes", { colors: { top: "#ec4899", bottom: "#1f2937" } });
      b.at(f, 0.45, 0.56);
      b.say("shout", f, b.t("Wait for me!", "استنوني!"));
    },
  },
  {
    id: "shock",
    label: "Big surprise",
    hint: "Close-up, sunburst, a shout",
    build: (b) => {
      b.effect("burst", { density: 0.55 });
      const who = b.person(portrait("Rebel"), feel(portrait("Rebel"), "shock"));
      b.say("shout", who, b.t("WHAT?!", "إيه؟!"));
    },
  },
  {
    id: "landing",
    label: "Hero landing",
    hint: "Rooftop, smoke, a caption",
    build: (b) => {
      b.scene("rooftop", "sunset");
      const left = b.add(makeEffect(b.spot, "smoke"));
      b.at(left, 0.3, 0.92, 1.1);
      const right = b.add(makeEffect(b.spot, "smoke"));
      b.at(right, 0.74, 0.93, 1.1);
      const f = b.figure("land", "woman", "hero", { colors: { top: "#c0392b", bottom: "#1f2937", cape: "#ffd23f", gloves: "#ffd23f" }, head: { hair: "bob", face: "driven", beard: null, glasses: null } });
      b.at(f, 0.52, 0.66);
      b.say("caption", null, b.t("Just in time.", "في الوقت المناسب."));
    },
  },
  {
    id: "alone",
    label: "Alone in the rain",
    hint: "Night street and an inner voice",
    build: (b) => {
      b.scene("street", "night");
      const f = b.figure("sad", "man", "clothes", { colors: { top: "#c0392b", bottom: "#1f2937" }, head: { hair: "volume", face: "solemn", beard: null, glasses: null } });
      b.at(f, 0.62, 0.6);
      b.effect("rain", { strokeColor: "#bfdbfe", density: 0.6 });
      b.say("inner", null, b.t("Maybe they were right about me.", "يمكن كان عندهم حق."));
    },
  },
  {
    id: "call",
    label: "Phone call",
    hint: "Someone talking on the phone",
    build: (b) => {
      b.paint("#fde68a");
      b.effect("glow", { strokeColor: "#f59e0b", density: 0.45, focus: [0.7, 0.6] });
      const who = b.person(cast("Rana"), { parts: { body: "bust-phone", face: "concerned" } });
      const hello = b.say("speech", who, b.t("Hello? Who is this?", "ألو؟ مين معايا؟"));
      const voice = b.say("electric", null, b.t("Don't open the door!", "ماتفتحيش الباب!"));
      // This one comes out of the phone: beside the first in a wide panel, else under it.
      const { panel } = b;
      if (panel.width > panel.height * 1.7) b.at(voice, 0.82, 0.32);
      else b.at(voice, 0.78, (hello.y + hello.height * 1.12 + voice.height / 2 - panel.y) / panel.height);
      const { x, y, tail } = b.find(voice);
      const phone = [who.x + who.width * (b.rtl ? 0.14 : 0.86), who.y + who.height * 0.6];
      b.edit(b.find(voice), { tail: tail && { ...tail, tip: [phone[0] - x, phone[1] - y] } });
    },
  },
  {
    id: "villain",
    label: "Villain's plan",
    hint: "Gloom, a portrait, a monster bubble",
    build: (b) => {
      b.paint("#7c3aed");
      b.effect("gloom", { density: 0.4 });
      const who = b.person(portrait("Villain"));
      b.say("scary", who, b.t("Soon the city will be mine", "المدينة قريب هتبقى بتاعتي"));
    },
  },
  {
    id: "nile",
    label: "By the Nile",
    hint: "River at sunset, two friends",
    build: (b) => {
      b.scene("nile", "sunset");
      const a = b.person(cast("Nour"));
      const c = b.person(cast("Tarek"), { parts: { face: "calm" } });
      b.say("speech", a, b.t("I never get tired of this view.", "عمري ما أزهق من المنظر ده."));
      b.say("speech", c, b.t("Me neither.", "ولا أنا."));
    },
  },
  {
    id: "end",
    label: "The end",
    hint: "Closing panel",
    build: (b) => {
      b.effect("burst", { density: 0.5 });
      const title = b.sound("title", b.t("THE END", "النهاية"));
      b.at(title, 0.5, 0.5);
    },
  },
];

/** Art files the ready-made panels are drawn with. */
export const loadStarterArt = () => Promise.all([loadArt("people"), loadArt("heads")]);

/** Fill a panel with a ready-made scene. Whatever was in it is replaced. */
export function fillPanel(page: Page, panel: PanelElement, starter: Starter, rtl = false, arabic = false): Page {
  const elements = page.elements.filter((e) => e.frameId !== panel.id);
  let best = page;
  let least = Infinity;
  // Letters are the same size everywhere: in a small panel, people shrink until their bubbles have room.
  for (const scale of [1, 0.87, 0.75, 0.64, 0.55]) {
    const b = new Builder({ ...page, elements }, panel, rtl, arabic, scale);
    starter.build(b);
    b.tails();
    const cost = crowding(b.spot) + (1 - scale) * 1.6;
    if (cost < least) {
      best = b.page;
      least = cost;
    }
    // Nothing smaller can beat this.
    if (least <= (1 - scale) * 1.6 + 0.2) break;
  }
  return best;
}

/** Size of the panel in a preview; the page around it only sets the size of the lettering. */
export const PREVIEW = { width: 640, height: 480 };

/** A page with the starter in one panel at its corner, for the library's previews. */
export function starterPreview(starter: Starter, rtl = false, arabic = false): Page {
  const { width, height } = PREVIEW;
  const page: Page = { id: starter.id, width: 1000, height: 1000, backgroundColor: "#ffffff", elements: [] };
  const panel = { ...makePanel(page, [[3, 3], [width - 3, 3], [width - 3, height - 3], [3, height - 3]]), id: `preview-${starter.id}` };
  return fillPanel({ ...page, elements: [panel] }, panel, starter, rtl, arabic);
}

/** Fetch the fonts these are lettered with. */
export const fontsOf = (elements: readonly ComicElement[]) => Promise.all(elements.map((e) => (e.type === "text" || e.type === "balloon" ? needFont(e.fontFamily, e.text) : null)));

/** The fonts a starter needs. Build it after this, or its bubbles won't fit their words. */
export const starterFonts = (starter: Starter, arabic = false) => fontsOf(starterPreview(starter, false, arabic).elements);
