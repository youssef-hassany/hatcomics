import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn, display } from "@/components/ui/comic";

interface Props {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  /** Set when it sits on a light (paper) section. */
  onLight?: boolean;
  label?: string;
  className?: string;
}

/** Page numbers to show: first, last, current ±1, with "…" for gaps. */
function pageItems(page: number, total: number): (number | "gap")[] {
  const pages = new Set([1, total, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const items: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) items.push("gap");
    items.push(p);
  });
  return items;
}

/** Previous / numbered pages / next. Renders nothing for a single page. */
const Pagination = ({ page, totalPages, onPageChange, onLight = false, label = "Pages", className }: Props) => {
  if (totalPages <= 1) return null;

  const base = cn(
    display.className,
    "inline-flex h-11 min-w-11 items-center justify-center gap-1 border-[3px] px-2 text-xl tracking-wide transition-colors motion-reduce:transition-none",
    "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300",
    "disabled:pointer-events-none disabled:opacity-40"
  );
  const idle = onLight
    ? "border-black bg-white text-black hover:bg-yellow-100"
    : "border-zinc-600 text-zinc-200 hover:border-zinc-100 hover:text-white";
  const current = "border-black bg-yellow-300 text-black shadow-[3px_3px_0_0_#ea580c]";

  return (
    <nav aria-label={label} className={cn("flex flex-wrap items-center justify-center gap-2", className)}>
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        className={cn(base, idle)}
        aria-label="Previous page"
      >
        <ChevronLeft className="h-5 w-5" strokeWidth={3} aria-hidden="true" />
        <span className="hidden pr-1 sm:inline">Prev</span>
      </button>

      {pageItems(page, totalPages).map((item, i) =>
        item === "gap" ? (
          <span key={`gap-${i}`} className="px-1 text-xl text-zinc-500" aria-hidden="true">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onPageChange(item)}
            aria-current={item === page ? "page" : undefined}
            aria-label={`Page ${item}`}
            className={cn(base, item === page ? current : idle)}
          >
            {item}
          </button>
        )
      )}

      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        className={cn(base, idle)}
        aria-label="Next page"
      >
        <span className="hidden pl-1 sm:inline">Next</span>
        <ChevronRight className="h-5 w-5" strokeWidth={3} aria-hidden="true" />
      </button>
    </nav>
  );
};

export default Pagination;
