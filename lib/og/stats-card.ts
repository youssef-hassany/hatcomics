import "server-only";
import sharp, { type OverlayOptions } from "sharp";
import { YELLOW, background, brand, captionBox, clean, encode, fitText, loadImage, panel, renderText } from "@/lib/og/render";
import { RATING_STEPS } from "@/lib/ratings";
import { periodLabel, plural, type Period, type ReadingStats } from "@/lib/reading-stats";

/*
 * Pictures of someone's reading stats. "tall" holds everything, growing to fit
 * every character, and is the one people save and post; "wide" is the size X and Facebook show under a link.
 */

export type StatsCardInput = {
  fullname: string;
  username: string;
  period: Period;
  stats: ReadingStats;
};
export type StatsCardShape = "tall" | "wide";

const TALL = { w: 1080, h: 1350 }; // at least this high
const WIDE = { w: 1200, h: 630 };
/** Past this many, the tall picture would be too long to read. */
const MAX_CHARACTERS = 120;
const PAD = 60;
const ZINC = { light: "#f4f4f5", text: "#d4d4d8", muted: "#a1a1aa", line: "#3f3f46" };

const number = (n: number) => n.toLocaleString("en-US");
const svg = (w: number, h: number, body: string) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);
const rect = (x: number, y: number, w: number, h: number, fill: string) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" />`;

class Canvas {
  layers: OverlayOptions[] = [];

  add(input: Buffer, left: number, top: number) {
    this.layers.push({ input, left: Math.round(left), top: Math.round(top) });
  }

  /** Draws text that is cut to fit one line of `width`; returns its size. */
  async text(
    value: string,
    x: number,
    y: number,
    opts: { font: "display" | "bold" | "regular"; size: number; color: string; width: number; align?: "left" | "center" | "right" },
  ) {
    const { size, align = "left", width } = opts;
    const img = await fitText(value, { font: opts.font, sizes: [size], width, maxHeight: size * 1.7, color: opts.color });
    if (!img) return { width: 0, height: 0 };
    const left = align === "left" ? x : align === "right" ? x + width - img.width : x + (width - img.width) / 2;
    this.add(img.data, left, y);
    return img;
  }

  /** A yellow/orange/… tile with one big number. */
  async tile(x: number, y: number, w: number, h: number, tile: { value: string; label: string; fill: string }) {
    this.add(
      svg(w + 8, h + 8, rect(8, 8, w, h, ZINC.light) + rect(0, 0, w, h, "#000") + rect(4, 4, w - 8, h - 8, tile.fill)),
      x,
      y,
    );
    const inner = w - 36;
    const value = await fitText(tile.value, {
      font: "display",
      sizes: [84, 72, 60, 48],
      width: 2000, // never wraps; the sizes are tried by width below
      maxHeight: 200,
      color: "#000000",
    });
    let face = value;
    for (const size of [72, 60, 50, 40]) {
      if (!face || face.width <= inner) break;
      face = await renderText(tile.value, { font: "display", size, width: 2000, color: "#000000" });
    }
    const label = await renderText(tile.label, { font: "bold", size: 24, width: inner, color: "#000000" });
    const gap = 14;
    // One line for every tile, so the numbers and labels match up side by side
    const line = y + h * 0.6;
    if (face) this.add(face.data, x + 20, line - face.height);
    this.add(label.data, x + 20, line + gap);
  }

  /** Issues per character, as bars. */
  async characters(x: number, y: number, w: number, rowH: number, stats: ReadingStats, limit: number) {
    const shown = stats.characters.slice(0, limit);
    const most = shown[0]?.issues ?? 1;
    await this.text("Issues per character", x, y, { font: "display", size: 38, color: "#ffffff", width: w });
    let top = y + 62;
    for (const { name, issues } of shown) {
      await this.text(name, x, top, { font: "bold", size: 25, color: ZINC.light, width: w - 120 });
      await this.text(number(issues), x, top, { font: "bold", size: 25, color: ZINC.light, width: w, align: "right" });
      const bar = Math.max(6, Math.round((issues / most) * w));
      this.add(svg(w, 12, rect(0, 0, w, 12, "#27272a") + rect(0, 0, bar, 12, YELLOW)), x, top + rowH - 30);
      top += rowH;
    }
    return top;
  }

