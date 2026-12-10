import type { ReactNode } from "react";
import { cn, hardShadow } from "./utils";

type Props = {
  tail?: "left" | "center" | "right" | "none";
  tone?: "white" | "yellow";
  tilt?: "none" | "left" | "right";
  className?: string;
  children: ReactNode;
};

const tails = {
  left: "left-12",
  center: "left-1/2 -translate-x-1/2",
  right: "right-12",
};
const tilts = { none: "", left: "-rotate-1", right: "rotate-1" };
const tones = {
  white: { bubble: "bg-white", tail: "bg-white" },
  yellow: { bubble: "bg-yellow-300", tail: "bg-yellow-300" },
};

/** Speech bubble with a tail. Good for testimonials, tips and empty states. */
export function SpeechBubble({
  tail = "left",
  tone = "white",
  tilt = "none",
  className,
  children,
}: Props) {
  return (
    <div
      className={cn(
        "relative border-4 border-black text-black rounded-[2rem] px-6 py-6",
        tones[tone].bubble,
        hardShadow("ink", "md"),
        tilts[tilt],
        className
      )}
    >
      {children}
      {tail !== "none" && (
        <span
          aria-hidden="true"
          className={cn(
            "absolute -bottom-[14px] w-6 h-6 rotate-45 border-r-4 border-b-4 border-black",
            tones[tone].tail,
            tails[tail]
          )}
        />
      )}
    </div>
  );
}
