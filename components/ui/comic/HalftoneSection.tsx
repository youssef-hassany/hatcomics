import type { ReactNode } from "react";
import { cn, halftone } from "./utils";

type Variant = "ink" | "paper" | "orange" | "yellow" | "sky";

const variants: Record<
  Variant,
  { bg: string; text: string; dots: string; size: number }
> = {
  ink: { bg: "bg-[#101014]", text: "text-zinc-100", dots: "rgba(255,255,255,0.07)", size: 16 },
  paper: { bg: "bg-zinc-100", text: "text-black", dots: "rgba(0,0,0,0.09)", size: 12 },
  orange: { bg: "bg-orange-600", text: "text-white", dots: "rgba(0,0,0,0.18)", size: 14 },
  yellow: { bg: "bg-yellow-300", text: "text-black", dots: "rgba(234,88,12,0.22)", size: 12 },
  sky: { bg: "bg-sky-300", text: "text-black", dots: "rgba(255,255,255,0.45)", size: 12 },
};

const widths = { "4xl": "max-w-4xl", "5xl": "max-w-5xl", "6xl": "max-w-6xl", "7xl": "max-w-7xl" };

type Props = {
  variant?: Variant;
  width?: keyof typeof widths;
  spacing?: "default" | "hero";
  /** Thick black rule under the section, like a panel edge. */
  rule?: boolean;
  id?: string;
  className?: string;
  children: ReactNode;
};

/** Full-width page section with a halftone dot background and a centered container. */
export function HalftoneSection({
  variant = "ink",
  width = "6xl",
  spacing = "default",
  rule = true,
  id,
  className,
  children,
}: Props) {
  const v = variants[variant];
  return (
    <section
      id={id}
      className={cn(
        "px-6",
        spacing === "hero" ? "py-20 lg:py-28" : "py-20",
        v.bg,
        v.text,
        rule && "border-b-4 border-black",
        className
      )}
      style={halftone(v.dots, v.size)}
    >
      <div className={cn("mx-auto", widths[width])}>{children}</div>
    </section>
  );
}
