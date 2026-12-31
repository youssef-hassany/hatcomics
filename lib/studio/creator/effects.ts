// Comic effects: focus and speed lines, impacts, halftone, weather, and the
// little marks that show how someone feels.
import { pathOf, type Tint } from "./art";
import { isNone, lighten } from "./colors";
import { clamp, lerp, linePath, random, smoothPath } from "./geometry";
import type { EffectElement, EffectId, Point } from "./types";

export type EffectChoice = {
  id: EffectId;
  label: string;
  hint: string;
  /** Fills the whole panel, or is an object to place. */
  cover: boolean;
  /** Has a point to aim at. */
  aim: boolean;
  color: string;
  background: string;
  density: number;
  /** Size when placed as an object, relative to the page's short side. */
  size?: [width: number, height: number];
  focus?: Point;
};

const T = "transparent";

export const EFFECTS: EffectChoice[] = [
  { id: "focus", label: "Focus lines", hint: "Everyone looks here", cover: true, aim: true, color: "#111111", background: T, density: 0.55 },
  { id: "speed", label: "Speed lines", hint: "Moving fast", cover: true, aim: true, color: "#111111", background: T, density: 0.5, focus: [1, 0.5] },
  { id: "burst", label: "Sunburst", hint: "A big entrance", cover: true, aim: true, color: "#f97316", background: "#ffd23f", density: 0.5 },
  { id: "dots", label: "Halftone fade", hint: "Dots that thin out", cover: true, aim: true, color: "#111111", background: T, density: 0.5, focus: [0.5, 1] },
  { id: "glow", label: "Halftone glow", hint: "Light in the middle", cover: true, aim: true, color: "#2b59c3", background: T, density: 0.5 },
  { id: "gloom", label: "Gloom", hint: "Bad news", cover: true, aim: false, color: "#1f1b3a", background: T, density: 0.55 },
  { id: "rain", label: "Rain", hint: "Slanted lines", cover: true, aim: false, color: "#3b5b8c", background: T, density: 0.5 },
  { id: "snow", label: "Snow", hint: "Falling flakes", cover: true, aim: false, color: "#ffffff", background: T, density: 0.5 },
  { id: "impact", label: "Impact star", hint: "POW, right here", cover: false, aim: false, color: "#111111", background: "#ffd23f", density: 0.5, size: [0.34, 0.3] },
  { id: "boom", label: "Explosion", hint: "Smoke and fire", cover: false, aim: false, color: "#111111", background: "#f97316", density: 0.5, size: [0.42, 0.38] },
  { id: "smoke", label: "Smoke", hint: "Dust, puffs, landing", cover: false, aim: false, color: "#111111", background: "#f4f4f5", density: 0.5, size: [0.3, 0.16] },
  { id: "motion", label: "Motion arcs", hint: "Swings and turns", cover: false, aim: false, color: "#111111", background: T, density: 0.45, size: [0.2, 0.2] },
  { id: "shock", label: "Shock lines", hint: "Surprise, next to a head", cover: false, aim: false, color: "#111111", background: T, density: 0.45, size: [0.14, 0.12] },
  { id: "sweat", label: "Sweat", hint: "Nervous or tired", cover: false, aim: false, color: "#111111", background: "#8fd6f2", density: 0.45, size: [0.1, 0.1] },
  { id: "vein", label: "Anger mark", hint: "About to snap", cover: false, aim: false, color: "#111111", background: "#e53935", density: 0.5, size: [0.07, 0.07] },
  { id: "sparkle", label: "Sparkles", hint: "Shiny, new, proud", cover: false, aim: false, color: "#111111", background: "#fff3b0", density: 0.45, size: [0.2, 0.18] },
  { id: "hearts", label: "Hearts", hint: "In love", cover: false, aim: false, color: "#111111", background: "#ff5d8f", density: 0.45, size: [0.18, 0.2] },
  { id: "grid", label: "Perspective grid", hint: "A guide for drawing streets and rooms", cover: true, aim: true, color: "#4aa3df", background: T, density: 0.5, focus: [0.5, 0.42] },
];

