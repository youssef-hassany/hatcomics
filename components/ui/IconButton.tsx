import React, { forwardRef } from "react";
import { cn } from "@/components/ui/comic";

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Accessible name, e.g. "More actions". */
  label: string;
  /** Optional visible text next to the icon (hidden on small screens). */
  text?: string;
}

/**
 * Quiet icon trigger for menus (⋯, share). Inherits the text colour of its panel,
 * so it works on ink and paper. Forwards its ref for Radix `asChild` triggers.
 */
const IconButton = forwardRef<HTMLButtonElement, Props>(
  ({ label, text, className, children, ...props }, ref) => (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex h-9 min-w-9 cursor-pointer items-center justify-center gap-2 border-2 border-transparent px-1.5 font-bold opacity-70 transition motion-reduce:transition-none",
        "hover:border-current hover:opacity-100 data-[state=open]:border-current data-[state=open]:opacity-100",
        "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300",
        className
      )}
      {...props}
    >
      {children}
      {text && <span className="hidden text-sm sm:inline">{text}</span>}
    </button>
  )
);

IconButton.displayName = "IconButton";

export default IconButton;
