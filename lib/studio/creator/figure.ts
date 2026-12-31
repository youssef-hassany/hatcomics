// A person you pose by dragging their hands, feet, knees and head. Limbs keep
// their length: a dragged hand bends the elbow (two-bone inverse kinematics).
import { paintPeepHead, pathOf, HEAD_CENTER, HEAD_HEIGHT, type Tint } from "./art";
import { INK, darken } from "./colors";
import { boundsOf, clamp, dist, lerp, linePath, rotate, smoothPath } from "./geometry";
import type { Build, FigureElement, Joint, Limb, Point } from "./types";

type Pose = Record<Joint, Point>;

/** Lengths as shares of the standing height. */
type Body = {
  head: number;
  neck: number;
  torso: number;
  upper: number;
  fore: number;
  thigh: number;
  shin: number;
  shoulders: number;
  hips: number;
  /** Half-widths of the trunk at the chest, waist and hips. */
  trunk: [chest: number, waist: number, hip: number];
  arm: [shoulder: number, elbow: number, wrist: number];
  leg: [hip: number, knee: number, ankle: number];
  hand: number;
  foot: number;
};

const BODIES: Record<Build, Body> = {
  man: {
    head: 0.158, neck: 0.115, torso: 0.285, upper: 0.165, fore: 0.15, thigh: 0.235, shin: 0.225,
    shoulders: 0.102, hips: 0.045, trunk: [0.094, 0.072, 0.074],
    arm: [0.041, 0.032, 0.022], leg: [0.056, 0.04, 0.027], hand: 0.029, foot: 0.088,
  },
  woman: {
    head: 0.156, neck: 0.113, torso: 0.275, upper: 0.158, fore: 0.145, thigh: 0.245, shin: 0.225,
    shoulders: 0.081, hips: 0.046, trunk: [0.076, 0.055, 0.078],
    arm: [0.032, 0.026, 0.018], leg: [0.056, 0.037, 0.023], hand: 0.025, foot: 0.076,
  },
  child: {
    head: 0.225, neck: 0.148, torso: 0.26, upper: 0.14, fore: 0.125, thigh: 0.19, shin: 0.185,
    shoulders: 0.085, hips: 0.045, trunk: [0.08, 0.077, 0.079],
    arm: [0.037, 0.032, 0.024], leg: [0.05, 0.04, 0.029], hand: 0.031, foot: 0.082,
  },
};

const rad = (deg: number) => (deg * Math.PI) / 180;
/** Limb directions: 0 hangs straight down, 90 points right, 180 up. */
const down = (deg: number): Point => [Math.sin(rad(deg)), Math.cos(rad(deg))];
const go = (from: Point, dir: Point, len: number): Point => [from[0] + dir[0] * len, from[1] + dir[1] * len];

// ---------------------------------------------------------------------------
// Poses
// ---------------------------------------------------------------------------

export type PosePreset = {
  id: string;
  label: string;
  view: "front" | "side";
  lean: number;
  /** Extra tilt of the head. */
  head: number;
  armR: [number, number];
  armL: [number, number];
  legR: [number, number];
  legL: [number, number];
  behind: Limb[];
};

