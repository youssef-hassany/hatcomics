// Speech bubbles, thought clouds, captions and notes: their outlines, tails,
// and the room they leave for text. Coordinates are relative to the bubble.
import { clamp, dist, lerp, linePath, random, smoothPath } from "./geometry";
import type { BalloonElement, BalloonKind, Point, Tail } from "./types";
import type { TextBlock } from "./text";

export type BalloonChoice = {
  id: BalloonKind;
  label: string;
  hint: string;
  tail: boolean;
  /** Placeholder shown until something is typed, in English and in Arabic. */
  sample: string;
  arabic: string;
  look?: Partial<Pick<BalloonElement, "backgroundColor" | "textColor" | "strokeWidth" | "strokeStyle" | "strokeColor" | "fontFamily" | "angle">>;
};

export const BALLOONS: BalloonChoice[] = [
  { id: "speech", label: "Speech", hint: "Someone talking", tail: true, sample: "Hello!", arabic: "أهلاً!" },
  { id: "thought", label: "Thought", hint: "Thinking, unheard", tail: true, sample: "Hmm…", arabic: "هممم…" },
  { id: "shout", label: "Shout", hint: "Yelling", tail: true, sample: "WHAT?!", arabic: "إيه؟!", look: { strokeWidth: 6, fontFamily: "loud" } },
  { id: "whisper", label: "Whisper", hint: "Speaking quietly", tail: true, sample: "psst…", arabic: "بسسس…", look: { strokeStyle: "dashed", textColor: "#3f3f46" } },
  { id: "inner", label: "Inner voice", hint: "A character talking to themselves", tail: false, sample: "What do I do now?", arabic: "أعمل إيه دلوقتي؟", look: { backgroundColor: "#dbeafe" } },
  { id: "caption", label: "Caption", hint: "The narrator, a time or a place", tail: false, sample: "Meanwhile…", arabic: "في نفس الوقت…", look: { backgroundColor: "#fde047" } },
  { id: "note", label: "Note", hint: "A written note", tail: false, sample: "Remember the milk", arabic: "ماتنساش اللبن", look: { backgroundColor: "#fef3c7", fontFamily: "hand", angle: -0.05 } },
  { id: "round", label: "Rounded box", hint: "Calm speech, narrators, phones", tail: true, sample: "Yes, boss.", arabic: "حاضر يا ريس." },
  { id: "wobbly", label: "Shaky", hint: "Weak, scared or sick", tail: true, sample: "I… I'm fine", arabic: "أنا… أنا كويس", look: { strokeWidth: 3 } },
  { id: "electric", label: "Electric", hint: "Radio, TV, robots", tail: true, sample: "Come in, over!", arabic: "رد عليا، حوّل!", look: { fontFamily: "robot" } },
  { id: "scary", label: "Monster", hint: "Demons and villains", tail: true, sample: "I found you", arabic: "لقيتك", look: { backgroundColor: "#111111", textColor: "#ffffff", fontFamily: "scary", strokeColor: "#e11d48" } },
  { id: "torn", label: "Torn paper", hint: "A title or a chapter name", tail: false, sample: "Chapter one", arabic: "الفصل الأول", look: { backgroundColor: "#f5ead2", fontFamily: "type" } },
];

export const balloonChoice = (id: BalloonKind) => BALLOONS.find((b) => b.id === id) ?? BALLOONS[0];
/** True until someone types their own words in it. */
export const isSample = (kind: BalloonKind, text: string) => [balloonChoice(kind).sample, balloonChoice(kind).arabic].includes(text.trim());
export const isBalloonKind = (id: unknown): id is BalloonKind => BALLOONS.some((b) => b.id === id);

// ---------------------------------------------------------------------------
// Bodies
// ---------------------------------------------------------------------------

/** Roundness of the body: 2 is an oval, higher is boxier. 0 means a plain box. */
const CURVE: Record<BalloonKind, number> = {
  speech: 2.45,
  whisper: 2.45,
  wobbly: 2.4,
  thought: 2.7,
  shout: 2.3,
  scary: 2.4,
  round: 0,
  electric: 0,
  caption: 0,
  inner: 0,
  note: 0,
  torn: 0,
};

