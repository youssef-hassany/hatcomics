// Colours: palettes for the pickers, and small mixing helpers.

export const INK = "#111111";
export const NONE = "transparent";
/** Non-photo blue: the pencil comic artists sketch in, because it doesn't print. */
export const GUIDE_BLUE = "#4aa3df";

export const SKIN = ["#fde3cf", "#fbd7b5", "#f0c29b", "#e8b48c", "#d29b6e", "#c98a5b", "#a86b3c", "#8d5524", "#6b3f1d", "#4a2c17"];
export const HAIR = ["#1d1a1a", "#3b2314", "#5a3519", "#8a4b20", "#b5652b", "#c0392b", "#e0a33a", "#f2d16b", "#9aa0a6", "#e8e8ea", "#5b5f97", "#d6336c"];

/** The main picker: comic-print colours, light to dark. */
export const PALETTE = [
  "#ffffff", "#f4f4f5", "#d4d4d8", "#9ca3af", "#52525b", "#111111",
  "#fde8e8", "#f87171", "#e53935", "#c0392b", "#8e1b1b", "#4a0e0e",
  "#ffedd5", "#fdba74", "#f97316", "#ea580c", "#9a3412", "#5b2410",
  "#fef9c3", "#fde047", "#ffd23f", "#eab308", "#a16207", "#5c3a06",
  "#dcfce7", "#86efac", "#2ecc71", "#16a34a", "#166534", "#0b3b20",
  "#cffafe", "#67e8f9", "#22b8cf", "#0e9aa7", "#155e75", "#083344",
  "#dbeafe", "#93c5fd", "#3b82f6", "#2b59c3", "#1e3a8a", "#0f1f4d",
  "#ede9fe", "#c4b5fd", "#8b5cf6", "#6c5ce7", "#5b21b6", "#2e1065",
  "#fce7f3", "#f9a8d4", "#ec4899", "#d6336c", "#9d174d", "#500724",
];

/** The handful shown first. */
export const QUICK = ["#111111", "#ffffff", "#e53935", "#f97316", "#ffd23f", "#2ecc71", "#22b8cf", "#2b59c3", "#6c5ce7", "#ec4899", "#8e6e53", "#9ca3af"];

export const isNone = (c: string) => !c || c === NONE;

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
/** Only plain hex colours and "transparent" are let in from files and the clipboard. */
export const isColor = (c: unknown): c is string => typeof c === "string" && (c === NONE || HEX.test(c));

export function rgb(hex: string): [number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return Number.isNaN(n) ? [0, 0, 0] : [n >> 16, (n >> 8) & 255, n & 255];
}

export const hex = (r: number, g: number, b: number) =>
  `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("")}`;

/** Blend two hex colours; `t` 0 gives the first, 1 the second. */
export function mix(a: string, b: string, t: number): string {
  if (isNone(a)) return b;
  const x = rgb(a);
  const y = rgb(b);
  return hex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
}

export const darken = (c: string, t: number) => mix(c, "#0b0b1a", t);
export const lighten = (c: string, t: number) => mix(c, "#ffffff", t);

/** 0 black – 1 white, as the eye sees it. */
export function luminance(c: string): number {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/** The skin's shaded tone, for creases and the inside of a hand. */
export const skinShade = (skin: string) => mix(skin, "#a3421f", 0.38);
