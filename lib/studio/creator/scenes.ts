// Backgrounds. Each one is drawn from a seed: shuffle it for a new street with
// the same feel. Scenes are 1000 units tall and as wide as the panel needs, so
// a wide panel gets more buildings instead of stretched ones.
import type { Tint } from "./art";
import { darken, lighten, mix } from "./colors";
import { lerp, random } from "./geometry";
import type { Point, SceneElement, SceneId, SceneTime } from "./types";

export const SCENES: { id: SceneId; label: string; hint: string }[] = [
  { id: "street", label: "Street", hint: "Shops and houses down a road" },
  { id: "city", label: "City", hint: "Skyline seen from a distance" },
  { id: "rooftop", label: "Rooftop", hint: "Above the city" },
  { id: "room", label: "Living room", hint: "Sofa, window, lamp" },
  { id: "classroom", label: "Classroom", hint: "Board and desks" },
  { id: "nile", label: "The Nile", hint: "River, feluccas and minarets" },
  { id: "desert", label: "Desert", hint: "Dunes and pyramids" },
  { id: "forest", label: "Forest", hint: "Trees all around" },
  { id: "mountains", label: "Mountains", hint: "Snowy peaks" },
  { id: "sea", label: "Sea", hint: "Beach and waves" },
  { id: "sky", label: "Sky", hint: "Only clouds" },
  { id: "space", label: "Space", hint: "Stars and planets" },
  { id: "cave", label: "Cave", hint: "Dark and rocky" },
];

export const TIMES: { id: SceneTime; label: string }[] = [
  { id: "day", label: "Day" },
  { id: "sunset", label: "Sunset" },
  { id: "night", label: "Night" },
];

type Sky = { bands: [top: string, middle: string, low: string]; sun: string; cloud: string; ink: string };

const SKY: Record<SceneTime, Sky> = {
  day: { bands: ["#7cc8ee", "#a5dcf5", "#d3f0fb"], sun: "#ffd84d", cloud: "#ffffff", ink: "#1b2430" },
  sunset: { bands: ["#7a4fa0", "#ee7b5f", "#ffc46b"], sun: "#ffe08a", cloud: "#ffd9b8", ink: "#2a1626" },
  night: { bands: ["#111a3f", "#1d2a5e", "#33427f"], sun: "#f6f1d0", cloud: "#4a5a96", ink: "#070b1c" },
};

/** Small drawing kit handed to every scene. */
class Pen {
  readonly rand: () => number;
  readonly sky: Sky;
  constructor(
    readonly c: CanvasRenderingContext2D,
    readonly W: number,
    readonly time: SceneTime,
    seed: number,
    readonly line: number,
    readonly tint: Tint
  ) {
    this.rand = random(seed);
    this.sky = SKY[time];
    c.lineJoin = c.lineCap = "round";
  }
  get night() {
    return this.time === "night";
  }
  between(a: number, b: number) {
    return a + (b - a) * this.rand();
  }
  pick<T>(list: readonly T[]): T {
    return list[Math.floor(this.rand() * list.length)];
  }
  /** Daylight colour → what it looks like at this time of day. */
  lit(color: string, far = 0): string {
    const c = this.time === "night" ? mix(color, "#1a2657", 0.62) : this.time === "sunset" ? mix(color, "#c0506a", 0.3) : color;
    return far ? mix(c, this.sky.bands[2], far) : c;
  }
  paint(fill: string | null, line = 1, ink = this.sky.ink) {
    if (fill) {
      this.c.fillStyle = this.tint(fill);
      this.c.fill();
    }
    if (line > 0) {
      this.c.strokeStyle = this.tint(ink);
      this.c.lineWidth = this.line * line;
      this.c.stroke();
    }
  }
  poly(points: Point[], fill: string | null, line = 1, closed = true) {
    this.c.beginPath();
    points.forEach(([x, y], i) => (i ? this.c.lineTo(x, y) : this.c.moveTo(x, y)));
    if (closed) this.c.closePath();
    this.paint(fill, line);
  }
  rect(x: number, y: number, w: number, h: number, fill: string | null, line = 1) {
    this.c.beginPath();
    this.c.rect(x, y, w, h);
    this.paint(fill, line);
  }
  oval(x: number, y: number, rx: number, ry: number, fill: string | null, line = 1) {
    this.c.beginPath();
    this.c.ellipse(x, y, Math.max(rx, 0.1), Math.max(ry, 0.1), 0, 0, Math.PI * 2);
    this.paint(fill, line);
  }
  stroke(points: Point[], width = 1, color = this.sky.ink) {
    this.c.beginPath();
    points.forEach(([x, y], i) => (i ? this.c.lineTo(x, y) : this.c.moveTo(x, y)));
    this.c.strokeStyle = this.tint(color);
    this.c.lineWidth = this.line * width;
    this.c.stroke();
  }
  /** A wavy ridge from the left edge to the right, filled down to `floor`. */
  hill(y: number, height: number, waves: number, fill: string, line = 1, floor = 1000) {
    const { c, W } = this;
    const shift = this.rand() * 10;
    const wobble = this.between(0.6, 1.3);
    const at = (x: number) => y - height * (0.5 + 0.5 * Math.sin((x / W) * waves * Math.PI + shift)) * (0.75 + 0.25 * Math.sin((x / W) * waves * wobble * 5 + shift * 2));
    c.beginPath();
    c.moveTo(-20, floor + 20);
    for (let x = -20; x <= W + 20; x += W / 60) c.lineTo(x, at(x));
    c.lineTo(W + 20, floor + 20);
    c.closePath();
    this.paint(fill, line);
    return at;
  }
}

// ---------------------------------------------------------------------------
// Sky
// ---------------------------------------------------------------------------

