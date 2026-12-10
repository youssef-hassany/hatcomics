import type { ElementType, HTMLAttributes, ReactNode } from "react";
import { cn, hardShadow, type ShadowColor, type ShadowSize } from "./utils";

type Fill = "yellow" | "white" | "sky" | "orange" | "red" | "ink";

const fills: Record<Fill, string> = {
  yellow: "bg-yellow-400 text-black border-black",
  white: "bg-white text-black border-black",
  sky: "bg-sky-300 text-black border-black",
  orange: "bg-orange-500 text-black border-black",
  red: "bg-red-500 text-black border-black",
  // For dark pages: dark panel with a light outline
  ink: "bg-zinc-900 text-zinc-100 border-zinc-100",
};

type Props = Omit<HTMLAttributes<HTMLElement>, "className" | "children"> & {
  fill?: Fill;
  /** Use "orange" or "light" on dark pages; "ink" on light pages. */
  shadow?: ShadowColor;
  shadowSize?: ShadowSize;
  padding?: "none" | "sm" | "md" | "lg";
  as?: ElementType;
  className?: string;
  children?: ReactNode;
};

const paddings = { none: "", sm: "p-4", md: "p-6", lg: "p-8" };

/** A comic-book panel: thick ink border + hard shadow. The building block for cards. */
export function ComicPanel({
  fill = "white",
  shadow = "ink",
  shadowSize = "md",
  padding = "md",
  as: Tag = "div",
  className,
  children,
  ...rest
}: Props) {
  return (
    <Tag
      {...rest}
      className={cn(
        "border-4",
        fills[fill],
        hardShadow(shadow, shadowSize),
        paddings[padding],
        className
      )}
    >
      {children}
    </Tag>
  );
}
