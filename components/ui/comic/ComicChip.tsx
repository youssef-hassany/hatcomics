import type { ButtonHTMLAttributes, ReactNode } from "react";
import { display } from "./fonts";
import { cn } from "./utils";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  /** Selected state, e.g. the open tab or an applied filter. */
  active?: boolean;
  /** Set when the chip sits on a light (paper) background. */
  onLight?: boolean;
  children: ReactNode;
};

/**
 * Toggle chip for tabs and filters. Active looks like the navbar's current page
 * (yellow panel); inactive is a quiet outline.
 */
export function ComicChip({ active = false, onLight = false, className, children, ...rest }: Props) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        display.className,
        "inline-flex items-center gap-1.5 border-2 px-3 py-0.5 text-lg tracking-wide transition-colors motion-reduce:transition-none",
        "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300",
        "disabled:pointer-events-none disabled:opacity-50",
        active
          ? "border-black bg-yellow-300 text-black shadow-[3px_3px_0_0_#ea580c]"
          : onLight
            ? "border-black bg-white text-black hover:bg-yellow-100"
            : "border-zinc-600 text-zinc-200 hover:border-zinc-100 hover:text-white",
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