function sky(p: Pen, horizon = 1000, plain = false) {
  const { c, W } = p;
  const [a, b, low] = p.sky.bands;
  const g = c.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, p.tint(a));
  g.addColorStop(0.55, p.tint(b));
  g.addColorStop(1, p.tint(low));
  c.fillStyle = g;
  c.fillRect(0, 0, W, horizon + 2);
  if (plain) return;
  if (p.night) {
    c.fillStyle = p.tint("#ffffff");
    const count = Math.round(W / 14);
    for (let i = 0; i < count; i++) {
      const r = p.rand() < 0.12 ? 4 : p.between(1.2, 2.6);
      c.globalAlpha = p.between(0.45, 1);
      c.beginPath();
      c.arc(p.rand() * W, p.rand() ** 1.4 * horizon * 0.85, r, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  }
}

function sun(p: Pen, x: number, y: number, r: number) {
  const { c } = p;
  c.save();
  c.globalAlpha = p.night ? 0.12 : 0.28;
  p.oval(x, y, r * 1.55, r * 1.55, p.sky.sun, 0);
  c.restore();
  p.oval(x, y, r, r, p.sky.sun, p.night ? 0.8 : 0.9);
  if (p.night) {
    c.save();
    c.beginPath();
    c.arc(x, y, r - p.line * 0.5, 0, Math.PI * 2);
    c.clip();
    for (const [dx, dy, k] of [[-0.35, -0.2, 0.22], [0.3, 0.25, 0.28], [0.15, -0.45, 0.14]]) p.oval(x + dx * r, y + dy * r, k * r, k * r, "#dcd5ad", 0);
    c.restore();
  }
}

/** A puffy cloud: overlapping circles with one shared outline. */
function cloud(p: Pen, x: number, y: number, w: number, fill = p.sky.cloud, line = 0.8) {
  const { c } = p;
  const n = 5;
  const puffs: [number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    puffs.push([x + (t - 0.5) * w * 0.78, y - Math.sin(t * Math.PI) * w * 0.13 * p.between(0.7, 1.3), w * (0.1 + 0.11 * Math.sin(t * Math.PI)) * p.between(0.9, 1.2)]);
  }
  const base = y + w * 0.075;
  const shape = () => {
    c.beginPath();
    for (const [px, py, r] of puffs) {
      c.moveTo(px + r, py);
      c.arc(px, py, r, 0, Math.PI * 2);
    }
    c.rect(x - w * 0.4, y - w * 0.02, w * 0.8, base - y + w * 0.02);
  };
  c.save();
  c.beginPath();
  c.rect(x - w, y - w, w * 2, w + base - y + p.line * line * 0.5);
  c.clip();
  if (line) {
    shape();
    c.strokeStyle = p.tint(p.sky.ink);
    c.lineWidth = p.line * line * 2;
    c.stroke();
  }
  shape();
  c.fillStyle = p.tint(fill);
  c.fill();
  c.restore();
  if (line) p.stroke([[x - w * 0.42, base], [x + w * 0.42, base]], line);
}

function clouds(p: Pen, y0: number, y1: number, count: number, size: number, line = 0.8) {
  for (let i = 0; i < count; i++) {
    const x = ((i + p.between(0.15, 0.85)) / count) * p.W;
    cloud(p, x, p.between(y0, y1), size * p.between(0.65, 1.25), p.sky.cloud, line);
  }
}

// ---------------------------------------------------------------------------
// Buildings
// ---------------------------------------------------------------------------

const WALLS = ["#d98f5c", "#c96f4a", "#e0b97a", "#a9b7c4", "#8fa7b8", "#c9b8a3", "#b8816a", "#9db089"];
const windowLight = (p: Pen) => (p.night ? (p.rand() < 0.55 ? "#ffe08a" : "#22305f") : p.time === "sunset" ? (p.rand() < 0.3 ? "#ffe9a8" : "#a9607a") : p.rand() < 0.2 ? "#ffffff" : "#bfe3f2");

function tower(p: Pen, x: number, base: number, w: number, h: number, wall: string, far: number) {
  const top = base - h;
  const line = far ? 0.55 : 0.95;
  p.rect(x, top, w, h + 4, p.lit(wall, far), line);
  // Shaded side.
  p.rect(x + w * 0.8, top, w * 0.2, h + 4, p.lit(darken(wall, 0.22), far), 0);
  p.rect(x, top, w, h + 4, null, line);
  const roof = p.rand();
  if (roof < 0.3) p.rect(x - w * 0.04, top - 10, w * 1.08, 14, p.lit(darken(wall, 0.15), far), line);
  else if (roof < 0.5) {
    p.rect(x + w * 0.3, top - h * 0.08, w * 0.4, h * 0.08, p.lit(darken(wall, 0.1), far), line);
    p.stroke([[x + w / 2, top - h * 0.08], [x + w / 2, top - h * 0.2]], line * 1.2);
  } else if (roof < 0.62) {
    // Water tank.
    p.rect(x + w * 0.18, top - 38, w * 0.3, 30, p.lit("#a8683f", far), line);
    p.poly([[x + w * 0.14, top - 38], [x + w * 0.33, top - 60], [x + w * 0.52, top - 38]], p.lit("#8a4f2c", far), line);
  }
  const cols = Math.max(2, Math.round(w / 34));
  const rows = Math.max(2, Math.round(h / 52));
  const cw = (w * 0.78) / cols;
  const rh = (h * 0.92) / rows;
  const style = p.rand();
  for (let r = 0; r < rows; r++)
    for (let i = 0; i < cols; i++) {
      const wx = x + w * 0.04 + cw * i + cw * 0.2;
      const wy = top + h * 0.05 + rh * r + rh * 0.18;
      if (style > 0.8) {
        if (i === 0) p.rect(x + w * 0.06, wy, w * 0.7, rh * 0.5, windowLight(p), line * 0.6);
      } else p.rect(wx, wy, cw * 0.6, rh * 0.58, windowLight(p), line * 0.6);
    }
}

function skyline(p: Pen, base: number, low: number, high: number, far: number, width: number) {
  let x = -p.rand() * width;
  while (x < p.W) {
    const w = width * p.between(0.65, 1.3);
    tower(p, x, base, w, p.between(low, high), p.pick(WALLS), far);
    x += w + (p.rand() < 0.3 ? p.between(0, width * 0.25) : 0);
  }
}

function silhouettes(p: Pen, base: number, low: number, high: number, color: string, width: number) {
  const { c } = p;
  c.beginPath();
  c.moveTo(-10, base + 10);
  let x = -10;
  while (x < p.W + 10) {
    const w = width * p.between(0.5, 1.4);
    const y = base - p.between(low, high);
    c.lineTo(x, y);
    if (p.rand() < 0.22) {
      c.lineTo(x + w * 0.45, y);
      c.lineTo(x + w * 0.5, y - high * 0.22);
      c.lineTo(x + w * 0.55, y);
    }
    c.lineTo(x + w, y);
    x += w;
  }
  c.lineTo(p.W + 10, base + 10);
  c.closePath();
  p.paint(color, 0);
}

// ---------------------------------------------------------------------------
// Plants
// ---------------------------------------------------------------------------

function pine(p: Pen, x: number, base: number, h: number, green: string, line = 0.9, far = 0) {
  p.rect(x - h * 0.035, base - h * 0.16, h * 0.07, h * 0.17, p.lit("#7a4a2b", far), line);
  for (let i = 0; i < 3; i++) {
    const y = base - h * (0.12 + i * 0.24);
    const w = h * (0.27 - i * 0.06);
    p.poly([[x - w, y], [x, y - h * 0.4], [x + w, y]], p.lit(i % 2 ? green : darken(green, 0.08), far), line);
  }
}

function palm(p: Pen, x: number, base: number, h: number, lean: number) {
  const top: Point = [x + lean * h, base - h];
  const { c } = p;
  const w = h * 0.045;
  c.beginPath();
  c.moveTo(x - w, base);
  c.quadraticCurveTo(x + lean * h * 0.2 - w * 0.7, base - h * 0.5, top[0] - w * 0.6, top[1]);
  c.lineTo(top[0] + w * 0.6, top[1]);
  c.quadraticCurveTo(x + lean * h * 0.2 + w, base - h * 0.5, x + w, base);
  c.closePath();
  p.paint(p.lit("#a8713f"), 0.9);
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + (i / 6) * Math.PI + p.between(-0.1, 0.1);
    const r = h * p.between(0.36, 0.46);
    const end: Point = [top[0] + Math.cos(a) * r, top[1] + Math.sin(a) * r * 0.5 + h * 0.16];
    const bend: Point = [top[0] + Math.cos(a) * r * 0.55, top[1] + Math.sin(a) * r * 0.75 - h * 0.09];
    c.beginPath();
    c.moveTo(...top);
    c.quadraticCurveTo(...bend, ...end);
    c.quadraticCurveTo(bend[0], bend[1] + h * 0.1, ...top);
    c.closePath();
    p.paint(p.lit(i % 2 ? "#3f9a4c" : "#2f7f43"), 0.8);
  }
}

