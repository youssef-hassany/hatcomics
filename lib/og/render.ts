import "server-only";
import path from "node:path";
import { readFile } from "node:fs/promises";
import sharp, { type OverlayOptions } from "sharp";
import { SITE_URL } from "@/lib/seo";

/*
 * Share-card (Open Graph) images, drawn with sharp. Text goes through Pango,
 * which shapes and orders Arabic correctly (next/og's Satori does not).
 */

const W = 1200;
const H = 630;
const FONT_DIR = path.join(process.cwd(), "lib/og/fonts");
const PUBLIC_DIR = path.join(process.cwd(), "public");

const INK = "#101014";
const ORANGE = "#ea580c";
export const YELLOW = "#fde047";

const FONTS = {
  display: { family: "Bangers", file: "Bangers-Regular.ttf" },
  bold: { family: "IBM Plex Sans Arabic Bold", file: "IBMPlexSansArabic-Bold.ttf" },
  regular: { family: "IBM Plex Sans Arabic", file: "IBMPlexSansArabic-Regular.ttf" },
} as const;
type FontKey = keyof typeof FONTS;

const RTL_CHAR = /[֐-ࣿיִ-﷿ﹰ-﻿]/;
const LTR_CHAR = /[A-Za-zÀ-ɏ]/;

/** Direction of the first strong character, like the browser's dir="auto". */
export const isRtl = (text: string) => {
  for (const ch of text) {
    if (RTL_CHAR.test(ch)) return true;
    if (LTR_CHAR.test(ch)) return false;
  }
  return false;
};

