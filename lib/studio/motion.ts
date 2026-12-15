/**
 * How panel mode moves between panels. "simple" is the original glide;
 * "cinematic" adds the effects below, each switchable while we try them out.
 */
export type Motion = {
  style: "simple" | "cinematic";
  /** Direction-aware camera: bank toward the move, overshoot and settle, pull out for far jumps. */
  camera: boolean;
  /** Slow push-in while a panel is on screen. */
  drift: boolean;
  /** The panel's border draws itself in when the camera lands. */
  ink: boolean;
  /** The old page turns over its spine like paper when the page changes. */
  flip: boolean;
  /** The old page dissolves into halftone dots when the page changes (panel mode, when flip is off). */
  halftone: boolean;
};

export const DEFAULT_MOTION: Motion = {
  style: "cinematic",
  camera: true,
  drift: true,
  ink: true,
  flip: true,
  halftone: true,
};

export const MOTION_EFFECTS: { key: Exclude<keyof Motion, "style">; label: string }[] = [
  { key: "camera", label: "Camera moves" },
  { key: "drift", label: "Slow drift" },
  { key: "ink", label: "Panel ink-in" },
  { key: "halftone", label: "Halftone page change (with flip off)" },
];
