import type { ReactNode } from "react";
import { display } from "./fonts";
import { cn } from "./utils";

type Props = {
  tone?: "yellow" | "orange" | "sky" | "white" | "red";
  className?: string;
  children: ReactNode;
};

const tones = {
  yellow: "bg-yellow-300",
  orange: "bg-orange-500",
  sky: "bg-sky-300",
  white: "bg-white",
  red: "bg-red-500",
};

/** Small tag for genres, publishers, statuses (e.g. "Superhero", "Ongoing"). */
export function ComicBadge({ tone = "yellow", className, children }: Props) {
  return (
    <span
      className={cn(
        display.className,
        "inline-block border-2 border-black text-black px-2 py-0.5 text-base tracking-wide leading-tight",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