export const POSES: PosePreset[] = [
  { id: "stand", label: "Standing", view: "front", lean: 0, head: 0, armR: [14, 6], armL: [-14, -6], legR: [6, 3], legL: [-6, -3], behind: [] },
  { id: "hips", label: "Hands on hips", view: "front", lean: 0, head: 0, armR: [46, -52], armL: [-46, 52], legR: [11, 6], legL: [-11, -6], behind: [] },
  { id: "wave", label: "Waving", view: "front", lean: -3, head: 5, armR: [118, 172], armL: [-16, -4], legR: [7, 3], legL: [-5, -2], behind: [] },
  { id: "cheer", label: "Cheering", view: "front", lean: 0, head: 0, armR: [142, 166], armL: [-142, -166], legR: [16, 8], legL: [-16, -8], behind: [] },
  { id: "point", label: "Pointing", view: "side", lean: 2, head: 0, armR: [86, 90], armL: [-14, 4], legR: [16, 6], legL: [-12, -14], behind: ["armL", "legL"] },
  { id: "think", label: "Thinking", view: "side", lean: 5, head: 10, armR: [66, 188], armL: [30, 86], legR: [10, 2], legL: [-7, -12], behind: ["armL", "legL"] },
  { id: "walk", label: "Walking", view: "side", lean: 3, head: 0, armR: [-30, -8], armL: [28, 58], legR: [28, 14], legL: [-18, -42], behind: ["armL", "legL"] },
  { id: "run", label: "Running", view: "side", lean: 17, head: -8, armR: [-62, 26], armL: [52, 138], legR: [82, 6], legL: [-26, -98], behind: ["armL", "legL"] },
  { id: "jump", label: "Jumping", view: "side", lean: 10, head: -8, armR: [128, 156], armL: [104, 138], legR: [72, -26], legL: [-28, -92], behind: ["armL", "legL"] },
  { id: "punch", label: "Punching", view: "side", lean: 14, head: -8, armR: [84, 90], armL: [-34, 74], legR: [50, 4], legL: [-38, -52], behind: ["armL", "legL"] },
  { id: "kick", label: "Kicking", view: "side", lean: -24, head: 14, armR: [-34, 48], armL: [44, 112], legR: [98, 102], legL: [2, -8], behind: ["armL", "legL"] },
  { id: "fly", label: "Flying", view: "side", lean: 72, head: -56, armR: [98, 100], armL: [-58, -76], legR: [-66, -78], legL: [-78, -112], behind: ["armL", "legL"] },
  { id: "land", label: "Hero landing", view: "side", lean: 34, head: -22, armR: [8, 4], armL: [-84, -100], legR: [94, -12], legL: [-14, -98], behind: ["armL", "legL"] },
  { id: "sit", label: "Sitting", view: "side", lean: -3, head: 0, armR: [18, 74], armL: [26, 82], legR: [90, 2], legL: [84, -4], behind: ["armL", "legL"] },
  { id: "kneel", label: "Kneeling", view: "side", lean: 4, head: 0, armR: [32, 66], armL: [18, 48], legR: [86, 0], legL: [4, -92], behind: ["armL", "legL"] },
  { id: "sad", label: "Sad", view: "side", lean: 12, head: 24, armR: [6, 12], armL: [14, 20], legR: [8, -2], legL: [-3, -10], behind: ["armL", "legL"] },
  { id: "scared", label: "Scared", view: "front", lean: -7, head: -3, armR: [40, 176], armL: [-44, -168], legR: [20, -14], legL: [-6, -22], behind: [] },
  { id: "fall", label: "Falling", view: "side", lean: -52, head: -12, armR: [112, 128], armL: [146, 112], legR: [74, 46], legL: [98, 70], behind: ["armL", "legL"] },
  { id: "lie", label: "Lying down", view: "side", lean: -88, head: -2, armR: [84, 92], armL: [72, 88], legR: [89, 91], legL: [96, 78], behind: ["armL", "legL"] },
];

/** Joint positions for a pose, in units of the standing height, hips at 0,0. */
function buildPose(p: PosePreset, build: Build): Pose {
  const b = BODIES[build];
  const f = p.view === "front" ? 1 : 0.34;
  const up: Point = [Math.sin(rad(p.lean)), -Math.cos(rad(p.lean))];
  const side: Point = [-up[1], up[0]];
  const hips: Point = [0, 0];
  const neck = go(hips, up, b.torso);
  const chest = go(hips, up, b.torso * 0.62);
  const top = go(neck, up, -b.arm[0] * 0.75);
  const headUp: Point = [Math.sin(rad(p.lean + p.head)), -Math.cos(rad(p.lean + p.head))];
  const shoulderR = go(top, side, b.shoulders * f);
  const shoulderL = go(top, side, -b.shoulders * f);
  const hipR = go(hips, side, b.hips * f);
  const hipL = go(hips, side, -b.hips * f);
  const elbowR = go(shoulderR, down(p.armR[0]), b.upper);
  const elbowL = go(shoulderL, down(p.armL[0]), b.upper);
  const kneeR = go(hipR, down(p.legR[0]), b.thigh);
  const kneeL = go(hipL, down(p.legL[0]), b.thigh);
  return {
    hips,
    chest,
    neck,
    head: go(neck, headUp, b.neck),
    shoulderR,
    shoulderL,
    elbowR,
    elbowL,
    handR: go(elbowR, down(p.armR[1]), b.fore),
    handL: go(elbowL, down(p.armL[1]), b.fore),
    hipR,
    hipL,
    kneeR,
    kneeL,
    footR: go(kneeR, down(p.legR[1]), b.shin),
    footL: go(kneeL, down(p.legL[1]), b.shin),
  };
}

const JOINTS: Joint[] = [
  "head", "neck", "chest", "hips", "shoulderL", "elbowL", "handL", "shoulderR", "elbowR", "handR",
  "hipL", "kneeL", "footL", "hipR", "kneeR", "footR",
];

/** Room each joint needs around it, as a share of the height. */
function jointRadius(joint: Joint, build: Build): number {
  const b = BODIES[build];
  if (joint === "head") return b.head * 0.72;
  if (joint.startsWith("foot")) return b.foot * 0.95;
  if (joint.startsWith("hand")) return b.hand * 1.6;
  if (joint === "hips" || joint === "chest") return b.trunk[2];
  return b.leg[0];
}

const mapPose = (pose: Pose, fn: (p: Point, j: Joint) => Point): Pose =>
  Object.fromEntries(JOINTS.map((j) => [j, fn(pose[j], j)])) as Pose;

/** Joints in the element's own units, unmirrored. */
export const poseOf = (el: FigureElement): Pose => mapPose(el.joints, ([x, y]) => [x * el.width, y * el.height]);

