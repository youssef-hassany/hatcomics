// Lettering: breaking text into lines that sit well in a bubble, and painting
// it, plain or as a sound effect (outline, 3D block, bends).

import { boldInk, cssFont, fontGeneration, hasArabic, isRtl } from "./fonts";
import { clamp } from "./geometry";
import type { FontId, TextAlign, TextElement } from "./types";

export type TextStyle = {
  fontFamily: FontId;
  fontSize: number;
  lineHeight: number;
  caps: boolean;
  /** Measure the stars as letters, the way the text looks while it's being typed. */
  raw?: boolean;
};

type Part = { text: string; bold: boolean };
type Word = { parts: Part[]; width: number };
export type Line = { runs: (Part & { width: number })[]; width: number };
export type TextBlock = { lines: Line[]; width: number; height: number; rtl: boolean };

let measurer: CanvasRenderingContext2D | null = null;
const measureCtx = () => (measurer ??= document.createElement("canvas").getContext("2d")!);

const widths = new Map<string, number>();
let measuredWith = -1;

function measure(text: string, style: TextStyle, bold: boolean): number {
  // Measured before the font arrived? Forget it.
  if (measuredWith !== fontGeneration()) {
    widths.clear();
    measuredWith = fontGeneration();
  }
  // Letters scale evenly, so one size is measured and the rest worked out.
  const key = `${style.fontFamily}|${bold ? 1 : 0}|${text}`;
  let w = widths.get(key);
  if (w === undefined) {
    const ctx = measureCtx();
    ctx.font = cssFont(style.fontFamily, 100, bold, hasArabic(text));
    w = ctx.measureText(text).width / 100 + (bold ? boldInk(style.fontFamily) * 0.6 : 0);
    if (widths.size > 4000) widths.clear();
    widths.set(key, w);
  }
  return w * style.fontSize;
}

/** Split into words, remembering which letters are between *stars*. */
function parseWords(text: string, style: TextStyle): Word[][] {
  const source = style.caps ? text.toLocaleUpperCase("en") : text;
  // Only pairs of stars mean bold; a lone star stays a star.
  const stars = (source.match(/\*/g) ?? []).length;
  let left = style.raw ? 0 : stars - (stars % 2);
  let bold = false;
  const rows: Word[][] = [[]];
  let word: Part[] = [];
  const endWord = () => {
    if (word.length)
      rows[rows.length - 1].push({ parts: word, width: word.reduce((sum, p) => sum + measure(p.text, style, p.bold), 0) });
    word = [];
  };
  for (const ch of source) {
    if (ch === "*" && left > 0) {
      bold = !bold;
      left--;
    } else if (ch === "\n") {
      endWord();
      rows.push([]);
    } else if (/\s/.test(ch)) endWord();
    else {
      const last = word[word.length - 1];
      if (last && last.bold === bold) last.text += ch;
      else word.push({ text: ch, bold });
    }
  }
  endWord();
  return rows;
}

/** Break a word that is wider than the line. */
function chop(word: Word, max: number, style: TextStyle): Word[] {
  const out: Word[] = [];
  let part = "";
  const bold = word.parts[0].bold;
  for (const ch of word.parts.map((p) => p.text).join("")) {
    if (part && measure(part + ch, style, bold) > max) {
      out.push({ parts: [{ text: part, bold }], width: measure(part, style, bold) });
      part = "";
    }
    part += ch;
  }
  if (part) out.push({ parts: [{ text: part, bold }], width: measure(part, style, bold) });
  return out;
}

function toLine(words: Word[], style: TextStyle): Line {
  const runs: Part[] = [];
  words.forEach((w, i) =>
    w.parts.forEach((p, j) => {
      const text = i && !j ? ` ${p.text}` : p.text;
      const last = runs[runs.length - 1];
      if (last && last.bold === p.bold) last.text += text;
      else runs.push({ text, bold: p.bold });
    })
  );
  const measured = runs.map((r) => ({ ...r, width: measure(r.text, style, r.bold) }));
  return { runs: measured, width: measured.reduce((sum, r) => sum + r.width, 0) };
}