  /** Short texts side by side, wrapping between them and never inside one. Returns the height used. */
  async flow(items: string[], x: number, y: number, w: number) {
    const lineH = 40;
    const images = await Promise.all(
      items.map((item) => fitText(item, { font: "regular", sizes: [25], width: w, maxHeight: 42, color: ZINC.text })),
    );
    let left = 0;
    let top = 0;
    for (const img of images) {
      if (!img) continue;
      if (left > 0 && left + img.width > w) {
        left = 0;
        top += lineH;
      }
      this.add(img.data, x + left, y + top);
      left += img.width + 34;
    }
    return top + lineH;
  }

  /** How many ratings were given at each half star, as columns. */
  async ratings(x: number, y: number, w: number, h: number, stats: ReadingStats) {
    await this.text("Ratings by star", x, y, { font: "display", size: 38, color: "#ffffff", width: w });
    const most = Math.max(...stats.ratingCounts, 1);
    const slot = w / RATING_STEPS.length;
    const base = y + h - 34;
    const room = h - 62 - 34 - 34; // heading, number above, star below
    for (const [i, step] of RATING_STEPS.entries()) {
      const count = stats.ratingCounts[i];
      const left = x + i * slot;
      const height = count ? Math.max(6, Math.round((count / most) * room)) : 3;
      const width = Math.round(Math.min(24, slot - 8));
      this.add(svg(width, height, rect(0, 0, width, height, count ? YELLOW : ZINC.line)), left + (slot - width) / 2, base - height);
      if (count) {
        await this.text(number(count), left - 10, base - height - 28, {
          font: "bold", size: 20, color: ZINC.light, width: slot + 20, align: "center",
        });
      }
      await this.text(String(step), left - 10, base + 12, { font: "regular", size: 18, color: ZINC.muted, width: slot + 20, align: "center" });
    }
    this.add(svg(w, 2, rect(0, 0, w, 2, ZINC.line)), x, base);
  }

  async footer(w: number, top: number) {
    const b = await brand();
    const textW = Math.max(b.name.width, b.site.width);
    const x = w - PAD - textW - 72;
    this.add(b.logo, x, top);
    this.add(b.name.data, x + 72, top - 6);
    this.add(b.site.data, x + 72, top + 36);
  }
}

const tilesOf = (stats: ReadingStats) => [
  { value: number(stats.issues), label: stats.issues === 1 ? "Issue read" : "Issues read", fill: YELLOW },
  { value: number(stats.titles), label: stats.titles === 1 ? "Comic read" : "Comics read", fill: "#f97316" },
  { value: number(stats.characters.length), label: stats.characters.length === 1 ? "Character" : "Characters", fill: "#7dd3fc" },
  { value: stats.average?.toFixed(1) ?? "–", label: "Average rating", fill: "#ffffff" },
];

/** The facts that have no tile, on one line. */
const extras = (stats: ReadingStats) =>
  [plural(stats.ratings, "rating") + " given", stats.editions > 0 && plural(stats.editions, "collected edition")]
    .filter(Boolean)
    .join(" · ");