function bush(p: Pen, x: number, y: number, w: number, green: string, line = 0.8) {
  const { c } = p;
  const puffs = Array.from({ length: 4 }, (_, i): [number, number, number] => [x + (i / 3 - 0.5) * w * 0.7, y - w * (0.12 + 0.1 * Math.sin((i / 3) * Math.PI)), w * p.between(0.18, 0.24)]);
  const shape = () => {
    c.beginPath();
    for (const [px, py, r] of puffs) {
      c.moveTo(px + r, py);
      c.arc(px, py, r, 0, Math.PI * 2);
    }
  };
  shape();
  c.strokeStyle = p.tint(p.sky.ink);
  c.lineWidth = p.line * line * 2;
  c.stroke();
  shape();
  c.fillStyle = p.tint(p.lit(green));
  c.fill();
}

function tree(p: Pen, x: number, base: number, h: number, green: string, line = 0.9) {
  const w = h * 0.055;
  p.poly([[x - w * 1.3, base], [x - w * 0.8, base - h * 0.5], [x + w * 0.8, base - h * 0.5], [x + w * 1.4, base]], p.lit("#8a5630"), line);
  bush(p, x, base - h * 0.42, h * 0.62, green, line);
  bush(p, x + h * 0.02, base - h * 0.6, h * 0.48, lighten(green, 0.08), line);
}

// ---------------------------------------------------------------------------
// The scenes
// ---------------------------------------------------------------------------