/**
 * Element fields for joints at these positions. `origin` is where 0,0 of the
 * pose sits on the page (before mirroring).
 */
function fieldsFor(pose: Pose, size: number, build: Build) {
  const box = boundsOf(
    JOINTS.flatMap((j): Point[] => {
      const r = jointRadius(j, build) * size;
      const [x, y] = pose[j];
      return [[x - r, y - r], [x + r, y + r]];
    })
  );
  const joints = mapPose(pose, ([x, y]) => [
    Math.round(((x - box.x) / box.width) * 1e5) / 1e5,
    Math.round(((y - box.y) / box.height) * 1e5) / 1e5,
  ]);
  return { box, joints };
}

/** Size and joints of a new figure, `size` units tall when standing. */
export function newFigure(poseId: string, build: Build, size: number) {
  const preset = POSES.find((p) => p.id === poseId) ?? POSES[0];
  const pose = mapPose(buildPose(preset, build), ([x, y]) => [x * size, y * size]);
  const { box, joints } = fieldsFor(pose, size, build);
  return { width: box.width, height: box.height, joints, size, view: preset.view, behind: preset.behind };
}

/** The element with new joint positions: its box grows or shrinks to fit them. */
function withPose(el: FigureElement, pose: Pose): Partial<FigureElement> {
  const { box, joints } = fieldsFor(pose, el.size, el.build);
  // The box's corner moved in the figure's own frame; turn that into page space.
  const flip = el.scale[0] < 0;
  const left = flip ? el.width - box.x - box.width : box.x;
  const centre: Point = [left + box.width / 2 - el.width / 2, box.y + box.height / 2 - el.height / 2];
  const [dx, dy] = rotate(centre, [0, 0], el.angle);
  return {
    x: el.x + el.width / 2 + dx - box.width / 2,
    y: el.y + el.height / 2 + dy - box.height / 2,
    width: box.width,
    height: box.height,
    joints,
  };
}

/** Swap in a ready pose, keeping the hips where they are. */
export function applyPose(el: FigureElement, poseId: string): Partial<FigureElement> {
  const preset = POSES.find((p) => p.id === poseId) ?? POSES[0];
  const hips = poseOf(el).hips;
  const pose = mapPose(buildPose(preset, el.build), ([x, y]) => [hips[0] + x * el.size, hips[1] + y * el.size]);
  return { ...withPose({ ...el }, pose), view: preset.view, behind: preset.behind };
}

/** Same pose for a different build: limbs change length, angles stay. */
export function applyBuild(el: FigureElement, build: Build): Partial<FigureElement> {
  const p = poseOf(el);
  const b = BODIES[build];
  const s = el.size;
  const along = (a: Point, c: Point, len: number, from: Point): Point => {
    const d = dist(a, c) || 1;
    return [from[0] + ((c[0] - a[0]) / d) * len, from[1] + ((c[1] - a[1]) / d) * len];
  };
  const old = BODIES[el.build];
  const hips = p.hips;
  const neck = along(p.hips, p.neck, b.torso * s, hips);
  const chest = along(p.hips, p.chest, b.torso * 0.62 * s, hips);
  const shoulder = (j: "shoulderL" | "shoulderR"): Point => {
    const k = b.shoulders / old.shoulders;
    return [neck[0] + (p[j][0] - p.neck[0]) * k, neck[1] + (p[j][1] - p.neck[1]) * k];
  };
  const hip = (j: "hipL" | "hipR"): Point => {
    const k = b.hips / old.hips;
    return [hips[0] + (p[j][0] - p.hips[0]) * k, hips[1] + (p[j][1] - p.hips[1]) * k];
  };
  const shoulderL = shoulder("shoulderL");
  const shoulderR = shoulder("shoulderR");
  const hipL = hip("hipL");
  const hipR = hip("hipR");
  const elbowL = along(p.shoulderL, p.elbowL, b.upper * s, shoulderL);
  const elbowR = along(p.shoulderR, p.elbowR, b.upper * s, shoulderR);
  const kneeL = along(p.hipL, p.kneeL, b.thigh * s, hipL);
  const kneeR = along(p.hipR, p.kneeR, b.thigh * s, hipR);
  const next: Pose = {
    hips, neck, chest, shoulderL, shoulderR, hipL, hipR, elbowL, elbowR, kneeL, kneeR,
    head: along(p.neck, p.head, b.neck * s, neck),
    handL: along(p.elbowL, p.handL, b.fore * s, elbowL),
    handR: along(p.elbowR, p.handR, b.fore * s, elbowR),
    footL: along(p.kneeL, p.footL, b.shin * s, kneeL),
    footR: along(p.kneeR, p.footR, b.shin * s, kneeR),
  };
  return { ...withPose({ ...el, build }, next), build };
}

// ---------------------------------------------------------------------------
// Dragging joints
// ---------------------------------------------------------------------------

