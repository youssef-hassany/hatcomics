// Comic lettering fonts. Each choice pairs a Latin font with an Arabic one, so
// one bubble can hold both. None are preloaded: a browser downloads a font only
// when a page is lettered with it.
import {
  Baloo_Bhaijaan_2,
  Comic_Neue,
  Creepster,
  Handjet,
  Luckiest_Guy,
  Marhey,
  Noto_Naskh_Arabic,
  Patrick_Hand,
  Permanent_Marker,
  Playpen_Sans_Arabic,
  Rakkas,
  Rubik_Wet_Paint,
  Special_Elite,
} from "next/font/google";
import { body, display } from "@/components/ui/comic/fonts";
import { bodyAr, displayAr } from "@/components/ui/comic/fonts-ar";
import type { FontId } from "./types";

const comicNeue = Comic_Neue({ subsets: ["latin"], weight: "700", style: ["normal", "italic"], preload: false, adjustFontFallback: false });
const marhey = Marhey({ subsets: ["arabic"], weight: ["500", "700"], preload: false, adjustFontFallback: false });
const patrickHand = Patrick_Hand({ subsets: ["latin"], weight: "400", preload: false, adjustFontFallback: false });
const playpen = Playpen_Sans_Arabic({ subsets: ["arabic"], weight: ["500", "800"], preload: false, adjustFontFallback: false });
const luckiest = Luckiest_Guy({ subsets: ["latin"], weight: "400", preload: false, adjustFontFallback: false });
const baloo = Baloo_Bhaijaan_2({ subsets: ["arabic"], weight: "800", preload: false, adjustFontFallback: false });
const marker = Permanent_Marker({ subsets: ["latin"], weight: "400", preload: false, adjustFontFallback: false });
const creepster = Creepster({ subsets: ["latin"], weight: "400", preload: false, adjustFontFallback: false });
const elite = Special_Elite({ subsets: ["latin"], weight: "400", preload: false, adjustFontFallback: false });
const naskh = Noto_Naskh_Arabic({ subsets: ["arabic"], weight: ["500", "700"], preload: false, adjustFontFallback: false });
const handjet = Handjet({ subsets: ["arabic", "latin"], weight: ["500", "800"], preload: false, adjustFontFallback: false });
const wetPaint = Rubik_Wet_Paint({ subsets: ["latin"], weight: "400", preload: false, adjustFontFallback: false });
const rakkas = Rakkas({ subsets: ["arabic"], weight: "400", preload: false, adjustFontFallback: false });

type NextFont = { style: { fontFamily: string } };

/** next/font may add an Arial fallback after the font; it would swallow Arabic letters. */
const family = (font: NextFont) => font.style.fontFamily.split(",")[0].trim();

export type FontChoice = {
  id: FontId;
  label: string;
  latin: string;
  arabic: string;
  /** Weights for plain and *bold* words. The same twice: bold words are inked thicker instead. */
  weight: [plain: number, bold: number];
  /** Room between lines, as a multiple of the size. */
  lineHeight: number;
  /** Lettered in capitals unless asked otherwise. */
  caps: boolean;
  /** Narrow or small letters are set larger, so all fonts look the same size. */
  optical: number;
};

export const FONTS: FontChoice[] = [
  { id: "comic", label: "Comic", latin: family(comicNeue), arabic: family(marhey), weight: [700, 700], lineHeight: 1.12, caps: true, optical: 1 },
  { id: "hand", label: "Handwritten", latin: family(patrickHand), arabic: family(playpen), weight: [400, 800], lineHeight: 1.15, caps: false, optical: 1.14 },
  { id: "loud", label: "Loud", latin: family(display), arabic: family(displayAr), weight: [400, 400], lineHeight: 1.05, caps: true, optical: 1.2 },
  { id: "block", label: "Block", latin: family(luckiest), arabic: family(baloo), weight: [400, 800], lineHeight: 1.08, caps: true, optical: 0.95 },
  { id: "marker", label: "Marker", latin: family(marker), arabic: family(playpen), weight: [400, 800], lineHeight: 1.15, caps: false, optical: 1 },
  { id: "drip", label: "Wet paint", latin: family(wetPaint), arabic: family(rakkas), weight: [400, 400], lineHeight: 1.12, caps: true, optical: 0.95 },
  { id: "scary", label: "Horror", latin: family(creepster), arabic: family(rakkas), weight: [400, 400], lineHeight: 1.12, caps: false, optical: 1.25 },
  { id: "robot", label: "Robot", latin: family(handjet), arabic: family(handjet), weight: [500, 800], lineHeight: 1.05, caps: true, optical: 1.32 },
  { id: "type", label: "Typewriter", latin: family(elite), arabic: family(naskh), weight: [400, 700], lineHeight: 1.2, caps: false, optical: 1 },
  { id: "clean", label: "Clean", latin: family(body), arabic: family(bodyAr), weight: [600, 700], lineHeight: 1.2, caps: false, optical: 1 },
];