/** Fill lines word by word. `room(i)` is how wide line i may be. */
function fill(rows: Word[][], style: TextStyle, room: (line: number) => number): Line[] {
  const space = measure(" ", style, false);
  const lines: Line[] = [];
  for (const row of rows) {
    let current: Word[] = [];
    let width = 0;
    const flush = () => {
      lines.push(toLine(current, style));
      current = [];
      width = 0;
    };
    for (const word of row) {
      const max = room(lines.length);
      for (const w of word.width > max && max > style.fontSize ? chop(word, max, style) : [word]) {
        if (current.length && width + space + w.width > room(lines.length) + 0.5) flush();
        width += (current.length ? space : 0) + w.width;
        current.push(w);
      }
    }
    flush();
  }
  return lines;
}

const block = (lines: Line[], text: string, style: TextStyle): TextBlock => ({
  lines,
  width: Math.max(0, ...lines.map((l) => l.width)),
  height: lines.length * style.fontSize * style.lineHeight,
  rtl: isRtl(text),
});

/** Text as typed, or wrapped to a width. */
export function layoutText(text: string, style: TextStyle, maxWidth = Infinity): TextBlock {
  return block(fill(parseWords(text, style), style, () => maxWidth), text, style);
}

/**
 * Lines that make a block of a pleasing shape: letterers aim for lines that are
 * about even, not one long line or a tall thin stack. `ratio` is width / height.
 */
export function balanceText(text: string, style: TextStyle, ratio: number): TextBlock {
  const rows = parseWords(text, style);
  const words = rows.flat();
  if (words.length < 2) return block(fill(rows, style, () => Infinity), text, style);
  const longest = Math.max(...words.map((w) => w.width));
  const full = Math.max(...fill(rows, style, () => Infinity).map((l) => l.width));
  const lh = style.fontSize * style.lineHeight;
  let best: Line[] | null = null;
  let bestScore = Infinity;
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const max = longest + ((full - longest) * i) / steps;
    const lines = fill(rows, style, () => max);
    const width = Math.max(...lines.map((l) => l.width));
    const shape = width / (lines.length * lh);
    // Uneven lines look messy; a single short word on the last line most of all.
    const uneven = lines.reduce((sum, l) => sum + (1 - l.width / width), 0) / lines.length;
    const orphan = lines.length > 1 && lines[lines.length - 1].width < width * 0.34 ? 0.35 : 0;
    const score = Math.abs(Math.log(shape / ratio)) + uneven * 0.9 + orphan;
    if (score < bestScore) {
      bestScore = score;
      best = lines;
    }
  }
  return block(best!, text, style);
}

/**
 * Wrap inside a shape: `roomAt(y0, y1)` is the width free between two heights,
 * measured from the shape's middle. Gives the short-long-short lines of a round
 * bubble. Returns `null` when the text can't fit in `height`.
 */
export function layoutInShape(
  text: string,
  style: TextStyle,
  height: number,
  roomAt: (y0: number, y1: number) => number
): TextBlock | null {
  const rows = parseWords(text, style);
  const lh = style.fontSize * style.lineHeight;
  const most = Math.max(1, Math.floor(height / lh));
  for (let n = rows.length; n <= most; n++) {
    const top = (-n * lh) / 2;
    let tooNarrow = false;
    const lines = fill(rows, style, (i) => {
      const w = roomAt(top + i * lh, top + (i + 1) * lh);
      if (i < n && w < style.fontSize * 1.2) tooNarrow = true;
      return Math.max(w, style.fontSize);
    });
    if (lines.length <= n && !tooNarrow) return block(lines, text, style);
  }
  return null;
}

// ---------------------------------------------------------------------------
// Painting
// ---------------------------------------------------------------------------

type Draw = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number, bold: boolean) => void;

/** How far under the middle of the line letters stand, as a share of their size. Capitals have no tails to make room for. */
export const baselineShift = (style: Pick<TextStyle, "caps">, rtl: boolean) => (rtl ? 0.26 : style.caps ? 0.33 : 0.29);

const baselineOf = (style: TextStyle, rtl: boolean) => style.fontSize * (style.lineHeight / 2 + baselineShift(style, rtl));