async function drawTall(canvas: Canvas, { fullname, username, period, stats }: StatsCardInput) {
  const { w } = TALL;
  const inner = w - PAD * 2;

  const caption = await captionBox(`Reading stats · ${periodLabel(period)}`);
  canvas.add(caption.data, PAD, 52);
  await canvas.text(clean(fullname) || username, PAD, 126, { font: "bold", size: 58, color: "#ffffff", width: inner });
  await canvas.text(`@${username} · ${extras(stats)}`, PAD, 212, { font: "regular", size: 28, color: "#fb923c", width: inner });

  const gap = 24;
  const tileW = (inner - gap * 3) / 4;
  for (const [i, tile] of tilesOf(stats).entries()) {
    await canvas.tile(Math.round(PAD + i * (tileW + gap)), 276, Math.round(tileW), 172, tile);
  }

  const top = 506;
  const covers = (await Promise.all(stats.topRated.map(async (top) => ({ ...top, data: await loadImage(top.image) })))).filter(
    (top): top is typeof top & { data: Buffer } => top.data !== null,
  );
  // Without covers the charts get the whole height
  const chartsEnd = covers.length ? 970 : 1200;
  const chartH = chartsEnd - top;

  const hasCharacters = stats.characters.length > 0;
  const leftW = hasCharacters ? 500 : 0;
  let others: string[] = [];
  if (hasCharacters) {
    const rowH = 64;
    const bars = Math.floor((chartH - 62) / rowH);
    await canvas.characters(PAD, top, leftW, rowH, stats, bars);
    others = stats.characters.slice(bars, MAX_CHARACTERS).map(
      // The invisible left-to-right marks keep the number after an Arabic name too
      ({ name, issues }) => `\u200E${clean(name)}\u200E (${number(issues)})`,
    );
    const left = stats.characters.length - MAX_CHARACTERS;
    if (left > 0) others.push(plural(left, "more character"));
  }
  const ratingsX = hasCharacters ? PAD + leftW + 50 : PAD;
  await canvas.ratings(ratingsX, top, w - PAD - ratingsX, chartH, stats);

  // Everyone who didn't get a bar. The picture grows by as much as they need.
  let extra = 0;
  if (others.length) {
    extra = (await canvas.flow(others, PAD, chartsEnd + 30, inner)) + 46;
  }

  if (covers.length) {
    await canvas.text("Highest rated", PAD, 1004 + extra, { font: "display", size: 38, color: "#ffffff", width: inner });
    for (const [i, cover] of covers.entries()) {
      const p = await panel(cover.data, { w: 114, h: 171, border: 5, shadow: 8 });
      const x = PAD + i * 142; // five of them end just before the logo
      canvas.add(p.data, x, 1060 + extra);
      await canvas.text(`${cover.rating} / 5`, x, 1256 + extra, { font: "bold", size: 22, color: ZINC.text, width: 124, align: "center" });
    }
  }
  await canvas.footer(w, 1228 + extra);
  return { w, h: TALL.h + extra };
}

async function drawWide(canvas: Canvas, { fullname, username, period, stats }: StatsCardInput) {
  const { w } = WIDE;
  const leftW = 520;

  const caption = await captionBox(`Reading stats · ${periodLabel(period)}`);
  canvas.add(caption.data, PAD, 44);
  await canvas.text(clean(fullname) || username, PAD, 112, { font: "bold", size: 46, color: "#ffffff", width: leftW });
  await canvas.text(`@${username} · ${extras(stats)}`, PAD, 182, { font: "regular", size: 24, color: "#fb923c", width: leftW });

  const gap = 24;
  const tileW = (leftW - gap) / 2;
  for (const [i, tile] of tilesOf(stats).entries()) {
    await canvas.tile(PAD + (i % 2) * (tileW + gap), 236 + Math.floor(i / 2) * 168, tileW, 142, tile);
  }

  const rightX = PAD + leftW + 60;
  const rightW = w - PAD - rightX;
  if (stats.characters.length) {
    const end = await canvas.characters(rightX, 52, rightW, 66, stats, 5);
    const more = stats.characters.length - 5;
    if (more > 0) {
      await canvas.text(`+ ${plural(more, "more character")}`, rightX, end, { font: "regular", size: 23, color: ZINC.muted, width: rightW });
    }
  } else await canvas.ratings(rightX, 52, rightW, 380, stats);
  await canvas.footer(w, 516);
  return WIDE;
}

export async function renderStatsCard(input: StatsCardInput, shape: StatsCardShape): Promise<Buffer> {
  const canvas = new Canvas();
  const { w, h } = await (shape === "tall" ? drawTall : drawWide)(canvas, input);
  return encode(sharp(background(w, h)).composite(canvas.layers));
}
