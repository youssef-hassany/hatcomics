// Head mock-ups: a simple 3D head (ball, jaw, brow and nose lines), the way
// artists construct one, that can be turned to any angle and drawn over.
import { pathOf, type Tint } from "./art";
import { INK } from "./colors";
import { clamp, convexHull, dist, lerp, linePath, resample, smoothPath } from "./geometry";
import type { Build, MockElement, Point } from "./types";

type P3 = [x: number, y: number, z: number];

/** Face measurements. The head is 2 units tall: -1 is the top, 1 the chin. */
type Face = {
  /** Half-widths at the cheekbones, jaw corners and chin. */
  cheek: number;
  jaw: number;
  chin: number;
  jawY: number;
  /** How far the chin and brow stick out. */
  chinZ: number;
  brow: number;
  neck: number;
  eyeY: number;
  eyeW: number;
  eyeH: number;
  noseY: number;
  noseZ: number;
  noseW: number;
  mouthY: number;
  mouthW: number;
  lips: number;
  browW: number;
  browLift: number;
  lashes: boolean;
  skull: number;
  /** Where the neck meets the shoulders. */
  neckY: number;
  /** Forehead, nose, lips and chin from the side: height, depth. */
  profile: Point[];
};

const FACES: Record<Build, Face> = {
  man: {
    cheek: 0.62, jaw: 0.55, chin: 0.24, jawY: 0.58, chinZ: 0.68, brow: 0.8, neck: 0.44,
    eyeY: 0.04, eyeW: 0.15, eyeH: 0.062, noseY: 0.42, noseZ: 1.0, noseW: 0.13, mouthY: 0.64, mouthW: 0.25, lips: 0.05,
    browW: 0.055, browLift: 0.03, lashes: false, skull: 0.72, neckY: 1.5,
    profile: [[-0.66, 0.66], [-0.5, 0.735], [-0.34, 0.785], [-0.17, 0.825], [-0.02, 0.755], [0.12, 0.815], [0.27, 0.905], [0.36, 0.95], [0.42, 0.915], [0.46, 0.8], [0.55, 0.785], [0.6, 0.825], [0.645, 0.785], [0.69, 0.81], [0.76, 0.75], [0.87, 0.79], [0.96, 0.75], [1.02, 0.62]],
  },
  woman: {
    cheek: 0.6, jaw: 0.44, chin: 0.13, jawY: 0.56, chinZ: 0.64, brow: 0.74, neck: 0.31,
    eyeY: 0.06, eyeW: 0.172, eyeH: 0.088, noseY: 0.42, noseZ: 0.93, noseW: 0.095, mouthY: 0.64, mouthW: 0.2, lips: 0.09,
    browW: 0.03, browLift: 0.075, lashes: true, skull: 0.71, neckY: 1.5,
    profile: [[-0.66, 0.66], [-0.5, 0.735], [-0.34, 0.77], [-0.17, 0.76], [-0.02, 0.7], [0.12, 0.75], [0.26, 0.835], [0.35, 0.885], [0.41, 0.85], [0.45, 0.745], [0.55, 0.735], [0.6, 0.79], [0.645, 0.745], [0.69, 0.775], [0.76, 0.705], [0.87, 0.73], [0.95, 0.69], [1.01, 0.56]],
  },
  child: {
    cheek: 0.68, jaw: 0.5, chin: 0.15, jawY: 0.64, chinZ: 0.68, brow: 0.78, neck: 0.27,
    eyeY: 0.22, eyeW: 0.165, eyeH: 0.105, noseY: 0.52, noseZ: 0.86, noseW: 0.08, mouthY: 0.72, mouthW: 0.17, lips: 0.045,
    browW: 0.03, browLift: 0.06, lashes: false, skull: 0.78, neckY: 1.36,
    profile: [[-0.66, 0.66], [-0.45, 0.75], [-0.2, 0.805], [0, 0.795], [0.16, 0.725], [0.3, 0.76], [0.42, 0.815], [0.48, 0.84], [0.53, 0.805], [0.56, 0.735], [0.65, 0.725], [0.69, 0.765], [0.725, 0.73], [0.765, 0.755], [0.82, 0.7], [0.9, 0.715], [0.97, 0.67], [1.02, 0.55]],
  },
};

const SKULL_Y = -0.3;
const SKULL_Z = -0.1;
const SKULL_DEPTH = 0.86;