const BY_ID = new Map(FONTS.map((f) => [f.id, f]));

export const fontOf = (id: FontId): FontChoice => BY_ID.get(id) ?? FONTS[0];
export const isFontId = (id: unknown): id is FontId => BY_ID.has(id as FontId);

/** CSS `font` shorthand, for the canvas and the text box laid over it. */
export function cssFont(id: FontId, size: number, bold = false, arabic = false): string {
  const f = fontOf(id);
  // Comics lean their bold words; Arabic letters don't lean.
  const lean = bold && id === "comic" && !arabic ? "italic " : "";
  return `${lean}${f.weight[bold ? 1 : 0]} ${size}px ${f.latin}, ${f.arabic}, "Comic Sans MS", sans-serif`;
}

/** Extra line to ink bold words with, as a share of the size, for fonts with one weight. Heavy fonts would clog up with more. */
export const boldInk = (id: FontId) => (fontOf(id).weight[0] !== fontOf(id).weight[1] ? 0 : id === "comic" ? 0.045 : 0.018);

export const cssFamily = (id: FontId) => `${fontOf(id).latin}, ${fontOf(id).arabic}, "Comic Sans MS", sans-serif`;

// ---------------------------------------------------------------------------
// Loading: the canvas doesn't ask for web fonts by itself
// ---------------------------------------------------------------------------

const ARABIC = /[\u0600-\u06ff\u0750-\u077f\ufb50-\ufdff\ufe70-\ufeff]/;
const LATIN = /[\u0021-\u024f]/;

const asked = new Set<string>();
const arrived = new Set<string>();
const listeners = new Set<() => void>();
let generation = 0;

/** Goes up each time a font arrives: text measured before that is out of date. */
export const fontGeneration = () => generation;

/** Called when a font arrives. Returns the way to stop listening. */
export function onFontsLoaded(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

async function load(fontCss: string, sample: string, key: string) {
  try {
    const faces = await document.fonts.load(fontCss, sample);
    if (!faces.length) return;
    arrived.add(key);
    generation++;
    listeners.forEach((fn) => fn());
  } catch {
    asked.delete(key); // offline: try again the next time it's drawn
  }
}

type Face = { css: string; sample: string; key: string };

/** The font files some text is drawn with. */
function facesFor(id: FontId, text: string): Face[] {
  const f = fontOf(id);
  const out: Face[] = [];
  const want = (family: string, weight: number, sample: string, style = "") =>
    out.push({ css: `${style}${weight} 20px ${family}`, sample, key: `${family}:${style}${weight}` });
  const bold = text.includes("*");
  for (const w of new Set(bold ? f.weight : [f.weight[0]])) {
    if (LATIN.test(text)) want(f.latin, w, "Ab1!");
    if (ARABIC.test(text)) want(f.arabic, w, "بوم");
  }
  if (bold && id === "comic" && LATIN.test(text)) want(f.latin, f.weight[1], "Ab1!", "italic ");
  return out;
}

const jobs = new Map<string, Promise<void>>();

/** Start downloading what `text` needs in this font. Resolves when it can be drawn. */
export function needFont(id: FontId, text: string): Promise<unknown> {
  if (typeof document === "undefined" || !document.fonts) return Promise.resolve();
  return Promise.all(
    facesFor(id, text).map(({ css, sample, key }) => {
      if (asked.has(key)) return jobs.get(key);
      asked.add(key);
      const job = load(css, sample, key);
      jobs.set(key, job);
      return job;
    })
  );
}

/** True once this text can be measured with its real letters. */
export const fontReady = (id: FontId, text: string) => facesFor(id, text).every((f) => arrived.has(f.key));

export const hasArabic = (text: string) => ARABIC.test(text);

/** True when the first letter that has a direction is Arabic. */
export function isRtl(text: string): boolean {
  for (const ch of text) {
    if (ARABIC.test(ch)) return true;
    if (/[a-z\u00c0-\u024f]/i.test(ch)) return false;
  }
  return false;
}