/** Share of the box the text area may use; the rest is bumps and spikes. */
const INNER: Record<BalloonKind, number> = {
  speech: 1,
  whisper: 1,
  wobbly: 0.95,
  thought: 0.9,
  shout: 0.76,
  scary: 0.86,
  round: 1,
  electric: 0.9,
  caption: 1,
  inner: 1,
  note: 1,
  torn: 0.94,
};

/** Space around the letters, in font sizes: sideways, up and down. */
const PAD: Record<BalloonKind, [number, number]> = {
  speech: [0.62, 0.42],
  whisper: [0.62, 0.42],
  wobbly: [0.62, 0.45],
  thought: [0.6, 0.45],
  shout: [0.35, 0.25],
  scary: [0.65, 0.5],
  round: [0.75, 0.5],
  electric: [0.7, 0.5],
  caption: [0.55, 0.36],
  inner: [0.72, 0.52],
  note: [0.85, 0.75],
  torn: [0.95, 0.6],
};

const curvePoint = (cx: number, cy: number, a: number, b: number, n: number, t: number): Point => {
  const c = Math.cos(t);
  const s = Math.sin(t);
  return [cx + a * Math.sign(c) * Math.abs(c) ** (2 / n), cy + b * Math.sign(s) * Math.abs(s) ** (2 / n)];
};

/** Evenly spaced points around the oval body. */
function ring(w: number, h: number, n: number, count: number, scale = 1): Point[] {
  const dense = Array.from({ length: 361 }, (_, i) => curvePoint(w / 2, h / 2, (w / 2) * scale, (h / 2) * scale, n, (i / 360) * Math.PI * 2));
  const at: number[] = [0];
  for (let i = 1; i < dense.length; i++) at.push(at[i - 1] + dist(dense[i - 1], dense[i]));
  const total = at[at.length - 1];
  const out: Point[] = [];
  let j = 0;
  for (let i = 0; i < count; i++) {
    const want = (total * i) / count;
    while (at[j + 1] < want) j++;
    const t = (want - at[j]) / (at[j + 1] - at[j] || 1);
    out.push([lerp(dense[j][0], dense[j + 1][0], t), lerp(dense[j][1], dense[j + 1][1], t)]);
  }
  return out;
}

/** Evenly spaced points around a rounded box. */
function boxRing(w: number, h: number, r: number, spacing: number): Point[] {
  const out: Point[] = [];
  const side = (x0: number, y0: number, x1: number, y1: number) => {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / spacing));
    for (let i = 0; i < n; i++) out.push([lerp(x0, x1, i / n), lerp(y0, y1, i / n)]);
  };
  const turn = (cx: number, cy: number, from: number) => {
    const n = Math.max(2, Math.round((r * Math.PI) / 2 / spacing));
    for (let i = 0; i < n; i++) {
      const a = from + ((i / n) * Math.PI) / 2;
      out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  };
  side(r, 0, w - r, 0);
  turn(w - r, r, -Math.PI / 2);
  side(w, r, w, h - r);
  turn(w - r, h - r, 0);
  side(w - r, h, r, h);
  turn(r, h - r, Math.PI / 2);
  side(0, h - r, 0, r);
  turn(r, r, Math.PI);
  return out;
}

// ---------------------------------------------------------------------------
// Tails
// ---------------------------------------------------------------------------

/** Where a line from the middle to the tip leaves the outline. */
function exit(outline: Point[], center: Point, tip: Point): { index: number; point: Point } | null {
  const dx = tip[0] - center[0];
  const dy = tip[1] - center[1];
  const far = Math.hypot(dx, dy);
  if (far < 1) return null;
  let best: { index: number; point: Point; t: number } | null = null;
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i];
    const b = outline[(i + 1) % outline.length];
    const ex = b[0] - a[0];
    const ey = b[1] - a[1];
    const den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((a[0] - center[0]) * ey - (a[1] - center[1]) * ex) / den;
    const u = ((a[0] - center[0]) * dy - (a[1] - center[1]) * dx) / den;
    if (t > 0 && u >= 0 && u <= 1 && (!best || t > best.t)) best = { index: i, point: [a[0] + ex * u, a[1] + ey * u], t };
  }
  // The tip is inside the bubble: no tail to draw.
  return best && best.t < 0.97 ? best : null;
}

