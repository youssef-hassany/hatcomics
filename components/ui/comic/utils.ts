import type { CSSProperties } from "react";

/** Project-wide class joiner (clsx + tailwind-merge), so a `className` passed to a kit component overrides its defaults. */
export { cn } from "@/lib/utils";

/** Halftone dot pattern, like printed comic ink. Use as an inline style. */
export const halftone = (color: string, size = 14): CSSProperties => ({
  backgroundImage: `radial-gradient(${color} 1.6px, transparent 1.7px)`,
  backgroundSize: `${size}px ${size}px`,
});

/** clip-path polygon for starburst shapes. */
export function burstPolygon(points = 14) {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? 38 : 50;
    const a = (Math.PI * i) / points;
    pts.push(
      `${(50 + r * Math.cos(a)).toFixed(1)}% ${(50 + r * Math.sin(a)).toFixed(1)}%`
    );
  }
  return `polygon(${pts.join(",")})`;
}

/**
 * Hard (no blur) offset shadows.
 * ink   -> use on light backgrounds
 * orange / light -> use on dark backgrounds, where a black shadow is invisible
 * Full class strings are written out so Tailwind can detect them.
 */
export type ShadowColor = "ink" | "orange" | "light" | "none";
export type ShadowSize = "sm" | "md" | "lg";

const shadows: Record<ShadowColor, Record<ShadowSize, string>> = {
  ink: {
    sm: "shadow-[3px_3px_0_0_#000]",
    md: "shadow-[6px_6px_0_0_#000]",
    lg: "shadow-[9px_9px_0_0_#000]",
  },
  orange: {
    sm: "shadow-[3px_3px_0_0_#ea580c]",
    md: "shadow-[6px_6px_0_0_#ea580c]",
    lg: "shadow-[9px_9px_0_0_#ea580c]",
  },
  light: {
    sm: "shadow-[3px_3px_0_0_#f4f4f5]",
    md: "shadow-[6px_6px_0_0_#f4f4f5]",
    lg: "shadow-[9px_9px_0_0_#f4f4f5]",
  },
  none: { sm: "", md: "", lg: "" },
};

export const hardShadow = (color: ShadowColor, size: ShadowSize = "md") =>
  shadows[color][size];

/** Text shadows for headlines. */
export const textShadows = {
  orangeInk: "3px 3px 0 #ea580c, 5px 5px 0 #000",
  ink: "3px 3px 0 #000",
  none: "none",
} as const;
