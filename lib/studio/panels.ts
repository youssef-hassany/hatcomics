// Panel boxes for panel-by-panel reading. Pure functions, no DOM, so the
// detector runs in a worker and can be tested on its own.

/** A panel, in fractions of the page (0–1), so it fits any display size. */
export type Box = { x: number; y: number; w: number; h: number };

export const FULL_PAGE: Box = { x: 0, y: 0, w: 1, h: 1 };

// ---------------------------------------------------------------------------
// Reading order
// ---------------------------------------------------------------------------

/** Split boxes into runs along one axis wherever nothing overlaps (a gutter). */
function groupAlong(
  boxes: Box[],
  start: (b: Box) => number,
  end: (b: Box) => number,
  slack = 0.02
): Box[][] {
  const sorted = [...boxes].sort((a, b) => start(a) - start(b));
  const groups: Box[][] = [];
  let current: Box[] = [];
  let reach = -Infinity;
  for (const b of sorted) {
    if (current.length && start(b) >= reach - slack) {
      groups.push(current);
      current = [];
      reach = -Infinity;
    }
    current.push(b);
    reach = Math.max(reach, end(b));
  }
  if (current.length) groups.push(current);
  return groups;
}

/**
 * Comic reading order: rows top to bottom, panels in a row left to right
 * (right to left for manga). Recursive, so a tall panel beside two stacked
 * ones reads tall → top → bottom. Works the same for detected and hand-drawn boxes.
 */
export function sortPanels(boxes: Box[], rtl: boolean): Box[] {
  if (boxes.length < 2) return [...boxes];
  const rows = groupAlong(boxes, (b) => b.y, (b) => b.y + b.h);
  if (rows.length > 1) return rows.flatMap((g) => sortPanels(g, rtl));
  const cols = groupAlong(boxes, (b) => b.x, (b) => b.x + b.w);
  if (cols.length > 1) {
    if (rtl) cols.reverse();
    return cols.flatMap((g) => sortPanels(g, rtl));
  }
  // Overlapping both ways: fall back to top first, then across.
  return [...boxes].sort((a, b) => a.y - b.y || (rtl ? b.x - a.x : a.x - b.x));
}

// ---------------------------------------------------------------------------
// Detection
// ---------------------------------------------------------------------------

/** How far (0–255) a pixel's brightness may be from the gutter's and still count as gutter. */
const TOLERANCE = 40;
/** Share of a row/column that must be gutter for it to count as a gutter line. */
const GAP_RATIO = 0.98;
/** Share of the page edge that must be one colour for it to be a gutter colour. */
const EDGE_RATIO = 0.6;

type Rect = { x0: number; y0: number; x1: number; y1: number };
type Span = { start: number; end: number };

/**
 * Gutter brightness, taken from the most common brightness around the page
 * edge. Null when the edge has no dominant colour (art runs off the page).
 */
function gutterLevel(lum: Uint8Array, width: number, height: number): number | null {
  const frame = Math.max(2, Math.round(Math.min(width, height) * 0.015));
  const buckets = new Array<number>(16).fill(0);
  const sums = new Array<number>(16).fill(0);
  let total = 0;
  for (let y = 0; y < height; y++) {
    const edgeRow = y < frame || y >= height - frame;
    for (let x = 0; x < width; x++) {
      if (!edgeRow && x >= frame && x < width - frame) {
        x = width - frame - 1; // jump to the right edge
        continue;
      }
      const v = lum[y * width + x];
      buckets[v >> 4]++;
      sums[v >> 4] += v;
      total++;
    }
  }
  const [count, sum] = dominant(buckets, sums);
  if (count < total * EDGE_RATIO) return null;
  return Math.round(sum / count);
}

/** Most common bucket (plus its closer neighbour) of a histogram: [count, sum]. */
function dominant(buckets: number[], sums: number[]): [number, number] {
  let best = 0;
  for (let i = 1; i < 16; i++) if (buckets[i] > buckets[best]) best = i;
  // A level can straddle two buckets (e.g. pure white at 255 vs 239).
  const n = best === 0 ? 1 : best === 15 ? 14 : buckets[best - 1] > buckets[best + 1] ? best - 1 : best + 1;
  return [buckets[best] + buckets[n], sums[best] + sums[n]];
}

/**
 * Fallback gutter brightness for pages whose art runs off the edge: the level
 * shared by the most rows/columns that are a single solid colour end to end.
 */