/**
 * Open the outline where the tail leaves it. Returns the rest of the outline,
 * running from one side of the opening round to the other.
 */
function open(outline: Point[], at: { index: number; point: Point }, width: number): { rest: Point[]; a: Point; b: Point } {
  const n = outline.length;
  const walk = (dir: 1 | -1) => {
    let left = width / 2;
    let from = at.point;
    let i = dir === 1 ? (at.index + 1) % n : at.index;
    for (let guard = 0; guard < n / 2; guard++) {
      const len = dist(from, outline[i]);
      if (len >= left) {
        const t = left / (len || 1);
        return { point: [lerp(from[0], outline[i][0], t), lerp(from[1], outline[i][1], t)] as Point, next: i };
      }
      left -= len;
      from = outline[i];
      i = (i + dir + n) % n;
    }
    return { point: from, next: i };
  };
  const b = walk(1); // clockwise side
  const a = walk(-1);
  const rest: Point[] = [b.point];
  for (let i = b.next, guard = 0; guard < n; i = (i + 1) % n, guard++) {
    rest.push(outline[i]);
    if (i === a.next) break;
  }
  rest.push(a.point);
  return { rest, a: a.point, b: b.point };
}

const f = (n: number) => String(Math.round(n * 100) / 100);
const pt = (p: Point) => `${f(p[0])} ${f(p[1])}`;

/** The classic tail: two curves that meet in a point. */
function tailCurves(a: Point, b: Point, tail: Tail): string {
  const base: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const len = dist(base, tail.tip) || 1;
  const nx = -(tail.tip[1] - base[1]) / len;
  const ny = (tail.tip[0] - base[0]) / len;
  const by = tail.bend * len * 0.42;
  // Pull both curves towards the middle line so the tail is slim near the tip.
  const control = (p: Point): Point => {
    const m: Point = [lerp(p[0], tail.tip[0], 0.45), lerp(p[1], tail.tip[1], 0.45)];
    const c: Point = [lerp(base[0], tail.tip[0], 0.45), lerp(base[1], tail.tip[1], 0.45)];
    return [lerp(m[0], c[0], 0.3) + nx * by, lerp(m[1], c[1], 0.3) + ny * by];
  };
  return `Q${pt(control(a))} ${pt(tail.tip)}Q${pt(control(b))} ${pt(b)}`;
}

/** A lightning bolt, for the radio bubble. */
function tailBolt(a: Point, b: Point, tail: Tail): string {
  const base: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const len = dist(base, tail.tip) || 1;
  const ux = (tail.tip[0] - base[0]) / len;
  const uy = (tail.tip[1] - base[1]) / len;
  const w = Math.min(tail.width * 0.5, len * 0.34);
  // The side `a` is on counts as positive, so the bolt never crosses itself.
  const k = Math.sign((a[0] - base[0]) * -uy + (a[1] - base[1]) * ux) || 1;
  const at = (t: number, s: number): Point => [base[0] + ux * len * t - uy * w * s * k, base[1] + uy * len * t + ux * w * s * k];
  return `L${[at(0.5, 1.45), at(0.46, 0.6), tail.tip, at(0.48, -0.5), at(0.54, 0.3)].map(pt).join("L")}L${pt(b)}`;
}

// ---------------------------------------------------------------------------
// Whole shapes
// ---------------------------------------------------------------------------

export type BalloonShape = {
  /** Filled and outlined. */
  body: string;
  /** Separate pieces, filled and outlined too: the dots of a thought. */
  dots: string;
  /** Thin lines on top: a folded corner, a second frame. */
  lines: string;
  /** Darker areas on top: the back of the fold, tape. */
  shade: string;
};