/** Depth of the face's surface at a point on it. */
function surface(f: Face, x: number, y: number): number {
  const ball = Math.sqrt(Math.max(0, 1 - (x / f.skull) ** 2 - ((y - SKULL_Y) / 0.72) ** 2)) * SKULL_DEPTH + SKULL_Z;
  if (y < -0.2) return ball;
  // Below the brow the face is a gently curved front that narrows to the chin.
  const t = clamp((y + 0.2) / 1.2, 0, 1);
  const front = lerp(f.brow - 0.02, f.chinZ, t ** 1.3);
  const half = y < f.jawY ? lerp(f.cheek * 1.03, f.jaw, clamp((y - 0.1) / (f.jawY - 0.1), 0, 1)) : lerp(f.jaw, f.chin, (y - f.jawY) / (1 - f.jawY));
  const curve = front - (x / half) ** 2 * 0.5;
  const blend = clamp((y + 0.2) / 0.25, 0, 1);
  return lerp(Math.max(ball, 0), curve, blend);
}

export const MOCK_ASPECT: Record<Build, number> = { man: 0.86, woman: 0.8, child: 0.92 };

/** Draws the head filling its box, with the corner at 0,0. */
export function paintMock(ctx: CanvasRenderingContext2D, el: MockElement, tint: Tint = (c) => c) {
  const f = FACES[el.build];
  const yaw = (el.yaw * Math.PI) / 180;
  const pitch = (el.pitch * Math.PI) / 180;
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  /** Turn, then nod. Looking up is a positive pitch. */
  const turn = ([x, y, z]: P3): P3 => {
    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
  };
  const flat = (p: P3): Point => {
    const [x, y] = turn(p);
    return [x, y];
  };

  // --- the solid parts, as clouds of points whose hull is the outline ---
  const skull: Point[] = [];
  for (let i = 0; i <= 16; i++)
    for (let j = 0; j < 28; j++) {
      const a = (i / 16) * Math.PI;
      const b = (j / 28) * Math.PI * 2;
      skull.push(flat([Math.sin(a) * Math.cos(b) * f.skull, SKULL_Y + Math.cos(a) * -0.72, SKULL_Z + Math.sin(a) * Math.sin(b) * SKULL_DEPTH]));
    }
  const jaw: Point[] = [];
  for (const side of [-1, 1]) {
    jaw.push(flat([side * f.cheek, 0.12, 0.34]), flat([side * f.cheek * 0.98, 0.3, 0.24]), flat([side * f.jaw, f.jawY, -0.02]));
    // Rounded line from the jaw corner to the chin.
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const q = 1 - t;
      const mx = el.build === "man" ? f.jaw * 0.86 : f.jaw * 0.78;
      jaw.push(
        flat([
          side * (q * q * f.jaw + 2 * q * t * mx + t * t * f.chin),
          q * q * f.jawY + 2 * q * t * 0.94 + t * t * 1,
          q * q * -0.02 + 2 * q * t * (f.chinZ * 0.5) + t * t * f.chinZ,
        ])
      );
    }
    jaw.push(flat([side * f.chin, 0.92, f.chinZ + 0.04]), flat([side * 0.4, -0.12, f.brow * 0.86]));
  }
  for (let y = -0.2; y <= 1; y += 0.1) jaw.push(flat([0, y, surface(f, 0, y)]));

  const hull = convexHull([...skull, ...jaw]);
  // From the side the face itself is the outline: brow, nose, lips and chin.
  const profile = Math.abs(sy) > 0.93 && cy > -0.4;
  const head = outline(hull, profile ? f.profile.map(([y, z]) => flat([0, y, z])) : null);

  // Fit the drawing in its box whatever the angle: same size, centred.
  const scale = Math.min(el.width / (2 * MOCK_ASPECT[el.build]), el.height / 2.62);
  ctx.save();
  ctx.translate(el.width / 2, el.height * 0.415);
  ctx.scale(scale, scale);
  const line = Math.max(1, el.strokeWidth) / scale;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  const skin = tint(el.backgroundColor === "transparent" ? "#fdf1e4" : el.backgroundColor);
  const ink = tint(el.strokeColor || INK);
  const guide = tint("#4aa3df");
  const fillStroke = (d: string, width = line) => {
    const path = pathOf(d);
    ctx.fillStyle = skin;
    ctx.fill(path);
    ctx.strokeStyle = ink;
    ctx.lineWidth = width;
    ctx.stroke(path);
  };

  // Neck: a column going back into the shoulders.
  const neckTop: P3 = [0, 0.35, -0.22];
  const neckEnd: P3 = [0, f.neckY, -0.4];
  const n0 = flat(neckTop);
  const n1 = flat(neckEnd);
  const w0 = f.neck;
  const w1 = f.neck * 1.08;
  const flare = f.neck * (el.build === "man" ? 1.75 : 1.5);
  const low = Math.max(n1[1], 1.22);
  ctx.beginPath();
  ctx.moveTo(n0[0] - w0, n0[1]);
  ctx.quadraticCurveTo(n1[0] - w1 * 0.92, lerp(n0[1], low, 0.72), n1[0] - flare, low + 0.06);
  ctx.lineTo(n1[0] + flare, low + 0.06);
  ctx.quadraticCurveTo(n1[0] + w1 * 0.92, lerp(n0[1], low, 0.72), n0[0] + w0, n0[1]);
  ctx.closePath();
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(n0[0] - w0, n0[1]);
  ctx.quadraticCurveTo(n1[0] - w1 * 0.92, lerp(n0[1], low, 0.72), n1[0] - flare, low + 0.06);
  ctx.moveTo(n0[0] + w0, n0[1]);
  ctx.quadraticCurveTo(n1[0] + w1 * 0.92, lerp(n0[1], low, 0.72), n1[0] + flare, low + 0.06);
  ctx.strokeStyle = ink;
  ctx.lineWidth = line;
  ctx.stroke();

  /** Ear on one side: a tilted oval standing off the skull. */
  const ear = (side: 1 | -1) => {
    const at: P3 = [side * f.skull * 0.99, 0.14, -0.1];
    const ring: Point[] = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const lobe = Math.sin(a) > 0 ? 0.8 : 1;
      ring.push(flat([at[0] + side * (0.07 + 0.05 * Math.cos(a)), at[1] + Math.sin(a) * 0.21, at[2] - 0.02 + Math.cos(a) * -0.125 * lobe - Math.sin(a) * -0.03]));
    }
    // Seen edge-on there is nothing to draw.
    const xs = ring.map((p) => p[0]);
    if (Math.max(...xs) - Math.min(...xs) < 0.075) return;
    fillStroke(smoothPath(ring, true));
    const inner = ring.map(([x, y]): Point => {
      const [ox, oy] = flat(at);
      return [ox + (x - ox) * 0.62, oy + (y - oy) * 0.6];
    });
    ctx.lineWidth = line * 0.6;
    ctx.stroke(pathOf(smoothPath(inner.slice(4, 13))));
  };
  /** How much each side of the head faces us. */
  const facing = (side: 1 | -1) => turn([side, 0, 0])[2];

  // The far ear goes behind the head, the near one on top of it.
  for (const side of [1, -1] as const) if (facing(side) <= 0.12) ear(side);
  fillStroke(smoothPath(head, true), line * 1.15);
  for (const side of [1, -1] as const) if (facing(side) > 0.12) ear(side);

  // --- everything on the face ---
  const onFace = (x: number, y: number, lift = 0): P3 => [x, y, surface(f, x, y) + lift];
  /** Hidden once the surface turns away from us. */
  const visible = (p: P3) => {
    const e = 0.02;
    const dzdx = (surface(f, p[0] + e, p[1]) - surface(f, p[0] - e, p[1])) / (2 * e);
    const dzdy = (surface(f, p[0], p[1] + e) - surface(f, p[0], p[1] - e)) / (2 * e);
    const len = Math.hypot(dzdx, dzdy, 1);
    return turn([-dzdx / len, -dzdy / len, 1 / len])[2] > 0.09;
  };
  const curve = (pts: P3[], width: number, color: string) => {
    let run: Point[] = [];
    const end = () => {
      if (run.length > 1) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke(pathOf(smoothPath(run)));
      }
      run = [];
    };
    for (const p of pts) {
      if (visible(p)) run.push(flat(p));
      else end();
    }
    end();
  };
  const range = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));

  ctx.save();
  ctx.clip(pathOf(smoothPath(head, true)));
  if (el.lines) {
    ctx.setLineDash([line * 3, line * 2.6]);
    curve(range(-0.98, 0.98, 26).map((y) => onFace(0, y, 0.005)), line * 0.6, guide);
    curve(range(-0.66, 0.66, 26).map((x) => onFace(x, f.eyeY)), line * 0.6, guide);
    curve(range(-0.5, 0.5, 20).map((x) => onFace(x, f.noseY + 0.03)), line * 0.5, guide);
    curve(range(-0.66, 0.66, 26).map((x) => onFace(x, f.eyeY - 0.2)), line * 0.5, guide);
    ctx.setLineDash([]);
  }

  for (const side of [1, -1] as const) {
    const ex = side * 0.29;
    const ey = f.eyeY;
    const mid = onFace(ex, ey);
    if (visible(mid)) {
      // Almond: the outer corner sits a little higher.
      const lid = (up: boolean) =>
        range(-1, 1, 10).map((t) => {
          const x = ex + t * f.eyeW * side;
          const arc = 1 - t * t;
          return onFace(x, ey - t * 0.018 + (up ? -arc * f.eyeH : arc * f.eyeH * 0.72));
        });
      const upper = lid(true);
      const lower = lid(false);
      const white = [...upper.map(flat), ...lower.reverse().map(flat)];
      ctx.fillStyle = tint("#ffffff");
      const eye = pathOf(linePath(white, true));
      ctx.fill(eye);
      ctx.save();
      ctx.clip(eye);
      const iris = range(0, Math.PI * 2, 20).map((a) => flat(onFace(ex + Math.cos(a) * f.eyeH * 0.78, ey - 0.006 + Math.sin(a) * f.eyeH * 0.86)));
      ctx.fillStyle = ink;
      ctx.fill(pathOf(smoothPath(iris, true)));
      ctx.fillStyle = tint("#ffffff");
      const glint = flat(onFace(ex + f.eyeH * 0.24, ey - f.eyeH * 0.34));
      ctx.fill(pathOf(`M${glint[0] - 0.02} ${glint[1]}a.02 .02 0 1 0 .04 0a.02 .02 0 1 0-.04 0Z`));
      ctx.restore();
      curve(upper, line * (f.lashes ? 1.5 : 1.15), ink);
      curve([...lower].reverse(), line * 0.55, ink);
      if (f.lashes) {
        const o = onFace(ex + side * f.eyeW, ey - 0.018);
        const tip: P3 = [o[0] + side * 0.055, o[1] - 0.055, o[2] - 0.03];
        if (visible(o)) {
          ctx.lineWidth = line * 1.2;
          ctx.strokeStyle = ink;
          ctx.stroke(pathOf(linePath([flat(o), flat(tip)])));
        }
      }
    }
    // Eyebrow: thicker towards the nose.
    const by = ey - f.eyeH - 0.09;
    const browTop = range(0, 1, 8).map((t) => onFace(ex + side * lerp(-0.15, 0.19, t), by - Math.sin(t * Math.PI * 0.75) * f.browLift));
    const browLow = range(1, 0, 8).map((t) => onFace(ex + side * lerp(-0.15, 0.19, t), by - Math.sin(t * Math.PI * 0.75) * f.browLift + f.browW * (1 - t * 0.85)));
    if (visible(onFace(ex, by))) {
      ctx.fillStyle = ink;
      ctx.fill(pathOf(linePath([...browTop, ...browLow].filter(visible).map(flat), true)));
    }
  }

  // Mouth: the parting line, and a short line under the lower lip.
  const lip = (y: number, w: number, bow: number) => range(-1, 1, 12).map((t) => onFace(t * w, y + bow * t * t));
  curve(lip(f.mouthY, f.mouthW, -0.015), line, ink);
  curve(lip(f.mouthY + f.lips + 0.035, f.mouthW * 0.42, -0.022), line * 0.6, ink);
  if (f.lips > 0.07) curve(range(-1, 1, 12).map((t) => onFace(t * f.mouthW * 0.72, f.mouthY - f.lips * 0.55 + Math.abs(Math.abs(t) - 0.28) * 0.07)), line * 0.55, ink);
  ctx.restore();

  // Nose: drawn past the edge of the face, so it shows in profile.
  const bridge: P3 = [0, f.eyeY + 0.02, surface(f, 0, f.eyeY)];
  const tip: P3 = [0, f.noseY - 0.05, f.noseZ];
  const base: P3 = [0, f.noseY + 0.04, surface(f, 0, f.noseY) + 0.03];
  const lookRight = Math.sin(yaw);
  if (profile) {
    // The outline already has the nose; add the nostril.
    const side = lookRight > 0 ? -1 : 1;
    const wing = flat([side * f.noseW * 0.9, f.noseY - 0.01, surface(f, f.noseW, f.noseY) + 0.07]);
    const out = Math.sign(lookRight);
    ctx.strokeStyle = ink;
    ctx.lineWidth = line * 0.8;
    ctx.stroke(pathOf(smoothPath([[wing[0] + out * 0.02, wing[1] - 0.075], [wing[0] - out * 0.022, wing[1] - 0.02], [wing[0] + out * 0.012, wing[1] + 0.03], [wing[0] + out * 0.07, wing[1] + 0.02]])));
  } else if (cy > -0.15) {
    const t2 = flat(tip);
    const b2 = flat(base);
    const br = flat(bridge);
    if (Math.abs(lookRight) > 0.16) {
      const side = lookRight > 0 ? -1 : 1;
      const wing = flat([side * f.noseW * 0.95, f.noseY, surface(f, f.noseW, f.noseY) + 0.03]);
      // The far side of the nose is its outline; paint over the face's edge behind it.
      ctx.fillStyle = skin;
      ctx.fill(pathOf(linePath([br, t2, b2, wing], true)));
      ctx.strokeStyle = ink;
      ctx.lineWidth = line;
      const mid: Point = [lerp(br[0], t2[0], 0.6) - lookRight * 0.035, lerp(br[1], t2[1], 0.6)];
      ctx.stroke(pathOf(smoothPath([[lerp(br[0], t2[0], 0.12), lerp(br[1], t2[1], 0.12)], mid, t2, [lerp(t2[0], b2[0], 0.7), b2[1] + 0.012], [lerp(b2[0], wing[0], 0.3), b2[1] + 0.012]])));
      ctx.lineWidth = line * 0.8;
      ctx.stroke(pathOf(smoothPath([[wing[0] - side * -0.02, wing[1] - 0.07], [wing[0] + side * 0.022, wing[1] - 0.01], [lerp(wing[0], b2[0], 0.35), wing[1] + 0.045]])));
    } else {
      ctx.strokeStyle = ink;
      ctx.lineWidth = line * 0.9;
      const wing = (side: 1 | -1) => flat([side * f.noseW, f.noseY, surface(f, f.noseW, f.noseY) + 0.03]);
      const l = wing(-1);
      const r = wing(1);
      ctx.stroke(pathOf(smoothPath([[l[0] + 0.01, l[1] - 0.05], l, [lerp(l[0], b2[0], 0.45), b2[1]], [b2[0], b2[1] + 0.02], [lerp(r[0], b2[0], 0.45), b2[1]], r, [r[0] - 0.01, r[1] - 0.05]])));
    }
  }
  ctx.restore();
}