const DRAW: Record<SceneId, (p: Pen) => void> = {
  sky(p) {
    sky(p, 1000);
    sun(p, p.W * p.between(0.7, 0.85), 210, 80);
    clouds(p, 130, 300, Math.max(2, Math.round(p.W / 420)), 260, 0.6);
    clouds(p, 420, 640, Math.max(2, Math.round(p.W / 480)), 420, 0.8);
    clouds(p, 800, 940, Math.max(3, Math.round(p.W / 380)), 640, 1);
  },

  city(p) {
    sky(p, 860);
    sun(p, p.W * p.between(0.15, 0.8), 220, 78);
    clouds(p, 120, 300, Math.max(1, Math.round(p.W / 520)), 260, 0.6);
    silhouettes(p, 880, 260, 520, mix(p.sky.bands[2], p.night ? "#1a2657" : p.time === "sunset" ? "#a04a6a" : "#7fa9c4", 0.45), 90);
    skyline(p, 940, 240, 460, 0.42, 110);
    // The street, seen between the buildings in front.
    p.rect(-10, 930, p.W + 20, 90, p.lit("#5d626d", 0.2), 0);
    skyline(p, 1010, 140, 330, 0, 165);
  },

  rooftop(p) {
    sky(p, 760);
    sun(p, p.W * p.between(0.2, 0.75), 200, 92);
    clouds(p, 110, 260, Math.max(1, Math.round(p.W / 600)), 260, 0.6);
    silhouettes(p, 780, 160, 400, mix(p.sky.bands[2], p.night ? "#1a2657" : p.time === "sunset" ? "#a04a6a" : "#7fa9c4", 0.45), 80);
    skyline(p, 800, 110, 300, 0.35, 105);
    // Our own roof.
    p.rect(-10, 770, p.W + 20, 260, p.lit("#8d8f98"), 0);
    p.rect(-10, 730, p.W + 20, 52, p.lit("#b9674a"), 1.1);
    for (let x = -10; x < p.W; x += 62) p.stroke([[x, 732], [x, 756]], 0.45);
    for (let x = 20; x < p.W; x += 62) p.stroke([[x, 756], [x, 780]], 0.45);
    p.stroke([[-10, 756], [p.W + 10, 756]], 0.45);
    p.rect(-10, 716, p.W + 20, 18, p.lit("#cfd2da"), 1);
    for (let i = 0; i < 5; i++) p.stroke([[p.rand() * p.W, p.between(840, 960)], [p.rand() * p.W, p.between(840, 960)]], 0.25);
    const tank = p.W * p.between(0.06, 0.2);
    p.stroke([[tank + 20, 800], [tank + 20, 700]], 1.6);
    p.stroke([[tank + 150, 800], [tank + 150, 700]], 1.6);
    p.rect(tank, 520, 170, 190, p.lit("#a8683f"), 1.1);
    for (let i = 1; i < 5; i++) p.stroke([[tank + 34 * i, 522], [tank + 34 * i, 708]], 0.4);
    p.poly([[tank - 14, 520], [tank + 85, 440], [tank + 184, 520]], p.lit("#7d4627"), 1.1);
    if (p.W > 700) {
      const vent = p.W * p.between(0.68, 0.82);
      p.rect(vent, 690, 150, 130, p.lit("#c3c8d1"), 1.1);
      for (let i = 0; i < 5; i++) p.stroke([[vent + 18, 716 + i * 18], [vent + 132, 716 + i * 18]], 0.6);
    }
  },

  street(p) {
    const horizon = 520;
    const vx = p.W * p.between(0.42, 0.58);
    sky(p, horizon + 60);
    sun(p, vx + p.W * 0.1, 200, 62);
    clouds(p, 110, 230, Math.max(1, Math.round(p.W / 700)), 230, 0.55);
    silhouettes(p, horizon + 20, 40, 130, mix(p.sky.bands[2], p.night ? "#1a2657" : "#7fa9c4", 0.45), 40);
    // Pavement, then the road running away to a point.
    p.rect(-10, horizon + 10, p.W + 20, 500, p.lit("#b9bcc4"), 0);
    p.poly([[vx - 16, horizon + 10], [vx + 16, horizon + 10], [p.W * 0.98 + 180, 1010], [p.W * 0.02 - 180, 1010]], p.lit("#5d626d"), 1);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) ** 2.1;
      const b = ((i + 0.5) / 6) ** 2.1;
      const y = (t: number) => horizon + 14 + t * 486;
      p.poly([[vx - 2 - a * 12, y(a)], [vx + 2 + a * 12, y(a)], [vx + 2 + b * 12, y(b)], [vx - 2 - b * 12, y(b)]], p.lit("#f1e7b0"), 0);
    }
    // Buildings on both sides, far to near.
    for (const side of [-1, 1] as const) {
      const edge = side < 0 ? -30 : p.W + 30;
      const steps = 4;
      for (let i = 0; i < steps; i++) {
        const t0 = (i / steps) ** 1.7;
        const t1 = ((i + 1) / steps) ** 1.7;
        const x0 = lerp(vx + side * 34, edge, t0);
        const x1 = lerp(vx + side * 34, edge, t1);
        const base = (t: number) => lerp(horizon + 14, 900, t);
        const tall = p.between(0.85, 1.25);
        const top = (t: number) => lerp(horizon - 40, -160 / tall, t) + (1 - tall) * 60;
        const wall = p.pick(WALLS);
        const far = (1 - t1) * 0.35;
        p.poly([[x0, top(t0)], [x1, top(t1)], [x1, base(t1)], [x0, base(t0)]], p.lit(wall, far), 1);
        // Everything on the wall follows the same perspective.
        const at = (u: number, v: number): Point => {
          const t = lerp(t0, t1, u);
          return [lerp(x0, x1, u), lerp(top(t), base(t), v)];
        };
        const quad = (u0: number, v0: number, u1: number, v1: number, fill: string, line: number) => p.poly([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], fill, line);
        const cols = i < 2 ? 2 : 3;
        for (let r = 0; r < 4; r++) for (let k = 0; k < cols; k++) quad(0.1 + (k * 0.84) / cols, 0.06 + r * 0.17, 0.1 + ((k + 0.62) * 0.84) / cols, 0.16 + r * 0.17, windowLight(p), 0.5 + t1 * 0.2);
        // Shop at street level.
        quad(0.05, 0.765, 0.95, 0.995, p.lit(darken(wall, 0.35)), 0.7);
        quad(0.1, 0.83, 0.62, 0.96, p.night ? "#ffe08a" : p.lit("#d6eef6"), 0.6);
        quad(0.7, 0.82, 0.9, 0.995, p.lit(p.pick(["#7a3b2e", "#2f5d62", "#33415c"])), 0.6);
        const awning = p.pick(["#e53935", "#0e9aa7", "#f2a541", "#6c5ce7", "#2e9e5b"]);
        for (let s = 0; s < 6; s++) quad(0.05 + s * 0.15, 0.74, 0.05 + (s + 1) * 0.15, 0.81, p.lit(s % 2 ? "#ffffff" : awning), 0.45);
      }
    }
    for (const side of [-1, 1] as const)
      for (const t of [0.12, 0.42]) {
        const x = lerp(vx, side < 0 ? 0 : p.W, t * 1.1 + 0.12);
        const y = lerp(horizon + 14, 900, t + 0.06);
        const h = 110 + t * 420;
        p.stroke([[x, y], [x, y - h]], 1 + t * 2);
        p.stroke([[x, y - h], [x - side * h * 0.16, y - h * 1.02]], 1 + t * 1.6);
        if (p.night) {
          p.c.save();
          p.c.globalAlpha = 0.25;
          p.oval(x - side * h * 0.17, y - h, h * 0.2, h * 0.2, "#ffe08a", 0);
          p.c.restore();
        }
        p.oval(x - side * h * 0.17, y - h * 1.0, h * 0.045, h * 0.03, p.night ? "#fff3c4" : p.lit("#f4f4f5"), 0.7);
      }
  },

  room(p) {
    const wall = p.pick(["#f2c9a1", "#bfe0d6", "#d9c6ec", "#f6dca0", "#b9d5ee"]);
    const dim = (c: string) => (p.night ? mix(c, "#24305e", 0.5) : p.time === "sunset" ? mix(c, "#f08a5d", 0.2) : c);
    const { W } = p;
    p.rect(-10, -10, W + 20, 760, dim(wall), 0);
    for (let x = 30; x < W; x += 74) p.stroke([[x, 0], [x, 700]], 0.22, dim(darken(wall, 0.18)));
    p.rect(-10, 700, W + 20, 34, dim("#ffffff"), 0.9);
    p.rect(-10, 734, W + 20, 280, dim("#b9794a"), 0.9);
    for (let i = 0; i < 4; i++) p.stroke([[-10, 790 + i * 62], [W + 10, 790 + i * 62]], 0.35, dim("#7f4c2a"));
    for (let i = 0; i < 9; i++) {
      const row = Math.floor(p.rand() * 4);
      const x = p.rand() * W;
      p.stroke([[x, 734 + (row ? row * 62 - 6 : 0)], [x, 790 + row * 62]], 0.35, dim("#7f4c2a"));
    }
    // Window, with the time of day outside it.
    const wx = W * (W > 900 ? 0.12 : 0.08);
    const ww = Math.min(300, W * 0.42);
    p.rect(wx - 14, 126, ww + 28, 338, dim("#ffffff"), 1.1);
    p.c.save();
    p.c.beginPath();
    p.c.rect(wx, 140, ww, 310);
    p.c.clip();
    p.c.translate(wx, 140);
    p.c.scale(0.31, 0.31);
    const view = new Pen(p.c, ww / 0.31, p.time, Math.floor(p.rand() * 1e6), p.line / 0.31 / 2, p.tint);
    sky(view, 1000);
    sun(view, view.W * 0.7, 260, 90);
    cloud(view, view.W * 0.3, 320, 340);
    silhouettes(view, 1000, 200, 470, view.lit("#7fa9c4"), 120);
    p.c.restore();
    p.rect(wx, 140, ww, 310, null, 1);
    p.stroke([[wx + ww / 2, 140], [wx + ww / 2, 450]], 1.6, dim("#ffffff"));
    p.stroke([[wx + ww / 2 - 5, 140], [wx + ww / 2 - 5, 450]], 0.5);
    p.stroke([[wx + ww / 2 + 5, 140], [wx + ww / 2 + 5, 450]], 0.5);
    const curtain = p.pick(["#e4572e", "#0e9aa7", "#d6336c", "#6c5ce7"]);
    for (const s of [0, 1]) {
      const x = s ? wx + ww + 26 : wx - 26;
      const dir = s ? -1 : 1;
      p.c.beginPath();
      p.c.moveTo(x - dir * 22, 104);
      p.c.lineTo(x + dir * ww * 0.3, 104);
      p.c.quadraticCurveTo(x + dir * ww * 0.26, 320, x + dir * ww * 0.02, 372);
      p.c.lineTo(x + dir * ww * 0.12, 486);
      p.c.lineTo(x - dir * 22, 486);
      p.c.closePath();
      p.paint(dim(curtain), 1);
      p.stroke([[x + dir * ww * 0.1, 110], [x + dir * ww * 0.03, 330]], 0.5);
    }
    p.stroke([[wx - 60, 102], [wx + ww + 60, 102]], 2.2);
    // Sofa.
    const sofa = p.pick(["#2f7f86", "#c0503a", "#5b5f97", "#d99a2b"]);
    const sw = Math.min(560, W * 0.62);
    const sx = W - sw - W * 0.05;
    p.rect(sx + 26, 520, sw - 52, 190, dim(sofa), 1.1);
    p.stroke([[sx + sw / 2, 522], [sx + sw / 2, 640]], 0.7);
    p.rect(sx, 590, 62, 210, dim(darken(sofa, 0.12)), 1.1);
    p.rect(sx + sw - 62, 590, 62, 210, dim(darken(sofa, 0.12)), 1.1);
    p.rect(sx + 62, 650, sw - 124, 84, dim(lighten(sofa, 0.14)), 1.1);
    p.stroke([[sx + sw / 2, 652], [sx + sw / 2, 732]], 0.7);
    p.rect(sx + 62, 734, sw - 124, 62, dim(darken(sofa, 0.12)), 1.1);
    for (const x of [sx + 20, sx + sw - 36]) p.rect(x, 800, 16, 34, dim("#4a2c17"), 0.8);
    // Picture above it.
    if (W > 620) {
      const px = sx + sw * p.between(0.3, 0.5);
      p.rect(px, 210, 180, 140, dim("#8a5630"), 1.1);
      p.rect(px + 16, 226, 148, 108, dim("#cfe8f5"), 0.7);
      p.poly([[px + 16, 334], [px + 70, 262], [px + 112, 312], [px + 134, 290], [px + 164, 334]], dim("#5f9a6b"), 0.6);
    }
    // Lamp.
    const lx = wx + ww * 0.5;
    p.stroke([[lx, 830], [lx, 560]], 2.4);
    p.oval(lx, 834, 46, 12, dim("#3a3f4b"), 0.9);
    if (p.night) {
      p.c.save();
      p.c.globalAlpha = 0.22;
      p.oval(lx, 560, 190, 170, "#ffe08a", 0);
      p.c.restore();
    }
    p.poly([[lx - 34, 500], [lx + 34, 500], [lx + 62, 590], [lx - 62, 590]], p.night ? "#ffe9a8" : dim("#f4ead2"), 1);
  },

  classroom(p) {
    const { W } = p;
    const dim = (c: string) => (p.night ? mix(c, "#24305e", 0.5) : p.time === "sunset" ? mix(c, "#f08a5d", 0.18) : c);
    p.rect(-10, -10, W + 20, 680, dim("#e9e2c8"), 0);
    p.rect(-10, 430, W + 20, 230, dim("#9cc0ae"), 0.8);
    p.rect(-10, 650, W + 20, 360, dim("#c79a6b"), 0.9);
    const bw = Math.min(760, W * 0.66);
    const bx = (W - bw) / 2;
    p.rect(bx - 16, 134, bw + 32, 322, dim("#a8713f"), 1.1);
    p.rect(bx, 150, bw, 290, dim("#2f6b52"), 0.8);
    p.c.save();
    p.c.globalAlpha = 0.85;
    const chalk = p.tint("#eef5ee");
    for (let i = 0; i < 4; i++) p.stroke([[bx + 40, 200 + i * 46], [bx + 40 + bw * p.between(0.2, 0.42), 200 + i * 46]], 0.9, chalk);
    const gx = bx + bw * 0.72;
    p.c.beginPath();
    p.c.arc(gx, 300, 70, 0, Math.PI * 2);
    p.c.strokeStyle = chalk;
    p.c.lineWidth = p.line;
    p.c.stroke();
    p.stroke([[gx - 70, 300], [gx + 50, 250], [gx + 34, 362], [gx - 70, 300]], 0.8, chalk);
    p.c.restore();
    p.rect(bx + bw * 0.3, 452, bw * 0.4, 16, dim("#8a5630"), 0.8);
    if (W > 760) {
      p.oval(W * 0.08, 150, 46, 46, dim("#ffffff"), 1.1);
      p.stroke([[W * 0.08, 150], [W * 0.08, 120]], 1);
      p.stroke([[W * 0.08, 150], [W * 0.08 + 22, 160]], 1);
    }
    // Rows of desks, nearer ones bigger.
    for (const [y, k] of [[690, 0.62], [850, 1]] as const) {
      const dw = 210 * k;
      const gap = 120 * k;
      const n = Math.ceil(W / (dw + gap)) + 1;
      const start = (W - n * (dw + gap) + gap) / 2;
      for (let i = 0; i < n; i++) {
        const x = start + i * (dw + gap);
        for (const lx of [x + 14 * k, x + dw - 26 * k]) p.rect(lx, y + 30 * k, 12 * k, 130 * k, dim("#6b7280"), 0.8);
        p.poly([[x + 16 * k, y], [x + dw - 16 * k, y], [x + dw, y + 34 * k], [x, y + 34 * k]], dim("#e3b06f"), 1);
        p.rect(x, y + 34 * k, dw, 16 * k, dim("#b9803f"), 1);
        if (p.rand() < 0.5) p.poly([[x + dw * 0.3, y + 8 * k], [x + dw * 0.55, y + 6 * k], [x + dw * 0.6, y + 24 * k], [x + dw * 0.3, y + 26 * k]], dim(p.pick(["#e53935", "#2b59c3", "#ffffff"])), 0.7);
      }
    }
  },

  forest(p) {
    sky(p, 760);
    if (!p.night) sun(p, p.W * p.between(0.3, 0.7), 170, 66);
    const back = p.night ? "#24406a" : p.time === "sunset" ? "#a86a72" : "#a7d3b8";
    for (let x = -30; x < p.W; x += p.between(46, 80)) pine(p, x, 720, p.between(300, 430), back, 0, 0.25);
    p.hill(740, 50, 3, p.lit("#8cc07a", 0.15), 0.6);
    for (let x = -20; x < p.W; x += p.between(90, 150)) pine(p, x, 770, p.between(330, 470), "#3f9a5b", 0.7, 0.12);
    p.hill(840, 60, 2.4, p.lit("#6aae5c"), 0.9);
    const trunks = Math.max(2, Math.round(p.W / 420));
    for (let i = 0; i < trunks; i++) {
      const x = ((i + p.between(0.1, 0.9)) / trunks) * p.W;
      tree(p, x, 880, p.between(560, 700), p.pick(["#2f8a4c", "#4fa356", "#3b7d3f"]), 1);
    }
    p.hill(930, 40, 3.2, p.lit("#4c9148"), 1);
    for (let x = 20; x < p.W; x += p.between(120, 240)) bush(p, x, 975, p.between(110, 170), "#3b8544", 0.9);
    for (let i = 0; i < p.W / 60; i++) {
      const x = p.rand() * p.W;
      const y = p.between(930, 990);
      p.stroke([[x - 8, y], [x - 12, y - 24]], 0.6);
      p.stroke([[x, y], [x, y - 32]], 0.6);
      p.stroke([[x + 8, y], [x + 13, y - 22]], 0.6);
    }
  },

  desert(p) {
    sky(p, 640);
    sun(p, p.W * p.between(0.6, 0.85), 220, 100);
    p.hill(640, 40, 2, p.lit("#efd199", 0.35), 0.5);
    const pyramid = (x: number, y: number, h: number) => {
      const w = h * 0.86;
      const edge = x + w * 0.28;
      p.poly([[x - w, y], [x, y - h], [edge, y + h * 0.03]], p.lit("#ecbf73"), 1);
      p.poly([[edge, y + h * 0.03], [x, y - h], [x + w, y - h * 0.01]], p.lit("#c08b46"), 1);
      for (let i = 1; i < 7; i++) {
        const t = i / 7;
        if (p.rand() < 0.75) p.stroke([[x - w * t * 0.92, y - h * (1 - t)], [x - w * t * p.between(0.2, 0.6), y - h * (1 - t)]], 0.35);
      }
    };
    const px = p.W * p.between(0.22, 0.4);
    if (p.W > 520) pyramid(px + 330, 668, 210);
    pyramid(px, 690, 340);
    p.hill(730, 70, 1.6, p.lit("#e8bd77"), 0.9);
    if (p.rand() < 0.75) {
      const x = p.W * p.between(0.7, 0.9);
      palm(p, x, 800, 250, 0.12);
      palm(p, x + 64, 806, 190, -0.1);
    }
    p.hill(850, 90, 1.3, p.lit("#dca95c"), 1);
    p.hill(960, 70, 2.1, p.lit("#c99045"), 1);
    for (let i = 0; i < 6; i++) {
      const x = p.rand() * p.W;
      const y = p.between(880, 980);
      p.c.beginPath();
      p.c.moveTo(x, y);
      p.c.quadraticCurveTo(x + 40, y - 14, x + 90, y);
      p.paint(null, 0.45);
    }
  },

  nile(p) {
    sky(p, 560);
    sun(p, p.W * p.between(0.55, 0.8), 230, 88);
    clouds(p, 120, 220, Math.max(1, Math.round(p.W / 700)), 220, 0.55);
    // The far bank: flat roofs, domes and minarets.
    const bank = 560;
    let x = -20;
    while (x < p.W) {
      const w = p.between(60, 130);
      const h = p.between(50, 170);
      const wall = p.lit(p.pick(["#e0bd8c", "#cfa06d", "#d9c3a0", "#c98d62"]), 0.12);
      if (p.rand() < 0.2) {
        const m = x + w * 0.5;
        p.rect(m - 40, bank - 90, 80, 94, wall, 0.7);
        p.c.beginPath();
        p.c.moveTo(m - 38, bank - 90);
        p.c.bezierCurveTo(m - 44, bank - 150, m - 6, bank - 150, m, bank - 178);
        p.c.bezierCurveTo(m + 6, bank - 150, m + 44, bank - 150, m + 38, bank - 90);
        p.c.closePath();
        p.paint(p.lit("#5f9a8b", 0.1), 0.7);
        const t = m + 62;
        p.rect(t - 9, bank - 230, 18, 234, wall, 0.7);
        p.rect(t - 15, bank - 176, 30, 10, wall, 0.7);
        p.rect(t - 13, bank - 236, 26, 10, wall, 0.7);
        p.poly([[t - 8, bank - 236], [t, bank - 284], [t + 8, bank - 236]], p.lit("#5f9a8b", 0.1), 0.7);
        x += w + 60;
        continue;
      }
      p.rect(x, bank - h, w, h + 4, wall, 0.7);
      for (let r = 0; r < Math.floor(h / 34); r++) for (let k = 0; k < Math.floor(w / 26); k++) p.rect(x + 9 + k * 25, bank - h + 10 + r * 32, 11, 16, windowLight(p), 0.35);
      x += w;
    }
    for (let i = 0; i < p.W / 190; i++) palm(p, p.rand() * p.W, bank + 14, p.between(90, 130), p.between(-0.12, 0.12));
    p.rect(-10, bank + 4, p.W + 20, 24, p.lit("#7fae6a"), 0.7);
    // The river.
    p.rect(-10, bank + 28, p.W + 20, 440, p.lit("#3f9fc4"), 0.8);
    p.rect(-10, bank + 28, p.W + 20, 60, p.lit("#6dbdd8"), 0);
    for (let i = 0; i < p.W / 24; i++) {
      const y = bank + 50 + p.rand() ** 0.8 * 370;
      const k = (y - bank) / 420;
      const wx = p.rand() * p.W;
      p.stroke([[wx, y], [wx + 30 + k * 90, y]], 0.35 + k * 0.5, p.tint(p.lit("#d8f1f8")));
    }
    const felucca = (fx: number, fy: number, k: number) => {
      p.c.beginPath();
      p.c.moveTo(fx - 120 * k, fy - 16 * k);
      p.c.quadraticCurveTo(fx, fy + 44 * k, fx + 130 * k, fy - 26 * k);
      p.c.closePath();
      p.paint(p.lit("#8a4f2c"), 0.6 + k * 0.5);
      p.stroke([[fx - 10 * k, fy - 6 * k], [fx - 18 * k, fy - 150 * k]], 1 + k);
      p.c.beginPath();
      p.c.moveTo(fx - 96 * k, fy - 34 * k);
      p.c.quadraticCurveTo(fx + 40 * k, fy - 130 * k, fx + 96 * k, fy - 330 * k);
      p.c.quadraticCurveTo(fx + 120 * k, fy - 150 * k, fx + 84 * k, fy - 34 * k);
      p.c.closePath();
      p.paint(p.lit("#fbf6e6"), 0.6 + k * 0.5);
      p.stroke([[fx + 30 * k, fy - 120 * k], [fx + 106 * k, fy - 150 * k]], 0.4);
    };
    felucca(p.W * p.between(0.12, 0.35), 700, 0.62);
    if (p.W > 500) felucca(p.W * p.between(0.6, 0.85), 850, 1.05);
  },

  mountains(p) {
    sky(p, 700);
    sun(p, p.W * p.between(0.15, 0.85), 180, 70);
    clouds(p, 140, 300, Math.max(1, Math.round(p.W / 560)), 260, 0.6);
    const range = (base: number, low: number, high: number, step: number, rock: string, far: number, line: number) => {
      const peaks: Point[] = [];
      for (let x = -step * 0.5; x < p.W + step; x += step * p.between(0.7, 1.15)) peaks.push([x, base - p.between(low, high)]);
      for (const [x, y] of peaks) {
        const h = base - y;
        const w = h * p.between(0.75, 0.95);
        p.poly([[x - w, base + 10], [x, y], [x + w, base + 10]], p.lit(rock, far), line);
        p.poly([[x, y], [x + w, base + 10], [x + w * 0.15, base + 10], [x + w * 0.12, y + h * 0.5]], p.lit(darken(rock, 0.25), far), 0);
        // Snow with a ragged edge.
        const s = 0.32;
        p.poly([[x, y], [x + w * s, y + h * s], [x + w * s * 0.5, y + h * s * 0.8], [x + w * 0.05, y + h * s * 1.25], [x - w * s * 0.35, y + h * s * 0.85], [x - w * s, y + h * s]], p.lit("#ffffff", far * 0.5), line * 0.7);
        p.poly([[x - w, base + 10], [x, y], [x + w, base + 10]], null, line);
      }
    };
    range(720, 260, 420, 260, "#93a9c4", 0.45, 0.5);
    range(790, 320, 520, 420, "#7d8fa8", 0.1, 0.95);
    p.hill(820, 50, 2.6, p.lit("#8cc07a"), 0.9);
    for (let x = -10; x < p.W; x += p.between(56, 120)) pine(p, x, 860 + p.rand() * 30, p.between(130, 210), "#2f7f4c", 0.8);
    p.hill(930, 40, 2, p.lit("#69a85c"), 1);
  },

  sea(p) {
    const horizon = 480;
    sky(p, horizon);
    sun(p, p.W * p.between(0.25, 0.75), p.time === "sunset" ? 440 : 200, 90);
    clouds(p, 120, 300, Math.max(2, Math.round(p.W / 480)), 280, 0.6);
    p.rect(-10, horizon, p.W + 20, 340, p.lit("#2f8fbf"), 0.8);
    for (let i = 0; i < 3; i++) p.hill(horizon + 70 + i * 74, 16, 9 - i * 2, p.lit(["#3a9ecb", "#4fb0d6", "#74c6e0"][i]), 0.4, 860);
    const bx = p.W * p.between(0.15, 0.8);
    p.poly([[bx - 56, horizon + 6], [bx + 56, horizon + 6], [bx + 38, horizon + 30], [bx - 40, horizon + 30]], p.lit("#c0392b"), 0.7);
    p.poly([[bx, horizon], [bx, horizon - 110], [bx + 60, horizon - 10]], p.lit("#ffffff"), 0.7);
    p.poly([[bx - 7, horizon], [bx - 7, horizon - 84], [bx - 48, horizon - 8]], p.lit("#ffe9c4"), 0.7);
    // Foam, then sand.
    p.hill(812, 24, 5, "#ffffff", 0.8);
    p.hill(838, 22, 5, p.lit("#f1d79c"), 0.6);
    for (let i = 0; i < p.W / 18; i++) p.oval(p.rand() * p.W, p.between(870, 995), 2.4, 1.8, p.lit("#c79a55"), 0);
    if (p.W > 420) {
      const ux = p.W * p.between(0.68, 0.86);
      p.stroke([[ux, 950], [ux + 24, 690]], 1.8);
      p.c.save();
      p.c.translate(ux + 25, 700);
      p.c.rotate(0.1);
      for (let i = 0; i < 6; i++) {
        const a0 = Math.PI + (i / 6) * Math.PI;
        const a1 = Math.PI + ((i + 1) / 6) * Math.PI;
        p.poly([[0, -92], [Math.cos(a0) * 130, 0], [Math.cos(a1) * 130, 0]], p.lit(i % 2 ? "#ffffff" : "#e4572e"), 0.7);
      }
      p.c.restore();
      const s = ux - 150;
      p.poly([[s - 80, 950], [s + 60, 950], [s + 74, 974], [s - 66, 974]], p.lit("#0e9aa7"), 0.8);
    }
  },

  space(p) {
    const { c, W } = p;
    const g = c.createLinearGradient(0, 0, W, 1000);
    g.addColorStop(0, p.tint("#0b0d26"));
    g.addColorStop(0.5, p.tint("#1b1547"));
    g.addColorStop(1, p.tint("#2b1552"));
    c.fillStyle = g;
    c.fillRect(0, 0, W, 1000);
    // Nebula: soft overlapping clouds.
    for (let i = 0; i < 5; i++) {
      const x = p.rand() * W;
      const y = p.rand() * 800;
      const r = p.between(160, 340);
      const n = c.createRadialGradient(x, y, 0, x, y, r);
      const tone = p.pick(["#7b2d8b", "#2b59c3", "#c2417c", "#1e7f8f"]);
      n.addColorStop(0, `${p.tint(tone).slice(0, 7)}66`);
      n.addColorStop(1, `${p.tint(tone).slice(0, 7)}00`);
      c.fillStyle = n;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    c.fillStyle = p.tint("#ffffff");
    for (let i = 0; i < (W * 1000) / 7000; i++) {
      c.globalAlpha = p.between(0.4, 1);
      c.beginPath();
      c.arc(p.rand() * W, p.rand() * 1000, p.rand() < 0.1 ? 3.6 : p.between(0.9, 2.2), 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
    const planet = (x: number, y: number, r: number, tone: string, ring: boolean) => {
      const half = (from: number, to: number) => {
        c.beginPath();
        c.ellipse(x, y, r * 1.75, r * 0.42, -0.35, from, to);
        c.strokeStyle = p.tint("#07060f");
        c.lineWidth = r * 0.24 + p.line * 1.6;
        c.stroke();
        c.strokeStyle = p.tint("#f3d9a4");
        c.lineWidth = r * 0.24;
        c.stroke();
      };
      if (ring) half(Math.PI, Math.PI * 2);
      c.save();
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.clip();
      p.oval(x, y, r, r, tone, 0);
      for (let i = 0; i < 4; i++) p.oval(x + r * p.between(-0.5, 0.5), y - r * 0.7 + i * r * 0.46, r * p.between(0.6, 1.1), r * 0.1, darken(tone, 0.2), 0);
      p.oval(x + r * 0.55, y + r * 0.3, r * 1.15, r * 1.25, null, 0);
      c.globalAlpha = 0.35;
      c.beginPath();
      c.arc(x, y, r * 1.1, 0, Math.PI * 2);
      c.arc(x - r * 0.45, y - r * 0.35, r * 1.12, 0, Math.PI * 2, true);
      c.fillStyle = p.tint("#050414");
      c.fill();
      c.restore();
      p.oval(x, y, r, r, null, 1.1);
      if (ring) half(0, Math.PI);
    };
    planet(W * p.between(0.62, 0.82), p.between(220, 340), p.between(100, 150), p.pick(["#e4884e", "#d97fa6", "#63b7af"]), true);
    planet(W * p.between(0.1, 0.35), p.between(130, 260), p.between(34, 56), p.pick(["#8fb8e8", "#f2c14e", "#b9a5e0"]), false);
    // Standing on a moon.
    c.beginPath();
    c.moveTo(-20, 1020);
    c.lineTo(-20, 860);
    c.quadraticCurveTo(W / 2, 720, W + 20, 860);
    c.lineTo(W + 20, 1020);
    c.closePath();
    p.paint("#b7b5c9", 1.1);
    const crater = (x: number, y: number, r: number) => {
      p.oval(x, y, r, r * 0.34, "#8f8da6", 0.9);
      p.oval(x + r * 0.08, y + r * 0.07, r * 0.8, r * 0.22, "#6f6d88", 0);
    };
    for (let i = 0; i < Math.max(3, W / 240); i++) crater(p.rand() * W, p.between(880, 985), p.between(24, 70));
  },

  cave(p) {
    const { c, W } = p;
    p.rect(-10, -10, W + 20, 1030, "#1c1830", 0);
    // Light at the far end.
    const lx = W * p.between(0.4, 0.6);
    const glow = p.time === "day" ? "#fff2c2" : p.time === "sunset" ? "#ff9d5c" : "#7fd6d0";
    for (const [r, tone] of [[1, "#2f2850"], [0.76, "#4a3d70"], [0.54, mix(glow, "#4a3d70", 0.55)], [0.34, glow]] as const) {
      c.beginPath();
      const n = 22;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const k = r * p.between(0.92, 1.1);
        const x = lx + Math.cos(a) * W * 0.42 * k;
        const y = 540 + Math.sin(a) * 430 * k;
        if (i) c.lineTo(x, y);
        else c.moveTo(x, y);
      }
      c.closePath();
      p.paint(tone, r === 0.34 ? 0.6 : 0.8, "#0a0814");
    }
    const spikes = (y: number, dir: 1 | -1, tone: string, size: number) => {
      let x = -30;
      while (x < W + 30) {
        const w = size * p.between(0.5, 1.2);
        const h = size * p.between(0.8, 2.6);
        c.beginPath();
        c.moveTo(x, y - dir * 60);
        c.lineTo(x, y);
        c.quadraticCurveTo(x + w * 0.42, y + dir * h * 0.25, x + w * 0.5, y + dir * h);
        c.quadraticCurveTo(x + w * 0.6, y + dir * h * 0.25, x + w, y);
        c.lineTo(x + w, y - dir * 60);
        c.closePath();
        p.paint(tone, 1, "#0a0814");
        x += w * 0.92;
      }
    };
    spikes(40, 1, "#3a3158", 110);
    p.rect(-10, -10, W + 20, 54, "#3a3158", 0);
    p.hill(900, 40, 4, "#3a3158", 1);
    spikes(925, -1, "#4a3f6d", 80);
    p.rect(-10, 920, W + 20, 100, "#4a3f6d", 0);
    if (p.time === "night")
      for (let i = 0; i < 5; i++) {
        const x = p.rand() * W;
        const y = p.between(860, 960);
        p.poly([[x - 16, y], [x - 6, y - 60], [x + 6, y - 74], [x + 16, y]], "#7fe6df", 0.8);
        p.poly([[x + 12, y], [x + 26, y - 38], [x + 34, y]], "#b9f5f0", 0.8);
      }
  },
};

/** Draws a scene with its corner at 0,0. */
export function paintScene(ctx: CanvasRenderingContext2D, el: Pick<SceneElement, "scene" | "time" | "seed" | "width" | "height" | "strokeWidth">, tint: Tint = (c) => c) {
  const k = el.height / 1000;
  if (!(k > 0) || !(el.width > 0)) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, el.width, el.height);
  ctx.clip();
  ctx.scale(k, k);
  const pen = new Pen(ctx, el.width / k, el.time, el.seed, Math.max(0.6, el.strokeWidth) / k, tint);
  DRAW[el.scene]?.(pen);
  ctx.restore();
}