function eachRun(
  ctx: CanvasRenderingContext2D,
  text: TextBlock,
  style: TextStyle,
  align: TextAlign,
  x: number,
  y: number,
  width: number,
  draw: Draw
) {
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.direction = text.rtl ? "rtl" : "ltr";
  const lh = style.fontSize * style.lineHeight;
  const base = baselineOf(style, text.rtl);
  text.lines.forEach((line, i) => {
    const slack = width - line.width;
    const left = x + (align === "left" ? 0 : align === "right" ? slack : slack / 2);
    let at = text.rtl ? left + line.width : left;
    for (const run of line.runs) {
      if (text.rtl) at -= run.width;
      ctx.font = cssFont(style.fontFamily, style.fontSize, run.bold, hasArabic(run.text));
      draw(ctx, run.text, at, y + i * lh + base, run.bold);
      if (!text.rtl) at += run.width;
    }
  });
}

/** Plain lettering, for bubbles and captions. `width` is the box the lines align in. */
export function paintText(
  ctx: CanvasRenderingContext2D,
  text: TextBlock,
  style: TextStyle,
  align: TextAlign,
  x: number,
  y: number,
  width: number,
  color: string
) {
  ctx.fillStyle = ctx.strokeStyle = color;
  ctx.lineJoin = "round";
  ctx.lineWidth = boldInk(style.fontFamily) * style.fontSize;
  const thicken = ctx.lineWidth > 0 && boldInk(style.fontFamily) > 0;
  eachRun(ctx, text, style, align, x, y, width, (c, t, px, py, bold) => {
    c.fillText(t, px, py);
    if (bold && thicken) c.strokeText(t, px, py);
  });
}

// ---------------------------------------------------------------------------
// Sound effects
// ---------------------------------------------------------------------------

/** Space the outline, halo and 3D block need around the letters. */
export function effectPadding(el: Pick<TextElement, "effect" | "fontSize">) {
  const e = el.effect;
  if (!e) return { left: 0, top: 0, right: 0, bottom: 0 };
  const line = e.outline + e.halo + 2;
  // Leaning letters stick out sideways past the width the browser reports.
  const lean = el.fontSize * 0.08;
  return { left: line + e.depth + lean * 0.5, top: line, right: line + lean, bottom: line + e.depth };
}

/** How each column of letters is moved and stretched, for a bend of 0–1. */
function warpAt(warp: string, bend: number, t: number): { shift: number; scale: number } {
  const c = 2 * t - 1;
  switch (warp) {
    case "rise":
      return { shift: -c * 0.45 * bend, scale: 1 };
    case "arc":
      return { shift: (c * c - 0.5) * 0.7 * bend, scale: 1 };
    case "bulge":
      return { shift: 0, scale: 1 - bend * 0.62 * c * c };
    case "wave":
      return { shift: Math.sin(t * Math.PI * 2) * 0.22 * bend, scale: 1 };
    case "shrink":
      return { shift: 0, scale: 1 - bend * 0.68 * t };
    case "grow":
      return { shift: 0, scale: 1 - bend * 0.68 * (1 - t) };
    default:
      return { shift: 0, scale: 1 };
  }
}

/** Extra height a bend needs, as a share of the lettering's height. */
export const warpRoom = (warp: string, bend: number) =>
  warp === "rise" ? 0.9 * bend : warp === "arc" ? 0.7 * bend : warp === "wave" ? 0.44 * bend : 0;

const styleOf = (el: TextElement & { raw?: boolean }): TextStyle => el;

/** The wrapped text of an element, without its effect. */
export function textBlockOf(el: TextElement & { raw?: boolean }): TextBlock {
  if (el.autoResize) return layoutText(el.text, styleOf(el));
  const pad = effectPadding(el);
  return layoutText(el.text, styleOf(el), Math.max(el.fontSize, el.width - pad.left - pad.right));
}

/** The box a text element needs. */
export function textSize(el: TextElement & { raw?: boolean }): { width: number; height: number } {
  const text = textBlockOf(el);
  const pad = effectPadding(el);
  const height = text.height + pad.top + pad.bottom;
  const room = el.effect ? warpRoom(el.effect.warp, el.effect.bend) : 0;
  return {
    width: el.autoResize ? Math.max(text.width, el.fontSize * 0.4) + pad.left + pad.right : el.width,
    height: height * (1 + room),
  };
}

