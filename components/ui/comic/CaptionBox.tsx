import type { ReactNode } from "react";
import { cn, hardShadow } from "./utils";

type Props = {
  tone?: "yellow" | "white" | "ink";
  tilt?: "none" | "left" | "right";
  size?: "sm" | "md";
  className?: string;
  children: ReactNode;
};

const tones = {
  yellow: "bg-yellow-300 text-black border-black",
  white: "bg-white text-black border-black",
  ink: "bg-black text-zinc-100 border-zinc-100",
};
const tilts = { none: "", left: "-rotate-2", right: "rotate-2" };

/**
 * Narration caption box. Use for intros, notes and short callouts,
 * e.g. "Meanwhile, at HatComics..."
 */
export function CaptionBox({
  tone = "yellow",
  tilt = "none",
  size = "md",
  className,
  children,
}: Props) {
  return (
    <div
      className={cn(
        "border-4 font-medium leading-snug",
        size === "md" ? "px-5 py-4 text-lg" : "px-4 py-1 text-base italic font-semibold",
        tones[tone],
        tone === "ink" ? hardShadow("orange", "sm") : hardShadow("ink", size === "md" ? "md" : "sm"),
        tilts[tilt],
        className
      )}
    >
      {children}
    </div>
  );
}