export function balloonShape(kind: BalloonKind, w: number, h: number, tail: Tail | null, seed: number): BalloonShape {
  const shape: BalloonShape = { body: "", dots: "", lines: "", shade: "" };
  const rand = random(seed);
  const center: Point = [w / 2, h / 2];
  const n = CURVE[kind];
  const small = Math.min(w, h);

  const withTail = (outline: Point[], smooth: boolean, bolt = false): string => {
    const at = tail && exit(outline, center, tail.tip);
    if (!tail || !at) return smooth ? smoothPath(outline, true) : linePath(outline, true);
    const { rest, a, b } = open(outline, at, clamp(tail.width, 6, small * 0.8));
    return `${smooth ? smoothPath(rest) : linePath(rest)}${bolt ? tailBolt(a, b, tail) : tailCurves(a, b, tail)}Z`;
  };

  switch (kind) {
    case "speech":
    case "whisper":
      shape.body = withTail(ring(w, h, n, 72), true);
      break;

    case "wobbly": {
      const count = 120;
      const waves = Math.max(7, Math.round((w + h) / 34));
      const depth = clamp(small * 0.028, 1.5, 7);
      const shift = rand() * 6;
      const outline = ring(w, h, n, count, 0.97).map((p, i): Point => {
        const a = (i / count) * Math.PI * 2;
        const r = depth * (Math.sin(a * waves + shift) + 0.5 * Math.sin(a * (waves * 0.4) + shift * 2));
        const d = dist(p, center) || 1;
        return [p[0] + ((p[0] - w / 2) / d) * r, p[1] + ((p[1] - h / 2) / d) * r];
      });
      shape.body = withTail(outline, true);
      break;
    }

    case "round":
      shape.body = withTail(boxRing(w, h, Math.min(small * 0.32, 46), 14), true);
      break;

    case "thought": {
      const base = ring(w, h, n, 240, 0.93);
      const around = base.reduce((sum, p, i) => sum + dist(p, base[(i + 1) % base.length]), 0);
      const bumps = clamp(Math.round(around / clamp(small * 0.34, 26, 90)), 8, 26);
      const weights = Array.from({ length: bumps }, () => 0.75 + rand() * 0.6);
      const total = weights.reduce((s, x) => s + x, 0);
      let at = rand() * 20;
      const knots = weights.map((x) => {
        at += (x / total) * base.length;
        return base[Math.floor(at) % base.length];
      });
      shape.body = `M${pt(knots[0])}${knots
        .map((p, i) => {
          const q = knots[(i + 1) % knots.length];
          const r = dist(p, q) * 0.56;
          return `A${f(r)} ${f(r)} 0 0 1 ${pt(q)}`;
        })
        .join("")}Z`;
      const out = tail && exit(base, center, tail.tip);
      if (tail && out) {
        // Start past the bumps, which stick out further than the oval under them.
        const away = dist(out.point, tail.tip) || 1;
        const bump = Math.min((around / bumps) * 0.34, away * 0.4);
        out.point = [lerp(out.point[0], tail.tip[0], bump / away), lerp(out.point[1], tail.tip[1], bump / away)];
        const len = dist(out.point, tail.tip);
        const big = clamp(tail.width * 0.42, 5, small * 0.2);
        // Close to the head there's only room for one or two.
        const sizes = len > big * 7 ? [1, 0.74, 0.5, 0.32] : len > big * 3.5 ? [1, 0.62, 0.36] : len > big * 1.9 ? [0.7, 0.4] : [0.45];
        // Room for the dots plus even gaps between them.
        const used = sizes.reduce((s, k) => s + k * big * 1.7, 0);
        const gap = Math.max(big * 0.18, (len - used) / sizes.length);
        const span = used + gap * sizes.length;
        let run = gap * 0.75;
        shape.dots = sizes
          .map((k) => {
            const r = big * k;
            run += r * 0.85;
            const t = Math.min(run / span, 1);
            run += r * 0.85 + gap;
            const bow = Math.sin(t * Math.PI) * tail.bend * len * 0.3;
            const x = lerp(out.point[0], tail.tip[0], t) - ((tail.tip[1] - out.point[1]) / (len || 1)) * bow;
            const y = lerp(out.point[1], tail.tip[1], t) + ((tail.tip[0] - out.point[0]) / (len || 1)) * bow;
            return `M${f(x - r)} ${f(y)}a${f(r)} ${f(r * 0.86)} 0 1 1 ${f(r * 2)} 0a${f(r)} ${f(r * 0.86)} 0 1 1 ${f(-r * 2)} 0Z`;
          })
          .join("");
      }
      break;
    }

    case "shout": {
      const count = clamp(Math.round((w + h) / 38), 9, 20);
      const inner = ring(w, h, n, count * 2, 0.8);
      const points = inner.map((p, i): Point => {
        if (i % 2 === 0) return p;
        const k = 1.16 + rand() * 0.16;
        return [w / 2 + (p[0] - w / 2) * k, h / 2 + (p[1] - h / 2) * k];
      });
      const at = tail && exit(inner, center, tail.tip);
      if (tail && at) {
        // One spike grows into the tail.
        const spike = at.index % 2 ? at.index : (at.index + 1) % points.length;
        points[spike] = tail.tip;
        const before = (spike + points.length - 1) % points.length;
        const after = (spike + 1) % points.length;
        const m: Point = [(inner[before][0] + inner[after][0]) / 2, (inner[before][1] + inner[after][1]) / 2];
        const width = dist(inner[before], inner[after]) || 1;
        const k = clamp(tail.width / width, 0.45, 1.25);
        points[before] = [lerp(m[0], inner[before][0], k), lerp(m[1], inner[before][1], k)];
        points[after] = [lerp(m[0], inner[after][0], k), lerp(m[1], inner[after][1], k)];
      }
      shape.body = linePath(points, true);
      break;
    }

    case "electric": {
      const spacing = clamp(small * 0.11, 9, 22);
      const pad = small * 0.05;
      const points = boxRing(w - pad * 2, h - pad * 2, small * 0.12, spacing).map((p, i): Point => {
        const x = p[0] + pad;
        const y = p[1] + pad;
        const d = dist([x, y], center) || 1;
        const out = i % 2 ? pad * (0.9 + rand() * 0.5) : -pad * (0.5 + rand() * 0.4);
        return [x + ((x - w / 2) / d) * out, y + ((y - h / 2) / d) * out];
      });
      shape.body = withTail(points, false, true);
      break;
    }

    case "scary": {
      const count = clamp(Math.round((w + h) / 13), 34, 90);
      const points = ring(w, h, n, count, 0.92).map((p, i): Point => {
        const d = dist(p, center) || 1;
        const low = Math.max(0, (p[1] - h / 2) / (h / 2));
        const out = (i % 2 ? 1 : -1) * small * (0.018 + rand() * 0.022);
        const drip = i % 5 === 0 ? low ** 3 * h * (0.06 + rand() * 0.16) : 0;
        return [p[0] + ((p[0] - w / 2) / d) * out, p[1] + ((p[1] - h / 2) / d) * out + drip];
      });
      shape.body = withTail(points, true);
      break;
    }

    case "caption":
      shape.body = linePath([[0, 0], [w, 0], [w, h], [0, h]], true);
      break;

    case "inner": {
      const c = clamp(small * 0.14, 6, 18);
      shape.body = linePath([[c, 0], [w - c, 0], [w, c], [w, h - c], [w - c, h], [c, h], [0, h - c], [0, c]], true);
      const i = clamp(small * 0.07, 4, 9);
      const k = c + i * 0.4;
      shape.lines = linePath([[k, i], [w - k, i], [w - i, k], [w - i, h - k], [w - k, h - i], [k, h - i], [i, h - k], [i, k]], true);
      break;
    }

    case "note": {
      const c = clamp(small * 0.2, 12, 34);
      shape.body = linePath([[0, 0], [w, 0], [w, h - c], [w - c, h], [0, h]], true);
      shape.shade = `M${f(w)} ${f(h - c)}L${f(w - c)} ${f(h - c * 0.88)}L${f(w - c)} ${f(h)}Z`;
      shape.lines = linePath([[w, h - c], [w - c, h - c * 0.88], [w - c, h]]);
      break;
    }

    case "torn": {
      const tooth = clamp(h * 0.09, 4, 12);
      const edge = (side: 0 | 1): Point[] => {
        const steps = Math.max(5, Math.round(h / tooth));
        return Array.from({ length: steps + 1 }, (_, i): Point => {
          const x = (rand() * 0.9 + (i % 2 ? 0.7 : 0)) * tooth;
          return [side ? w - x : x, (h * i) / steps];
        });
      };
      const wave = (y: number, k: number): Point[] => Array.from({ length: 5 }, (_, i): Point => [w * (0.15 + 0.175 * i), y + k * rand() * tooth * 0.4]);
      const right = edge(1);
      const left = edge(0).reverse();
      shape.body = linePath([...wave(0, 1), ...right, ...wave(h, -1).reverse(), ...left], true);
      break;
    }
  }
  return shape;
}