/** Joints that have a handle on the page. */
export const HANDLES: Joint[] = ["head", "neck", "hips", "elbowL", "handL", "elbowR", "handR", "kneeL", "footL", "kneeR", "footR"];

/** Bend a two-part limb so its end reaches the target. */
function reach(root: Point, joint: Point, end: Point, target: Point, a: number, b: number): [Point, Point] {
  const d = clamp(dist(root, target), Math.abs(a - b) + 0.001, a + b - 0.001);
  const dir = Math.atan2(target[1] - root[1], target[0] - root[0]);
  // Keep bending the way it already bends.
  const side = Math.sign((joint[0] - root[0]) * (end[1] - root[1]) - (joint[1] - root[1]) * (end[0] - root[0])) || 1;
  const inner = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  const angle = dir - side * inner;
  const mid: Point = [root[0] + Math.cos(angle) * a, root[1] + Math.sin(angle) * a];
  return [mid, [root[0] + Math.cos(dir) * d, root[1] + Math.sin(dir) * d]];
}

const angleOf = (a: Point, b: Point) => Math.atan2(b[1] - a[1], b[0] - a[0]);

/** Move one joint to a point in the element's own units (mirroring undone). */
export function dragJoint(el: FigureElement, joint: Joint, to: Point): Partial<FigureElement> {
  const p = poseOf(el);
  const b = BODIES[el.build];
  const s = el.size;
  const limb = (root: Joint, mid: Joint, end: Joint, a: number, c: number) => {
    const [m, e] = reach(p[root], p[mid], p[end], to, a * s, c * s);
    p[mid] = m;
    p[end] = e;
  };
  const swing = (root: Joint, mid: Joint, end: Joint, len: number) => {
    const before = angleOf(p[root], p[mid]);
    const after = angleOf(p[root], to);
    p[end] = rotate(p[end], p[root], after - before);
    p[mid] = [p[root][0] + Math.cos(after) * len * s, p[root][1] + Math.sin(after) * len * s];
  };
  switch (joint) {
    case "handL": limb("shoulderL", "elbowL", "handL", b.upper, b.fore); break;
    case "handR": limb("shoulderR", "elbowR", "handR", b.upper, b.fore); break;
    case "footL": limb("hipL", "kneeL", "footL", b.thigh, b.shin); break;
    case "footR": limb("hipR", "kneeR", "footR", b.thigh, b.shin); break;
    case "elbowL": swing("shoulderL", "elbowL", "handL", b.upper); break;
    case "elbowR": swing("shoulderR", "elbowR", "handR", b.upper); break;
    case "kneeL": swing("hipL", "kneeL", "footL", b.thigh); break;
    case "kneeR": swing("hipR", "kneeR", "footR", b.thigh); break;
    case "head": {
      // A neck only bends so far.
      const base = angleOf(p.hips, p.neck);
      let turn = angleOf(p.neck, to) - base;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      const a = base + clamp(turn, -1.15, 1.15);
      p.head = [p.neck[0] + Math.cos(a) * b.neck * s, p.neck[1] + Math.sin(a) * b.neck * s];
      break;
    }
    case "neck": {
      // Lean the whole upper body from the hips.
      const by = angleOf(p.hips, to) - angleOf(p.hips, p.neck);
      for (const j of ["chest", "neck", "head", "shoulderL", "shoulderR", "elbowL", "elbowR", "handL", "handR"] as Joint[])
        p[j] = rotate(p[j], p.hips, by);
      break;
    }
    case "hips": {
      // Hands follow, feet stay planted: crouch, sit, stretch.
      const dx = to[0] - p.hips[0];
      const dy = to[1] - p.hips[1];
      const feet = { L: p.footL, R: p.footR };
      for (const j of JOINTS) if (!j.startsWith("foot")) p[j] = [p[j][0] + dx, p[j][1] + dy];
      for (const k of ["L", "R"] as const) {
        const [m, e] = reach(p[`hip${k}`], p[`knee${k}`], [p[`foot${k}`][0] + dx, p[`foot${k}`][1] + dy], feet[k], b.thigh * s, b.shin * s);
        p[`knee${k}`] = m;
        p[`foot${k}`] = e;
      }
      break;
    }
  }
  return withPose(el, p);
}

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------

export const FIGURE_COLORS: Record<string, string> = {
  skin: "#f0c29b",
  hair: "#3b2314",
  top: "#e4572e",
  bottom: "#2b59c3",
  shoes: "#f4f4f5",
  cape: "#c0392b",
  gloves: "#c0392b",
  trunks: "#ffd23f",
  wood: "#ecd9bf",
};

/** Colour slots an outfit uses. */
export function figureSlots(el: Pick<FigureElement, "outfit" | "head">): string[] {
  if (el.outfit === "mannequin") return ["wood"];
  const base = ["skin", ...(el.head?.hair ? ["hair"] : []), "top"];
  if (el.outfit === "hero") return [...base, "bottom", "gloves", "cape", "trunks"];
  if (el.outfit === "dress") return [...base, "shoes"];
  return [...base, "bottom", "shoes"];
}