export const effectChoice = (id: EffectId) => EFFECTS.find((e) => e.id === id) ?? EFFECTS[0];

const star = (cx: number, cy: number, rx: number, ry: number, n: number, inner: number, rand: () => number, wild: number, turn = 0): Point[] =>
  Array.from({ length: n * 2 }, (_, i): Point => {
    const a = (i / (n * 2)) * Math.PI * 2 + turn;
    const k = i % 2 ? inner * lerp(1 - wild * 0.4, 1 + wild * 0.4, rand()) : lerp(1 - wild, 1, rand());
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  });

/** Distance from a point inside a box to its edge, going at an angle. */
const toEdge = (x: number, y: number, a: number, w: number, h: number) => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return Math.min(c > 0 ? (w - x) / c : c < 0 ? -x / c : Infinity, s > 0 ? (h - y) / s : s < 0 ? -y / s : Infinity);
};

/** Circles around an outline, drawn as one puffy shape. */
function puff(ctx: CanvasRenderingContext2D, circles: [number, number, number][], fill: string, ink: string, line: number) {
  const shape = () => {
    ctx.beginPath();
    for (const [x, y, r] of circles) {
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
  };
  if (line > 0) {
    shape();
    ctx.strokeStyle = ink;
    ctx.lineWidth = line * 2;
    ctx.stroke();
  }
  shape();
  ctx.fillStyle = fill;
  ctx.fill();
}

const drop = (x: number, y: number, r: number, tilt: number): string => {
  const at = (px: number, py: number): Point => [x + px * Math.cos(tilt) - py * Math.sin(tilt), y + px * Math.sin(tilt) + py * Math.cos(tilt)];
  const f = (p: Point) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  return `M${f(at(0, -r * 1.7))}C${f(at(r * 0.35, -r * 0.7))} ${f(at(r, -r * 0.1))} ${f(at(r, r * 0.35))}C${f(at(r, r * 1.2))} ${f(at(-r, r * 1.2))} ${f(at(-r, r * 0.35))}C${f(at(-r, -r * 0.1))} ${f(at(-r * 0.35, -r * 0.7))} ${f(at(0, -r * 1.7))}Z`;
};

const heart = (x: number, y: number, r: number, tilt: number): string => {
  const at = (px: number, py: number) => {
    const c = Math.cos(tilt);
    const s = Math.sin(tilt);
    return `${(x + (px * c - py * s) * r).toFixed(1)} ${(y + (px * s + py * c) * r).toFixed(1)}`;
  };
  return `M${at(0, 1)}C${at(-1.5, 0.1)} ${at(-1.15, -1)} ${at(-0.5, -0.95)}C${at(-0.15, -0.92)} ${at(0, -0.65)} ${at(0, -0.45)}C${at(0, -0.65)} ${at(0.15, -0.92)} ${at(0.5, -0.95)}C${at(1.15, -1)} ${at(1.5, 0.1)} ${at(0, 1)}Z`;
};

/** Draws an effect with its corner at 0,0. */
export function paintEffect(ctx: CanvasRenderingContext2D, el: EffectElement, tint: Tint = (c) => c) {
  const { width: w, height: h } = el;
  if (!(w > 0) || !(h > 0)) return;
  const rand = random(el.seed);
  const between = (a: number, b: number) => a + (b - a) * rand();
  const ink = tint(el.strokeColor);
  const back = isNone(el.backgroundColor) ? null : tint(el.backgroundColor);
  const line = el.strokeWidth;
  const d = clamp(el.density, 0.02, 1);
  const fx = el.focus[0] * w;
  const fy = el.focus[1] * h;
  const small = Math.min(w, h);
  ctx.save();
  if (el.cover) {
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
  }
  ctx.lineJoin = ctx.lineCap = "round";
  const shape = (d: string, fill: string | null, width = line) => {
    const path = pathOf(d);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
    if (width > 0) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = width;
      ctx.stroke(path);
    }
  };

  switch (el.effect) {
    case "focus": {
      if (back) {
        ctx.fillStyle = back;
        ctx.fillRect(0, 0, w, h);
      }
      // Wedges from the edges that stop short of an oval around the subject.
      const n = Math.round(lerp(50, 190, d));
      ctx.fillStyle = ink;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const a = ((i + rand() * 0.9) / n) * Math.PI * 2;
        const far = Math.hypot(w, h);
        const hole = (small * lerp(0.44, 0.3, d)) / Math.hypot(Math.cos(a) / Math.max(1, w / h), Math.sin(a) / Math.max(1, h / w));
        const start = hole * between(0.92, rand() < 0.3 ? 1.9 : 1.35);
        const wide = ((Math.PI * 2) / n) * between(0.12, 0.62);
        ctx.moveTo(fx + Math.cos(a) * start, fy + Math.sin(a) * start);
        ctx.lineTo(fx + Math.cos(a - wide / 2) * far, fy + Math.sin(a - wide / 2) * far);
        ctx.lineTo(fx + Math.cos(a + wide / 2) * far, fy + Math.sin(a + wide / 2) * far);
        ctx.closePath();
      }
      ctx.fill();
      break;
    }

    case "speed": {
      if (back) {
        ctx.fillStyle = back;
        ctx.fillRect(0, 0, w, h);
      }
      // `focus` gives the direction, from the middle of the panel.
      const a = Math.atan2(el.focus[1] - 0.5, el.focus[0] - 0.5);
      const span = Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a));
      const tall = Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a));
      ctx.translate(w / 2, h / 2);
      ctx.rotate(a);
      const n = Math.round(lerp(16, 90, d));
      ctx.fillStyle = ink;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        // Fewer lines through the middle, where the subject is.
        const t = rand() * 2 - 1;
        const y = (Math.sign(t) * Math.abs(t) ** 0.62 * tall) / 2;
        const thick = small * between(0.0015, 0.011) * (rand() < 0.12 ? 2 : 1);
        const long = rand() < 0.55;
        const x0 = long ? -span / 2 - 10 : between(-span / 2, span * 0.2);
        const x1 = long ? between(-span * 0.1, span / 2 + 10) : x0 + span * between(0.2, 0.7);
        ctx.moveTo(x0, y);
        ctx.quadraticCurveTo((x0 + x1) / 2, y - thick, x1, y);
        ctx.quadraticCurveTo((x0 + x1) / 2, y + thick, x0, y);
        if (long) ctx.rect(x0, y - thick / 2, (x1 - x0) * 0.4, thick);
      }
      ctx.fill();
      break;
    }

    case "burst": {
      ctx.fillStyle = back ?? tint("#ffffff");
      ctx.fillRect(0, 0, w, h);
      const n = Math.round(lerp(8, 28, d));
      const far = Math.hypot(w, h) * 1.2;
      ctx.fillStyle = ink;
      ctx.beginPath();
      const turn = rand();
      for (let i = 0; i < n; i++) {
        const a = ((i + turn) / n) * Math.PI * 2;
        const wide = Math.PI / n / 2;
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx + Math.cos(a - wide) * far, fy + Math.sin(a - wide) * far);
        ctx.lineTo(fx + Math.cos(a + wide) * far, fy + Math.sin(a + wide) * far);
        ctx.closePath();
      }
      ctx.fill();
      break;
    }

    case "dots":
    case "glow": {
      if (back) {
        ctx.fillStyle = back;
        ctx.fillRect(0, 0, w, h);
      }
      const step = clamp(small * 0.024, 7, 24);
      const dx = el.focus[0] - 0.5;
      const dy = el.focus[1] - 0.5;
      const len = Math.hypot(dx, dy) || 1;
      const reach = Math.max(w, h) * lerp(0.95, 0.45, d);
      ctx.fillStyle = ink;
      ctx.beginPath();
      for (let r = 0, y = -step; y < h + step; y += step, r++)
        for (let x = r % 2 ? -step / 2 : -step; x < w + step; x += step) {
          const t =
            el.effect === "glow"
              ? clamp((Math.hypot(x - fx, y - fy) - small * 0.16) / reach, 0, 1)
              : clamp(((x / w - 0.5) * dx + (y / h - 0.5) * dy) / len + lerp(-0.12, 0.5, d), 0, 1) * 1.25;
          const radius = Math.min(1, t) ** 0.75 * step * 0.68;
          if (radius < step * 0.07) continue;
          ctx.moveTo(x + radius, y);
          ctx.arc(x, y, radius, 0, Math.PI * 2);
        }
      ctx.fill();
      break;
    }

    case "gloom": {
      const g = ctx.createLinearGradient(0, 0, 0, h * lerp(0.6, 1.1, d));
      g.addColorStop(0, ink.startsWith("#") ? `${ink}d9` : ink);
      g.addColorStop(1, ink.startsWith("#") ? `${ink}00` : "transparent");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const n = Math.round((w / small) * lerp(24, 70, d));
      ctx.strokeStyle = ink;
      for (let i = 0; i < n; i++) {
        const x = ((i + rand()) / n) * w;
        ctx.lineWidth = Math.max(0.8, small * between(0.0012, 0.0042));
        ctx.beginPath();
        ctx.moveTo(x, -4);
        ctx.lineTo(x, h * between(0.18, lerp(0.5, 0.92, d)));
        ctx.stroke();
      }
      break;
    }

    case "rain": {
      if (back) {
        ctx.fillStyle = back;
        ctx.fillRect(0, 0, w, h);
      }
      const n = Math.round((w * h) / small ** 2 * lerp(40, 190, d));
      const lean = 0.26;
      ctx.strokeStyle = ink;
      const solid = ctx.globalAlpha;
      for (let i = 0; i < n; i++) {
        const x = between(-h * lean, w + h * lean);
        const y = between(-h * 0.1, h);
        const l = small * between(0.05, 0.17);
        ctx.globalAlpha = solid * between(0.45, 0.95);
        ctx.lineWidth = Math.max(0.8, small * between(0.0018, 0.0048));
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - l * lean, y + l);
        ctx.stroke();
      }
      break;
    }

    case "snow": {
      if (back) {
        ctx.fillStyle = back;
        ctx.fillRect(0, 0, w, h);
      }
      const n = Math.round((w * h) / small ** 2 * lerp(30, 170, d));
      ctx.fillStyle = ink;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const near = rand();
        const r = small * lerp(0.003, 0.014, near ** 3);
        const x = rand() * w;
        const y = rand() * h;
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
      ctx.fill();
      break;
    }

    case "impact": {
      const n = Math.round(lerp(9, 18, d));
      const turn = rand();
      const outer = star(w / 2, h / 2, w / 2, h / 2, n, 0.56, rand, 0.3, turn);
      shape(linePath(outer, true), back);
      const inner = outer.map(([x, y]): Point => [lerp(w / 2, x, 0.64), lerp(h / 2, y, 0.64)]);
      shape(linePath(inner, true), tint(isNone(el.backgroundColor) ? "#ffffff" : lighten(el.backgroundColor, 0.72)), line * 0.7);
      break;
    }

    case "boom": {
      const cx = w / 2;
      const cy = h / 2;
      const ring = (n: number, r: number, size: number): [number, number, number][] =>
        Array.from({ length: n }, (_, i) => {
          const a = (i / n) * Math.PI * 2 + rand() * 0.25;
          const k = r * between(0.9, 1.08);
          return [cx + Math.cos(a) * (w / 2) * k, cy + Math.sin(a) * (h / 2) * k, small * size * between(0.8, 1.2)];
        });
      puff(ctx, [...ring(13, 0.7, 0.14), [cx, cy, small * 0.36]], tint("#6b7280"), ink, line);
      puff(ctx, [...ring(11, 0.52, 0.13), [cx, cy, small * 0.3]], back ?? tint("#f97316"), ink, line * 0.8);
      const hot = star(cx, cy, w * 0.34, h * 0.34, Math.round(lerp(9, 15, d)), 0.6, rand, 0.25);
      shape(linePath(hot, true), tint("#ffd23f"), line * 0.7);
      shape(linePath(hot.map(([x, y]): Point => [lerp(cx, x, 0.55), lerp(cy, y, 0.55)]), true), tint("#fffbe6"), 0);
      // Bits flying out.
      for (let i = 0; i < Math.round(lerp(5, 14, d)); i++) {
        const a = rand() * Math.PI * 2;
        const k = between(0.88, 0.99);
        const x = cx + (Math.cos(a) * w * k) / 2;
        const y = cy + (Math.sin(a) * h * k) / 2;
        const s = small * between(0.012, 0.03);
        shape(linePath([[x - s, y - s * 0.4], [x + s * 0.6, y - s], [x + s, y + s * 0.7], [x - s * 0.3, y + s]], true), tint("#3f3f46"), line * 0.4);
      }
      break;
    }

    case "smoke": {
      const n = Math.round(lerp(5, 11, d));
      const circles: [number, number, number][] = [];
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const r = Math.min(h * 0.34, w / n) * between(0.85, 1.2) * (0.7 + 0.5 * Math.sin(t * Math.PI));
        circles.push([lerp(r, w - r, t), h - r - Math.sin(t * Math.PI) * h * 0.24, r]);
        if (i % 2) circles.push([lerp(r, w - r, t), h - r * 0.95, r * 0.95]);
      }
      puff(ctx, circles, back ?? tint("#ffffff"), ink, line);
      ctx.strokeStyle = ink;
      ctx.lineWidth = line * 0.7;
      for (const [x, y, r] of circles.filter((_, i) => i % 3 === 0)) {
        ctx.beginPath();
        ctx.arc(x, y, r * 0.55, -2.6, -1.1);
        ctx.stroke();
      }
      break;
    }

    case "motion": {
      const n = Math.round(lerp(2, 7, d));
      ctx.fillStyle = ink;
      for (let i = 0; i < n; i++) {
        const t = n < 2 ? 0 : i / (n - 1);
        const r = lerp(0.98, 0.5, t);
        const from = lerp(-2.7, -2.4, rand());
        const to = lerp(-0.55, -0.1, rand());
        const thick = small * lerp(0.028, 0.014, t);
        const outer: Point[] = [];
        const inner: Point[] = [];
        for (let k = 0; k <= 18; k++) {
          const u = k / 18;
          const a = lerp(from, to, u);
          // Pointed at both ends.
          const half = (thick * Math.sin(u * Math.PI)) / 2;
          outer.push([w * 0.5 + Math.cos(a) * (w * 0.5 * r + half), h + Math.sin(a) * (h * r + half)]);
          inner.unshift([w * 0.5 + Math.cos(a) * (w * 0.5 * r - half), h + Math.sin(a) * (h * r - half)]);
        }
        ctx.fill(pathOf(linePath([...outer, ...inner], true)));
      }
      break;
    }

    case "shock": {
      const n = Math.round(lerp(3, 9, d));
      ctx.fillStyle = ink;
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + ((i / Math.max(1, n - 1)) - 0.5) * 1.9;
        const r0 = 0.42;
        const r1 = between(0.82, 1);
        const wide = small * 0.034;
        const at = (r: number, side: number): Point => [w / 2 + Math.cos(a) * (w / 2) * r - Math.sin(a) * side, h + Math.sin(a) * h * r + Math.cos(a) * side];
        ctx.fill(pathOf(linePath([at(r0, -wide * 0.25), at(r1, -wide), at(r1 + 0.02, 0), at(r1, wide), at(r0, wide * 0.25)], true)));
      }
      break;
    }

    case "sweat": {
      const n = Math.round(lerp(1, 4.4, d));
      for (let i = 0; i < n; i++) {
        const t = n < 2 ? 0.5 : i / (n - 1);
        const r = small * lerp(0.15, 0.1, rand()) * (n < 2 ? 1.6 : 1);
        shape(drop(lerp(r * 1.6, w - r * 1.6, t), lerp(h * 0.62, h * 0.4, Math.sin(t * Math.PI)) + between(-1, 1) * r * 0.4, r, (t - 0.5) * 1.5), back ?? tint("#ffffff"), line * 0.75);
      }
      break;
    }

    case "vein": {
      // Four curved arms around an empty middle.
      const c = small / 2;
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.rotate((i * Math.PI) / 2 + 0.12);
        const s = c / 100;
        const arm = `M${16 * s} ${-96 * s}C${20 * s} ${-44 * s} ${44 * s} ${-20 * s} ${96 * s} ${-16 * s}L${94 * s} ${-44 * s}C${62 * s} ${-48 * s} ${48 * s} ${-62 * s} ${44 * s} ${-94 * s}Z`;
        shape(arm, back ?? ink);
        ctx.restore();
      }
      break;
    }

    case "sparkle": {
      const n = Math.round(lerp(2, 9, d));
      for (let i = 0; i < n; i++) {
        const r = small * (i === 0 ? 0.32 : between(0.08, 0.2));
        const x = i === 0 ? w * 0.42 : between(r, w - r);
        const y = i === 0 ? h * 0.46 : between(r, h - r);
        const q = 0.16;
        const f = (px: number, py: number) => `${(x + px * r).toFixed(1)} ${(y + py * r).toFixed(1)}`;
        shape(`M${f(0, -1)}Q${f(q * 0.6, -q * 0.6)} ${f(0.72, 0)}Q${f(q * 0.6, q * 0.6)} ${f(0, 1)}Q${f(-q * 0.6, q * 0.6)} ${f(-0.72, 0)}Q${f(-q * 0.6, -q * 0.6)} ${f(0, -1)}Z`, back ?? tint("#ffffff"), line * 0.75);
      }
      break;
    }

    case "hearts": {
      const n = Math.round(lerp(1, 8, d));
      for (let i = 0; i < n; i++) {
        const t = n < 2 ? 0.5 : i / (n - 1);
        const r = small * lerp(0.2, 0.09, t) * between(0.85, 1.15);
        shape(heart(w * (0.5 + Math.sin(i * 2.1 + rand()) * 0.3), lerp(h - r * 1.1, r * 1.1, t), r, between(-0.35, 0.35)), back ?? tint("#ffffff"), line * 0.75);
      }
      break;
    }

    case "grid": {
      const n = Math.round(lerp(8, 28, d));
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(1, line * 0.45);
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const r = toEdge(clamp(fx, 1, w - 1), clamp(fy, 1, h - 1), a, w, h);
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx + Math.cos(a) * r * 1.02, fy + Math.sin(a) * r * 1.02);
      }
      // Level lines that crowd towards the horizon.
      for (let i = 1; i < 8; i++) {
        const y = fy + (h - fy) * (i / 8) ** 2;
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();
      ctx.lineWidth = Math.max(1.4, line * 0.8);
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.lineTo(w, fy);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

/** A hand-drawn-looking circle, used for small previews. */
export const blob = (cx: number, cy: number, r: number, seed = 3) => {
  const rand = random(seed);
  return smoothPath(Array.from({ length: 10 }, (_, i): Point => {
    const a = (i / 10) * Math.PI * 2;
    const k = r * lerp(0.93, 1.07, rand());
    return [cx + Math.cos(a) * k, cy + Math.sin(a) * k];
  }), true);
};