// ---------------------------------------------------------------------------
// Fitting text
// ---------------------------------------------------------------------------

type Fit = { balloon: BalloonKind; fontSize: number; lineHeight: number };

/** How wide a block of lines should be compared with its height. */
export const textRatio = (kind: BalloonKind) => (CURVE[kind] ? 1.75 : kind === "torn" ? 3.4 : kind === "note" ? 1.3 : 2.9);

/** The smallest bubble that holds these lines. */
export function balloonNeeds(fit: Fit, text: TextBlock): { width: number; height: number } {
  const n = CURVE[fit.balloon];
  const [px, py] = PAD[fit.balloon];
  const padX = px * fit.fontSize;
  const padY = py * fit.fontSize;
  const lh = fit.fontSize * fit.lineHeight;
  const count = Math.max(1, text.lines.length);
  const tw = Math.max(text.width, fit.fontSize * 1.4);
  const th = count * lh;
  let width = tw + padX * 2;
  let height = th + padY * 2;
  if (n) {
    // Grow the oval until the corner of every line is inside it.
    const a = width / 2;
    const b = height / 2;
    let grow = 0.6;
    text.lines.forEach((line, i) => {
      const x = line.width / 2 + padX;
      // Letters don't reach the very top and bottom of their line.
      const y = Math.max(Math.abs(-th / 2 + i * lh + lh * 0.14), Math.abs(-th / 2 + (i + 1) * lh - lh * 0.14)) + padY * 0.55;
      grow = Math.max(grow, ((x / a) ** n + (y / b) ** n) ** (1 / n));
    });
    width = a * 2 * grow;
    height = Math.max(b * 2 * grow, width * 0.36);
  }
  return { width: width / INNER[fit.balloon], height: height / INNER[fit.balloon] };
}

/** Free width between two heights, measured from the middle of a w×h bubble. */
export function balloonRoom(fit: Fit, w: number, h: number): (y0: number, y1: number) => number {
  const n = CURVE[fit.balloon];
  const padX = PAD[fit.balloon][0] * fit.fontSize;
  const a = (w / 2) * INNER[fit.balloon];
  const b = (h / 2) * INNER[fit.balloon];
  if (!n) return () => a * 2 - padX * 2;
  const trim = fit.fontSize * fit.lineHeight * 0.14;
  return (y0, y1) => {
    const y = Math.max(Math.abs(y0 + trim), Math.abs(y1 - trim));
    if (y >= b) return 0;
    return 2 * a * (1 - (y / b) ** n) ** (1 / n) - padX * 2;
  };
}

/** The narrowest a bubble can be and still hold a couple of letters on each line. */
export const narrowest = (fit: Fit) => ((1.9 + PAD[fit.balloon][0] * 2) * fit.fontSize) / INNER[fit.balloon];

/** Height the text may use in a bubble this tall. */
export const balloonTextHeight = (fit: Fit, h: number) =>
  h * INNER[fit.balloon] - PAD[fit.balloon][1] * fit.fontSize * (CURVE[fit.balloon] ? 0.8 : 1.6);