const circle = (c: Point, r: number) => `M${(c[0] - r).toFixed(2)} ${c[1].toFixed(2)}a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(r * 2).toFixed(2)} 0a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(-r * 2).toFixed(2)} 0Z`;

/** Two circles joined by their outer tangents. */
function capsule(a: Point, ra: number, b: Point, rb: number): string {
  const d = dist(a, b);
  if (d <= Math.abs(ra - rb) + 0.01) return ra > rb ? circle(a, ra) : circle(b, rb);
  const base = angleOf(a, b);
  const t = Math.acos(clamp((ra - rb) / d, -1, 1));
  const at = (c: Point, r: number, ang: number): Point => [c[0] + Math.cos(ang) * r, c[1] + Math.sin(ang) * r];
  const f = (p: Point) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`;
  const bigA = t > Math.PI / 2 ? 0 : 1;
  return `M${f(at(a, ra, base + t))}A${ra.toFixed(2)} ${ra.toFixed(2)} 0 ${bigA} 1 ${f(at(a, ra, base - t))}L${f(at(b, rb, base - t))}A${rb.toFixed(2)} ${rb.toFixed(2)} 0 ${1 - bigA} 1 ${f(at(b, rb, base + t))}Z`;
}

type Part = { d: string; fill: string };

/** Draw parts as one shape: a shared outline first, the colours on top. */
function group(ctx: CanvasRenderingContext2D, parts: Part[], line: number, ink: string, tint: Tint) {
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = ctx.fillStyle = tint(ink);
  ctx.lineWidth = line * 2;
  for (const p of parts) {
    const path = pathOf(p.d);
    ctx.stroke(path);
    ctx.fill(path);
  }
  for (const p of parts) {
    ctx.fillStyle = tint(p.fill);
    ctx.fill(pathOf(p.d));
  }
}

const along = (a: Point, b: Point, t: number): Point => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

/** Draws a figure with its corner at 0,0. False while the head's art is loading. */
export function paintFigure(ctx: CanvasRenderingContext2D, el: FigureElement, tint: Tint = (c) => c): boolean {
  const p = poseOf(el);
  const b = BODIES[el.build];
  const s = el.size;
  const ink = el.strokeColor || INK;
  const line = Math.max(1, el.strokeWidth);
  const c = (slot: string) => el.colors[slot] ?? FIGURE_COLORS[slot];
  const doll = el.outfit === "mannequin";
  const hero = el.outfit === "hero";
  const skin = doll ? c("wood") : c("skin");
  const top = doll ? c("wood") : c("top");
  const legs = doll ? c("wood") : el.outfit === "dress" ? skin : c("bottom");
  const shoes = doll ? c("wood") : hero ? c("gloves") : c("shoes");
  let ready = true;

  ctx.save();
  if (el.scale[0] < 0) {
    ctx.translate(el.width, 0);
    ctx.scale(-1, 1);
  }

  const torsoAngle = angleOf(p.hips, p.neck);
  const up: Point = [Math.cos(torsoAngle), Math.sin(torsoAngle)];
  const side: Point = [-up[1], up[0]];
  const wide = el.view === "front" ? 1 : 0.74;
  /** A point on the trunk: `t` from hips (0) to neck (1), `w` sideways. */
  const trunk = (t: number, w: number): Point => {
    const m = along(p.hips, p.neck, t);
    return [m[0] + side[0] * w * s, m[1] + side[1] * w * s];
  };

  // --- limbs ---
  const foot = (k: "L" | "R"): string => {
    const ankle = p[`foot${k}`];
    const shin = angleOf(p[`knee${k}`], ankle);
    const out = el.view === "front" && k === "L" ? 1 : -1;
    // Feet stand square to the shin, a little less so when seen from the front.
    const dir = shin + out * (Math.PI / 2) * (el.view === "front" ? 0.74 : 0.96);
    const len = b.foot * s * (el.view === "front" ? 0.72 : 1);
    const r = b.leg[2] * s;
    const drop: Point = [ankle[0] + Math.cos(shin) * r * 0.55, ankle[1] + Math.sin(shin) * r * 0.55];
    const heel: Point = [drop[0] - Math.cos(dir) * r * 0.35, drop[1] - Math.sin(dir) * r * 0.35];
    const toe: Point = [heel[0] + Math.cos(dir) * len, heel[1] + Math.sin(dir) * len];
    return capsule(heel, r * 1.02, toe, r * 0.74);
  };
  const leg = (k: "L" | "R"): Part[] => {
    const [hip, knee, ankle] = [p[`hip${k}`], p[`knee${k}`], p[`foot${k}`]];
    const [r0, r1, r2] = b.leg.map((r) => r * s);
    const parts: Part[] = [
      { d: capsule(knee, r1, ankle, r2), fill: legs },
      { d: capsule(hip, r0, knee, r1), fill: legs },
    ];
    if (hero) parts.push({ d: capsule(along(knee, ankle, 0.42), lerp(r1, r2, 0.42) * 1.12, ankle, r2 * 1.06), fill: shoes });
    // Boots and bare feet carry on from the leg; other shoes have their own edge.
    if (hero || doll) parts.push({ d: foot(k), fill: shoes });
    return parts;
  };
  const shoe = (k: "L" | "R") => {
    if (!hero && !doll) group(ctx, [{ d: foot(k), fill: shoes }], line, ink, tint);
  };
  const hand = (k: "L" | "R"): string => {
    const wrist = p[`hand${k}`];
    const dir = angleOf(p[`elbow${k}`], wrist);
    const r = b.hand * s;
    return capsule(wrist, r * 0.72, [wrist[0] + Math.cos(dir) * r * 1.15, wrist[1] + Math.sin(dir) * r * 1.15], r * 0.9);
  };
  const thumb = (k: "L" | "R"): string => {
    const wrist = p[`hand${k}`];
    const dir = angleOf(p[`elbow${k}`], wrist);
    const turn = dir + (k === "R" ? -1 : 1) * (el.view === "front" ? 0.95 : -0.95);
    const r = b.hand * s;
    const at: Point = [wrist[0] + Math.cos(dir) * r * 0.45, wrist[1] + Math.sin(dir) * r * 0.45];
    return capsule(at, r * 0.42, [at[0] + Math.cos(turn) * r * 1.25, at[1] + Math.sin(turn) * r * 1.25], r * 0.32);
  };
  const arm = (k: "L" | "R") => {
    const [sh, elbow, wrist] = [p[`shoulder${k}`], p[`elbow${k}`], p[`hand${k}`]];
    const [r0, r1, r2] = b.arm.map((r) => r * s);
    const bare = hero ? top : skin;
    const mitt = hero ? c("gloves") : skin;
    const parts: Part[] = [
      { d: thumb(k), fill: mitt },
      { d: hand(k), fill: mitt },
      { d: capsule(elbow, r1, wrist, r2), fill: bare },
      { d: capsule(sh, r0, elbow, r1), fill: bare },
    ];
    if (hero) parts.push({ d: capsule(along(elbow, wrist, 0.36), lerp(r1, r2, 0.36) * 1.16, wrist, r2 * 1.12), fill: mitt });
    group(ctx, parts, line, ink, tint);
    if (!hero && !doll) {
      // Short sleeve, with its own edge.
      const cuff = along(sh, elbow, 0.62);
      group(ctx, [{ d: capsule(sh, r0 * 1.03, cuff, lerp(r0, r1, 0.62) * 1.16), fill: top }], line, ink, tint);
    }
    if (doll) {
      ctx.lineWidth = line * 0.8;
      ctx.strokeStyle = tint(ink);
      ctx.stroke(pathOf(circle(elbow, r1 * 0.62)));
    }
    // Where the arm meets the body there is no line at the top of the shoulder.
    ctx.save();
    ctx.clip(pathOf(chestShape));
    ctx.fillStyle = tint(top);
    const inside = along(sh, along(p.neck, p.chest, 0.3), 0.16);
    ctx.fill(pathOf(circle(inside, r0 * 0.98)));
    ctx.restore();
  };

  // --- trunk ---
  const [chestW, waistW, hipW] = [b.trunk[0] * wide, b.trunk[1] * wide, b.trunk[2] * wide];
  const sR = p.shoulderR;
  const sL = p.shoulderL;
  const r0 = b.arm[0] * s;
  const capR: Point = [sR[0] + up[0] * r0 * 0.92, sR[1] + up[1] * r0 * 0.92];
  const capL: Point = [sL[0] + up[0] * r0 * 0.92, sL[1] + up[1] * r0 * 0.92];
  const neckW = b.arm[0] * 0.95;
  const bust = el.build === "woman" ? 1.05 : 1;
  const chestShape = smoothPath(
    [
      trunk(1.01, -neckW), trunk(1.01, neckW), capR,
      [sR[0] + side[0] * r0 * 0.5, sR[1] + side[1] * r0 * 0.5],
      trunk(0.62, chestW * bust), trunk(0.34, waistW), trunk(0.1, hipW * 0.97), trunk(-0.06, hipW),
      trunk(-0.09, 0), trunk(-0.06, -hipW), trunk(0.1, -hipW * 0.97), trunk(0.34, -waistW), trunk(0.62, -chestW * bust),
      [sL[0] - side[0] * r0 * 0.5, sL[1] - side[1] * r0 * 0.5],
      capL,
    ],
    true,
    0.85
  );
  const pelvis = smoothPath(
    [trunk(0.2, -waistW * 1.04), trunk(0.2, waistW * 1.04), trunk(0.02, hipW * 1.02), trunk(-0.16, hipW * 0.86), trunk(-0.24, 0), trunk(-0.16, -hipW * 0.86), trunk(0.02, -hipW * 1.02)],
    true,
    0.9
  );

  if (hero) {
    // The cape hangs from the shoulders and trails away from the lean.
    const back = el.view === "side" ? -1 : 0;
    const tail = (w: number, len: number): Point => {
      const m = along(p.hips, p.neck, 1);
      const hang: Point = [-up[0] * 0.75 + back * 0.42 * Math.abs(up[1]), Math.abs(up[1]) * 0.75 + 0.25];
      const n = Math.hypot(hang[0], hang[1]);
      const h: Point = [hang[0] / n, hang[1] / n];
      return [m[0] + h[0] * len * s - h[1] * w * s, m[1] + h[1] * len * s + h[0] * w * s];
    };
    const w = b.shoulders * (el.view === "front" ? 1 : 0.7);
    const cape = smoothPath(
      [capL, capR, tail(-w * 1.5, 0.22), tail(-w * 1.95, 0.5), tail(-w * 1.25, 0.59), tail(-w * 0.55, 0.55), tail(w * 0.2, 0.6), tail(w * 0.95, 0.56), tail(w * 1.9, 0.61), tail(w * 1.5, 0.24)],
      true,
      0.9
    );
    group(ctx, [{ d: cape, fill: c("cape") }], line, ink, tint);
    ctx.lineWidth = line * 0.75;
    ctx.strokeStyle = tint(darken(c("cape"), 0.45));
    ctx.stroke(pathOf(linePath([tail(-w * 0.5, 0.3), tail(-w * 0.62, 0.52)])));
    ctx.stroke(pathOf(linePath([tail(w * 0.55, 0.28), tail(w * 0.85, 0.5)])));
  }

  const behind = (limb: Limb) => el.behind.includes(limb);
  if (behind("armL")) arm("L");
  if (behind("armR")) arm("R");

  const under = legs;
  const firstLeg = behind("legR") && !behind("legL") ? "R" : "L";
  const secondLeg = firstLeg === "L" ? "R" : "L";
  const pelvisFill = hero ? c("trunks") : legs;
  // Trouser legs fall over the shoes; bare legs go into them.
  const bareLegs = el.outfit === "dress";
  if (!bareLegs) shoe(firstLeg);
  group(ctx, leg(firstLeg), line, ink, tint);
  if (bareLegs) shoe(firstLeg);
  else shoe(secondLeg);
  group(ctx, [...leg(secondLeg), { d: pelvis, fill: under }], line, ink, tint);
  if (bareLegs) shoe(secondLeg);
  // No line where the first leg joins the hips.
  ctx.save();
  ctx.clip(pathOf(capsule(p[`hip${firstLeg}`], b.leg[0] * s * 0.98, p[`knee${firstLeg}`], b.leg[1] * s)));
  ctx.fillStyle = tint(under);
  ctx.fill(pathOf(circle(along(p[`hip${firstLeg}`], p.hips, 0.3), b.leg[0] * s * 1.02)));
  ctx.restore();
  if (doll) {
    ctx.lineWidth = line * 0.8;
    ctx.strokeStyle = tint(ink);
    for (const k of ["L", "R"] as const) ctx.stroke(pathOf(circle(p[`knee${k}`], b.leg[1] * s * 0.62)));
  }

  // Neck, under the collar and the head.
  const neckR = b.arm[0] * s * (el.build === "man" ? 0.98 : 0.86);
  group(ctx, [{ d: capsule(p.neck, neckR * 1.12, along(p.neck, p.head, 0.62), neckR), fill: skin }], line, ink, tint);

  if (el.outfit === "dress") {
    const hem = (k: "L" | "R") => along(p[`hip${k}`], p[`knee${k}`], 0.86);
    const kneeOut = (k: "L" | "R", sign: number): Point => {
      const h = hem(k);
      return [h[0] + side[0] * sign * 0.052 * s, h[1] + side[1] * sign * 0.052 * s];
    };
    // Whichever knee is further to each side carries that edge of the skirt.
    const across = (q: Point) => q[0] * side[0] + q[1] * side[1];
    const right = across(hem("R")) >= across(hem("L")) ? "R" : "L";
    const left = right === "R" ? "L" : "R";
    const skirt = linePath([trunk(0.3, -waistW), trunk(0.3, waistW), trunk(0.0, hipW * 1.12), kneeOut(right, 1), kneeOut(left, -1), trunk(0.0, -hipW * 1.12)], true);
    group(ctx, [{ d: skirt, fill: top }, { d: chestShape, fill: top }], line, ink, tint);
  } else if (hero) {
    group(ctx, [{ d: chestShape, fill: top }], line, ink, tint);
    // Trunks and belt sit over the suit.
    group(ctx, [{ d: smoothPath([trunk(0.1, -hipW * 0.98), trunk(0.1, hipW * 0.98), trunk(-0.08, hipW * 1.03), trunk(-0.22, hipW * 0.3), trunk(-0.25, 0), trunk(-0.22, -hipW * 0.3), trunk(-0.08, -hipW * 1.03)], true, 0.55), fill: pelvisFill }], line, ink, tint);
    const e = trunk(0.72, 0);
    const k = b.trunk[0] * s * 0.46;
    const mark: Point[] = [trunk(0.72 + 0.12, 0), [e[0] + side[0] * k, e[1] + side[1] * k], trunk(0.72 - 0.16, 0), [e[0] - side[0] * k, e[1] - side[1] * k]];
    group(ctx, [{ d: linePath(mark, true), fill: pelvisFill }], line * 0.7, ink, tint);
  } else {
    group(ctx, [{ d: chestShape, fill: top }], line, ink, tint);
    if (doll) {
      ctx.lineWidth = line * 0.7;
      ctx.strokeStyle = tint(ink);
      ctx.stroke(pathOf(linePath([trunk(0.97, 0), trunk(0.02, 0)])));
      ctx.stroke(pathOf(smoothPath([trunk(0.36, -waistW), trunk(0.31, 0), trunk(0.36, waistW)])));
    } else {
      // Collar.
      ctx.lineWidth = line * 0.9;
      ctx.strokeStyle = tint(ink);
      ctx.fillStyle = tint(skin);
      const collar = pathOf(`${smoothPath([trunk(1.03, -neckW * 0.86), trunk(0.93, 0), trunk(1.03, neckW * 0.86)])}`);
      ctx.fill(collar);
      ctx.stroke(collar);
    }
  }

  // --- head ---
  const headAngle = angleOf(p.neck, p.head) + Math.PI / 2;
  ctx.save();
  ctx.translate(p.head[0], p.head[1]);
  ctx.rotate(headAngle);
  if (el.head && !doll) {
    const k = (b.head * s) / HEAD_HEIGHT.peep;
    ctx.scale(k, k);
    ctx.translate(-HEAD_CENTER.peep[0] - 18, -HEAD_CENTER.peep[1] + 26);
    ready = paintPeepHead(ctx, el.head, (slot) => (slot === "ink" ? ink : (el.colors[slot] ?? FIGURE_COLORS[slot] ?? "#17a398")), tint);
  } else {
    const r = (b.head * s) / 2;
    const egg = smoothPath([[0, -r], [r * 0.6, -r * 0.62], [r * 0.7, 0], [r * 0.46, r * 0.62], [0, r * 0.98], [-r * 0.46, r * 0.62], [-r * 0.7, 0], [-r * 0.6, -r * 0.62]], true);
    group(ctx, [{ d: egg, fill: skin }], line, ink, tint);
    ctx.lineWidth = line * 0.7;
    ctx.strokeStyle = tint(ink);
    const look = el.view === "side" ? r * 0.42 : r * 0.12;
    ctx.stroke(pathOf(smoothPath([[0, -r], [look, -r * 0.4], [look * 1.15, r * 0.1], [look * 0.5, r * 0.94]])));
    ctx.stroke(pathOf(smoothPath([[-r * 0.7, 0], [look, r * 0.13], [r * 0.7, 0]])));
  }
  ctx.restore();

  if (!behind("armL")) arm("L");
  if (!behind("armR")) arm("R");
  ctx.restore();
  return ready;
}

/** Bubble tails for posed people point near the chin side of the head. */
export function figureMouth(el: FigureElement): Point {
  const [x, y] = el.joints.head;
  const r = (BODIES[el.build].head * el.size) / 2;
  const px = x + (r * 0.45) / el.width;
  return [el.scale[0] < 0 ? 1 - px : px, y + (r * 0.45) / el.height];
}

/** The figure's rough outline, for clicking on it. */
export function hitFigure(el: FigureElement, [px, y]: Point, slack: number): boolean {
  const x = el.scale[0] < 0 ? el.width - px : px;
  const p = poseOf(el);
  const b = BODIES[el.build];
  const s = el.size;
  const near = (a: Joint, c: Joint, r: number) => {
    const t = clamp(((x - p[a][0]) * (p[c][0] - p[a][0]) + (y - p[a][1]) * (p[c][1] - p[a][1])) / (dist(p[a], p[c]) ** 2 || 1), 0, 1);
    return dist([x, y], along(p[a], p[c], t)) <= r * s + slack;
  };
  return (
    dist([x, y], p.head) <= (b.head * s) / 1.7 + slack ||
    near("hips", "neck", b.trunk[0]) ||
    (["L", "R"] as const).some(
      (k) =>
        near(`shoulder${k}`, `elbow${k}`, b.arm[0]) ||
        near(`elbow${k}`, `hand${k}`, b.arm[1]) ||
        near(`hip${k}`, `knee${k}`, b.leg[0]) ||
        near(`knee${k}`, `foot${k}`, b.leg[1])
    )
  );
}