function solidLineLevel(lum: Uint8Array, width: number, height: number): number | null {
  const votes = new Array<number>(16).fill(0);
  const levels = new Array<number>(16).fill(0);
  const buckets = new Array<number>(16);
  const sums = new Array<number>(16);
  const vote = (length: number, at: (i: number) => number) => {
    buckets.fill(0);
    sums.fill(0);
    for (let i = 0; i < length; i++) {
      const v = at(i);
      buckets[v >> 4]++;
      sums[v >> 4] += v;
    }
    const [count, sum] = dominant(buckets, sums);
    if (count >= length * GAP_RATIO) {
      const level = Math.round(sum / count);
      votes[level >> 4]++;
      levels[level >> 4] += level;
    }
  };
  for (let y = 0; y < height; y++) vote(width, (x) => lum[y * width + x]);
  for (let x = 0; x < width; x++) vote(height, (y) => lum[y * width + x]);

  let best = 0;
  for (let i = 1; i < 16; i++) if (votes[i] > votes[best]) best = i;
  return votes[best] >= 2 ? Math.round(levels[best] / votes[best]) : null;
}

/**
 * Content runs inside `r` along one axis, i.e. the stretches between gutter
 * lines. Gaps thinner than `minGap` are treated as part of the art.
 */
function contentSpans(
  gutter: Uint8Array,
  width: number,
  r: Rect,
  axis: "rows" | "cols",
  minGap: number
): Span[] {
  const [from, to] = axis === "rows" ? [r.y0, r.y1] : [r.x0, r.x1];
  const [acrossFrom, acrossTo] = axis === "rows" ? [r.x0, r.x1] : [r.y0, r.y1];
  const need = (acrossTo - acrossFrom) * GAP_RATIO;

  const spans: Span[] = [];
  let start = -1;
  let gapStart = -1;
  for (let i = from; i < to; i++) {
    let count = 0;
    for (let j = acrossFrom; j < acrossTo; j++) {
      count += axis === "rows" ? gutter[i * width + j] : gutter[j * width + i];
    }
    const isGap = count >= need;
    if (!isGap) {
      if (start < 0) start = i;
      else if (gapStart >= 0 && i - gapStart >= minGap) {
        spans.push({ start, end: gapStart });
        start = i;
      }
      gapStart = -1;
    } else if (start >= 0 && gapStart < 0) {
      gapStart = i;
    }
  }
  if (start >= 0) spans.push({ start, end: gapStart >= 0 ? gapStart : to });
  return spans;
}

/** Recursive XY-cut: split on full-length gutters, rows first, until nothing splits. */
function cut(gutter: Uint8Array, width: number, r: Rect, minGap: number, out: Rect[], depth: number) {
  const rows = contentSpans(gutter, width, r, "rows", minGap);
  if (rows.length === 0) return;
  const y0 = rows[0].start;
  const y1 = rows[rows.length - 1].end;
  if (rows.length > 1 && depth < 10) {
    for (const s of rows) cut(gutter, width, { ...r, y0: s.start, y1: s.end }, minGap, out, depth + 1);
    return;
  }
  const cols = contentSpans(gutter, width, { ...r, y0, y1 }, "cols", minGap);
  if (cols.length === 0) return;
  if (cols.length > 1 && depth < 10) {
    for (const s of cols) cut(gutter, width, { x0: s.start, x1: s.end, y0, y1 }, minGap, out, depth + 1);
    return;
  }
  out.push({ x0: cols[0].start, x1: cols[0].end, y0, y1 });
}

/**
 * Find panels on a page from its brightness values (one byte per pixel).
 * Returns [] when the page looks like a single image (splash page, full bleed),
 * which the reader shows as one whole-page step.
 */
export function findPanels(lum: Uint8Array, width: number, height: number): Box[] {
  const level = gutterLevel(lum, width, height) ?? solidLineLevel(lum, width, height);
  if (level === null) return [];

  const gutter = new Uint8Array(lum.length);
  for (let i = 0; i < lum.length; i++) gutter[i] = Math.abs(lum[i] - level) <= TOLERANCE ? 1 : 0;

  const minGap = Math.max(2, Math.round(Math.min(width, height) * 0.006));
  const rects: Rect[] = [];
  cut(gutter, width, { x0: 0, y0: 0, x1: width, y1: height }, minGap, rects, 0);

  // Drop page numbers, credits and specks.
  const panels = rects.filter((r) => {
    const w = r.x1 - r.x0;
    const h = r.y1 - r.y0;
    return w * h >= width * height * 0.015 && w >= width * 0.05 && h >= height * 0.04;
  });
  if (panels.length < 2) return [];

  return panels.map((r) => ({
    x: r.x0 / width,
    y: r.y0 / height,
    w: (r.x1 - r.x0) / width,
    h: (r.y1 - r.y0) / height,
  }));
}