const escapeMarkup = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Emoji need a colour font the server may not have; drop them from images.
export const clean = (s: string) =>
  s
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "")
    .replace(/[^\S\n]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim();

type TextImage = { data: Buffer; width: number; height: number };

export async function renderText(
  text: string,
  opts: { font: FontKey; size: number; width: number; color: string; lineHeight?: number },
): Promise<TextImage> {
  const font = FONTS[opts.font];
  const { data, info } = await sharp({
    text: {
      // line_height: IBM Plex Sans Arabic has tall line metrics; tighten it.
      text: `<span foreground="${opts.color}" line_height="${opts.lineHeight ?? 1}">${escapeMarkup(text)}</span>`,
      font: `${font.family} ${opts.size}`,
      fontfile: path.join(FONT_DIR, font.file),
      width: opts.width,
      dpi: 72, // 1pt = 1px
      rgba: true,
      wrap: "word",
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

/**
 * Render text that must fit `maxHeight`: try each size, then cut words
 * from the end (adding "…") until it fits.
 */
export async function fitText(
  raw: string,
  opts: { font: FontKey; sizes: number[]; width: number; maxHeight: number; color: string; lineHeight?: number },
): Promise<TextImage | null> {
  const text = clean(raw);
  if (!text) return null;

  for (const size of opts.sizes) {
    const img = await renderText(text, { ...opts, size });
    if (img.height <= opts.maxHeight) return img;
  }

  const size = opts.sizes[opts.sizes.length - 1];
  let words = text.split(" ");
  // Rough first cut so we don't re-render dozens of times for long text.
  const lineHeight = size * 1.45 * (opts.lineHeight ?? 1);
  const lines = Math.max(1, Math.floor(opts.maxHeight / lineHeight));
  const charsPerLine = opts.width / (size * 0.52);
  let budget = Math.floor(lines * charsPerLine);
  while (words.join(" ").length > budget && words.length > 1) words.pop();

  for (let i = 0; i < 12 && words.length > 0; i++) {
    const img = await renderText(`${words.join(" ").replace(/[\s,.;:،-]+$/, "")}…`, { ...opts, size });
    if (img.height <= opts.maxHeight) return img;
    budget = Math.max(1, Math.floor(words.length * 0.85));
    words = words.slice(0, Math.min(words.length - 1, budget));
  }
  return null;
}

// ---------- images ----------

/** Load a cover from a URL or a /public path. Null when it can't be read. */
export async function loadImage(src: string | null | undefined): Promise<Buffer | null> {
  if (!src) return null;
  try {
    if (src.startsWith("/")) return await readFile(path.join(PUBLIC_DIR, src));
    const url = new URL(src, SITE_URL);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(5000),
      headers: { "User-Agent": "HatComicsCardRenderer/1.0 (+https://hat-comics.com)" },
    });
    if (!res.ok) return null;
    const len = Number(res.headers.get("content-length") || 0);
    if (len > 15 * 1024 * 1024) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch {
    return null;
  }
}

/**
 * A comic panel: image cropped to w×h, thick border, hard orange shadow,
 * optionally tilted. Returns the panel and how much it grew on each side.
 */
export async function panel(
  image: Buffer,
  {
    w,
    h,
    border = 8,
    shadow = 14,
    rotate = 0,
    borderColor = "#f4f4f5",
    fit = "cover",
    background = "#ffffff",
  }: {
    w: number;
    h: number;
    border?: number;
    shadow?: number;
    rotate?: number;
    borderColor?: string;
    fit?: "cover" | "contain";
    background?: string;
  },
) {
  const inner = await sharp(image)
    .resize(w, h, { fit, position: "top", background })
    .flatten({ background })
    .extend({ top: border, bottom: border, left: border, right: border, background: borderColor })
    .png()
    .toBuffer();

  const pw = w + border * 2;
  const ph = h + border * 2;
  let out = await sharp({
    create: { width: pw + shadow, height: ph + shadow, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([
      { input: { create: { width: pw, height: ph, channels: 4, background: ORANGE } }, left: shadow, top: shadow },
      { input: inner, left: 0, top: 0 },
    ])
    .png()
    .toBuffer();

  if (rotate) {
    out = await sharp(out)
      .rotate(rotate, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer();
  }
  const meta = await sharp(out).metadata();
  return { data: out, width: meta.width!, height: meta.height! };
}

// ---------- svg pieces ----------

const halftone = (dot: string, opacity = 1, w = W, h = H) => `
  <defs>
    <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <circle cx="11" cy="11" r="3.2" fill="${dot}" />
    </pattern>
    <linearGradient id="fade" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="white" stop-opacity="${opacity}" />
      <stop offset="0.6" stop-color="white" stop-opacity="0" />
    </linearGradient>
    <mask id="m"><rect width="${w}" height="${h}" fill="url(#fade)" /></mask>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#dots)" mask="url(#m)" />`;

export function background(w = W, h = H) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <rect width="${w}" height="${h}" fill="${INK}" />
    ${halftone("#2a2a33", 1, w, h)}
    <rect x="0" y="${h - 16}" width="${w}" height="16" fill="${ORANGE}" />
  </svg>`);
}

const STAR =
  "M12 1.5l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.6l-6.4 3.5 1.4-7.1-5.3-5 7.2-.9z";

/** Five stars, filled to `rating` (half stars supported). 24px per star. */
function stars(rating: number, size = 34) {
  const s = size / 24;
  const gap = 6;
  const items = Array.from({ length: 5 }, (_, i) => {
    const fill = Math.max(0, Math.min(1, rating - i));
    const x = i * (size + gap);
    return `<g transform="translate(${x} 0) scale(${s})">
      <clipPath id="c${i}"><rect width="${24 * fill}" height="24" /></clipPath>
      <path d="${STAR}" fill="#3f3f46" />
      <path d="${STAR}" fill="${YELLOW}" clip-path="url(#c${i})" />
    </g>`;
  }).join("");
  const width = 5 * size + 4 * gap;
  return {
    data: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${size}">${items}</svg>`),
    width,
    height: size,
  };
}

/** Yellow caption box with ink border and hard shadow, like the kit's CaptionBox. */
export async function captionBox(label: string) {
  const text = await renderText(label.toUpperCase(), { font: "display", size: 34, width: 900, color: "#000000" });
  const padX = 18;
  const padY = 6;
  const w = text.width + padX * 2;
  const h = text.height + padY * 2;
  const box = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w + 6}" height="${h + 6}">
    <rect x="6" y="6" width="${w}" height="${h}" fill="#000" />
    <rect x="1.5" y="1.5" width="${w - 3}" height="${h - 3}" fill="${YELLOW}" stroke="#000" stroke-width="3" />
  </svg>`);
  const data = await sharp(box)
    .composite([{ input: text.data, left: padX, top: padY }])
    .png()
    .toBuffer();
  return { data, width: w + 6, height: h + 6 };
}

export async function brand() {
  const logo = await sharp(path.join(PUBLIC_DIR, "hatcomics-logo.png")).resize(58, 58).png().toBuffer();
  const name = await renderText("HatComics", { font: "display", size: 44, width: 400, color: "#ffffff" });
  const site = await renderText(new URL(SITE_URL).host, { font: "regular", size: 22, width: 400, color: "#a1a1aa" });
  return { logo, name, site };
}

export const encode = (img: sharp.Sharp) => img.jpeg({ quality: 86, mozjpeg: true }).toBuffer();

// ---------- content card ----------

export type CardInput = {
  /** Small caption, e.g. "Review" or "Reading roadmap". English. */
  label: string;
  title: string;
  /** Line under the title, e.g. "by @username · 12 comics". */
  meta?: string;
  /** Draw stars for this rating (0–5) before the meta line. */
  rating?: number | null;
  excerpt?: string;
  cover?: string | null;
};

/** 1200×630 card for a review, post, list, roadmap, comic, etc. */
export async function renderCard(input: CardInput): Promise<Buffer> {
  const layers: OverlayOptions[] = [];

  // Left: the cover, or the logo on a yellow panel.
  const coverImg = await loadImage(input.cover);
  const left = coverImg
    ? await panel(coverImg, { w: 300, h: 450, rotate: -2 })
    : await panel(await readFile(path.join(PUBLIC_DIR, "hatcomics-logo.png")), {
        w: 300,
        h: 450,
        fit: "contain",
        background: YELLOW,
        borderColor: "#000000",
        rotate: -2,
      });
  layers.push({ input: left.data, left: 64, top: Math.round((H - 16 - left.height) / 2) });

  // Right column.
  const colX = 450;
  const colW = W - colX - 64;
  let y = 64;

  const caption = await captionBox(input.label);
  layers.push({ input: caption.data, left: colX, top: y });
  y += caption.height + 26;

  const footerTop = H - 16 - 40 - 58; // brand row
  const title = await fitText(input.title, {
    font: "bold",
    sizes: [56, 48, 42],
    width: colW,
    maxHeight: 205,
    color: "#ffffff",
    lineHeight: 0.85,
  });
  if (title) {
    const x = isRtl(input.title) ? colX + colW - title.width : colX;
    layers.push({ input: title.data, left: x, top: y });
    y += title.height + 18;
  }

  if (input.rating != null || input.meta) {
    let x = colX;
    let rowH = 0;
    if (input.rating != null && input.rating > 0) {
      const st = stars(input.rating);
      layers.push({ input: st.data, left: x, top: y });
      x += st.width + 14;
      rowH = st.height;
    }
    if (input.meta) {
      const meta = await renderText(clean(input.meta), {
        font: "regular",
        size: 28,
        width: colX + colW - x,
        color: "#fb923c",
      });
      layers.push({ input: meta.data, left: x, top: y + Math.max(0, Math.round((rowH - meta.height) / 2)) });
      rowH = Math.max(rowH, meta.height);
    }
    y += rowH + 22;
  }

  if (input.excerpt) {
    const room = footerTop - 24 - y;
    if (room > 40) {
      const ex = await fitText(input.excerpt, {
        font: "regular",
        sizes: [30, 27],
        width: colW,
        maxHeight: room,
        color: "#d4d4d8",
        lineHeight: 0.95,
      });
      if (ex) {
        const x = isRtl(input.excerpt) ? colX + colW - ex.width : colX;
        layers.push({ input: ex.data, left: x, top: y });
      }
    }
  }

  // Footer brand, bottom right.
  const b = await brand();
  const textW = Math.max(b.name.width, b.site.width);
  const bx = W - 64 - textW - 58 - 14;
  layers.push({ input: b.logo, left: bx, top: footerTop });
  layers.push({ input: b.name.data, left: bx + 72, top: footerTop - 6 });
  layers.push({ input: b.site.data, left: bx + 72, top: footerTop + 36 });

  return encode(sharp(background()).composite(layers));
}

// ---------- site / landing card ----------

/** The landing page's card: headline, features and three covers. */
export async function renderSiteCard(opts: {
  headline: [string, string];
  arabic: string;
  features: string[];
  covers: string[];
}): Promise<Buffer> {
  const layers: OverlayOptions[] = [];

  // Fanned covers on the right.
  const tilts = [-8, 4, -3];
  const spots = [
    { left: 745, top: 100 },
    { left: 935, top: 62 },
    { left: 845, top: 205 },
  ];
  const covers = await Promise.all(opts.covers.slice(0, 3).map(loadImage));
  for (let i = 0; i < covers.length; i++) {
    const img = covers[i];
    if (!img) continue;
    const p = await panel(img, { w: 200, h: 300, rotate: tilts[i], border: 7, shadow: 12 });
    layers.push({ input: p.data, ...spots[i] });
  }

  // Brand row.
  const logo = await sharp(path.join(PUBLIC_DIR, "hatcomics-logo.png")).resize(76, 76).png().toBuffer();
  layers.push({ input: logo, left: 64, top: 52 });
  const name = await renderText("HatComics", { font: "display", size: 60, width: 500, color: "#ffffff" });
  layers.push({ input: name.data, left: 152, top: 52 });
  const nameAr = await renderText(opts.arabic, { font: "bold", size: 28, width: 500, color: "#fb923c" });
  layers.push({ input: nameAr.data, left: 154, top: 52 + name.height + 6 });

  // Headline, two lines in Bangers with a hard shadow.
  let y = 222;
  const colors = [YELLOW, "#ffffff"];
  for (let i = 0; i < 2; i++) {
    const line = opts.headline[i];
    const shadow = await renderText(line, { font: "display", size: 70, width: 660, color: "#000000" });
    const face = await renderText(line, { font: "display", size: 70, width: 660, color: colors[i] });
    layers.push({ input: shadow.data, left: 64 + 5, top: y + 5 });
    layers.push({ input: face.data, left: 64, top: y });
    y += face.height + 4;
  }

  // Feature chips.
  y += 30;
  let x = 64;
  for (const f of opts.features) {
    const t = await renderText(f, { font: "bold", size: 24, width: 400, color: "#000000" });
    const w = t.width + 28;
    const h = t.height + 14;
    if (x + w > 660) {
      x = 64;
      y += h + 16;
    }
    const chip = await sharp(
      Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w + 5}" height="${h + 5}">
        <rect x="5" y="5" width="${w}" height="${h}" fill="${ORANGE}" />
        <rect x="1.5" y="1.5" width="${w - 3}" height="${h - 3}" fill="#ffffff" stroke="#000" stroke-width="3" />
      </svg>`),
    )
      .composite([{ input: t.data, left: 14, top: 7 }])
      .png()
      .toBuffer();
    layers.push({ input: chip, left: x, top: y });
    x += w + 16;
  }

  const site = await renderText(new URL(SITE_URL).host, { font: "bold", size: 26, width: 500, color: "#a1a1aa" });
  layers.push({ input: site.data, left: 64, top: H - 16 - 34 - site.height });

  return encode(sharp(background()).composite(layers));
}