/** An even, smooth outline; `front` replaces the part of the hull the face covers. */
function outline(hull: Point[], front: Point[] | null): Point[] {
  const even = resample([...hull, hull[0]], 45).slice(0, -1);
  if (!front) return even;
  const a = front[0];
  const b = front[front.length - 1];
  const len = dist(a, b);
  const u: Point = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const centre: Point = [hull.reduce((s, p) => s + p[0], 0) / hull.length, hull.reduce((s, p) => s + p[1], 0) / hull.length];
  const across = (p: Point) => (p[0] - a[0]) * -u[1] + (p[1] - a[1]) * u[0];
  const inner = Math.sign(across(centre));
  const covered = (p: Point) => {
    const t = (p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1];
    return t > -0.05 && t < len + 0.06 && across(p) * inner < 0.12;
  };
  const start = even.findIndex((p, i) => covered(p) && !covered(even[(i + even.length - 1) % even.length]));
  if (start < 0) return even;
  const rest: Point[] = [];
  for (let i = 0; i < even.length; i++) {
    const p = even[(start + i) % even.length];
    if (!covered(p)) rest.push(p);
  }
  const face = dist(rest[rest.length - 1], a) < dist(rest[rest.length - 1], b) ? front : [...front].reverse();
  return [...rest, ...face];
}

/** The ways of turning a head people reach for most. */
export const MOCK_ANGLES: { label: string; yaw: number; pitch: number }[] = [
  { label: "Front", yaw: 0, pitch: 0 },
  { label: "Three-quarter", yaw: 35, pitch: 0 },
  { label: "Side", yaw: 85, pitch: 0 },
  { label: "Looking up", yaw: 25, pitch: 28 },
  { label: "Looking down", yaw: 25, pitch: -28 },
  { label: "From behind", yaw: 150, pitch: 0 },
];