function paintFlat(ctx: CanvasRenderingContext2D, el: TextElement, text: TextBlock) {
  const pad = effectPadding(el);
  const width = el.width - pad.left - pad.right;
  const e = el.effect;
  const run = (draw: Draw) => eachRun(ctx, text, styleOf(el), el.textAlign, pad.left, pad.top, width, draw);
  if (e) {
    ctx.lineJoin = "round";
    ctx.miterLimit = 2;
    const edge = (e.outline + e.halo) * 2;
    if (e.depth > 0) {
      // A solid block behind the letters: the letters again and again, stepping down-left.
      const steps = Math.max(2, Math.ceil(e.depth / 1.5));
      ctx.strokeStyle = e.halo ? e.haloColor : e.outlineColor;
      ctx.fillStyle = e.depthColor;
      for (const pass of ["edge", "body"] as const)
        for (let i = steps; i >= 1; i--) {
          const by = (e.depth * i) / steps;
          run((c, t, x, y) => {
            if (pass === "edge") {
              c.lineWidth = Math.max(edge, 2);
              c.strokeText(t, x - by, y + by);
            } else c.fillText(t, x - by, y + by);
          });
          if (pass === "body" && e.outline)
            run((c, t, x, y) => {
              c.save();
              c.lineWidth = e.outline * 2;
              c.strokeStyle = e.depthColor;
              c.strokeText(t, x - by, y + by);
              c.restore();
            });
        }
    }
    if (e.halo > 0)
      run((c, t, x, y) => {
        c.lineWidth = edge;
        c.strokeStyle = e.haloColor;
        c.strokeText(t, x, y);
      });
    if (e.outline > 0)
      run((c, t, x, y) => {
        c.lineWidth = e.outline * 2;
        c.strokeStyle = e.outlineColor;
        c.strokeText(t, x, y);
      });
  }
  if (e?.gradient) {
    const g = ctx.createLinearGradient(0, pad.top + text.height * 0.12, 0, pad.top + text.height * 0.9);
    g.addColorStop(0, el.strokeColor);
    g.addColorStop(0.45, el.strokeColor);
    g.addColorStop(1, e.gradient);
    ctx.fillStyle = g;
  } else ctx.fillStyle = el.strokeColor;
  run((c, t, x, y) => c.fillText(t, x, y));
}

/**
 * Paint a text element with its corner at 0,0. `scale` is how many device
 * pixels one page unit takes, so bent letters are drawn sharp.
 */
export function paintLettering(ctx: CanvasRenderingContext2D, el: TextElement, scale: number) {
  const text = textBlockOf(el);
  const e = el.effect;
  if (!e || e.warp === "none" || !e.bend) return paintFlat(ctx, el, text);

  // Bent letters: draw them flat, then copy them over in thin strips.
  const pad = effectPadding(el);
  const flat = text.height + pad.top + pad.bottom;
  const k = clamp(scale, 0.5, 4000 / Math.max(el.width, flat, 1));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(el.width * k));
  canvas.height = Math.max(1, Math.ceil(flat * k));
  const c = canvas.getContext("2d")!;
  c.scale(k, k);
  paintFlat(c, el, text);
  const strip = Math.max(1, Math.round(canvas.width / 900));
  const middle = el.height / 2;
  for (let x = 0; x < canvas.width; x += strip) {
    const { shift, scale: s } = warpAt(e.warp, e.bend, (x + strip / 2) / canvas.width);
    const h = flat * s;
    const w = Math.min(strip, canvas.width - x);
    // Half a pixel of overlap hides the seams between strips.
    ctx.drawImage(canvas, x, 0, w, canvas.height, x / k, middle + shift * flat - h / 2, w / k + 0.6 / k, h);
  }
}

/** One-line text used on buttons and lists, without the stars. */
export const plainText = (text: string) => text.replace(/\*/g, "").replace(/\s+/g, " ").trim();
