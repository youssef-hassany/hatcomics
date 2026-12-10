import type { ReactNode } from "react";
import { display } from "./fonts";
import { cn, textShadows } from "./utils";

type Variant = "onDark" | "onOrange" | "onPaper";
type Props = {
  as?: "h1" | "h2" | "h3";
  size?: "hero" | "lg" | "md";
  variant?: Variant;
  align?: "left" | "center";
  /** Slight -1deg tilt, like hand-lettered titles. Use on one heading per page, max. */
  tilt?: boolean;
  subtitle?: ReactNode;
  className?: string;
  children: ReactNode;
};

const variants: Record<Variant, { color: string; sub: string; shadow: string }> = {
  onDark: { color: "text-zinc-100", sub: "text-zinc-300", shadow: textShadows.orangeInk },
  onOrange: { color: "text-white", sub: "text-white", shadow: textShadows.ink },
  onPaper: { color: "text-black", sub: "text-zinc-700", shadow: textShadows.none },
};

const sizes = {
  hero: "text-6xl lg:text-8xl leading-[0.95]",
  lg: "text-5xl lg:text-6xl leading-[1]",
  md: "text-4xl lg:text-5xl leading-[1]",
};

/** Comic-lettered heading with optional subtitle. */
export function SectionHeading({
  as: Tag = "h2",
  size = "lg",
  variant = "onDark",
  align = "left",
  tilt = false,
  subtitle,
  className,
  children,
}: Props) {
  const v = variants[variant];
  return (
    <div className={cn(align === "center" && "text-center", className)}>
      <Tag
        className={cn(
          display.className,
          "tracking-wide",
          sizes[size],
          v.color,
          tilt && "-rotate-1"
        )}
        style={{ textShadow: v.shadow }}
      >
        {children}
      </Tag>
      {subtitle && (
        <p
          className={cn(
            "mt-5 text-xl font-medium max-w-2xl",
            v.sub,
            align === "center" && "mx-auto"
          )}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}
