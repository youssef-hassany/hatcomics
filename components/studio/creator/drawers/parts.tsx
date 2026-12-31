"use client";

import { useMemo, useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn, display } from "@/components/ui/comic";
import { DRAG_TYPE, type LibraryItem } from "@/lib/studio/creator/library";
import { addItem, pageOf, setDrawer, setTool, useCreator } from "@/lib/studio/creator/store";
import type { Comic } from "@/lib/studio/creator/types";
import { focusRing } from "../controls";
import { usePhone } from "../useLayout";

/** Adds a library item, then gets out of the way on small screens. */
export function useAdd() {
  const phone = usePhone();
  return (item: LibraryItem) => {
    if (useCreator.getState().tool !== "select") setTool("select");
    void addItem(item);
    if (phone) setDrawer(null);
  };
}

type TileProps = {
  item?: LibraryItem;
  label: string;
  /** Longer explanation, shown on hover. */
  hint?: string;
  onClick?: () => void;
  /** Shape of the picture area. */
  shape?: string;
  /** Hide the text under the picture (it's still read out). */
  bare?: boolean;
  active?: boolean;
  className?: string;
  children: ReactNode;
};

/** One thing in a drawer: click to add it, or drag it onto the page. */
export function Tile({ item, label, hint, onClick, shape = "aspect-[4/3]", bare, active, className, children }: TileProps) {
  const add = useAdd();
  const pick = onClick ?? (() => item && add(item));
  // Not a <button>: Firefox won't start a drag from one.
  return (
    <div
      role="button"
      tabIndex={0}
      title={hint ? `${label}: ${hint}` : label}
      aria-label={bare ? label : undefined}
      aria-pressed={active}
      draggable={!!item}
      onDragStart={(e) => {
        if (!item) return;
        e.dataTransfer.setData(DRAG_TYPE, JSON.stringify(item));
        e.dataTransfer.effectAllowed = "copy";
      }}
      onClick={(e) => {
        pick();
        // Keyboard users stay here; after a mouse click, Enter and letters belong to the page.
        if (e.detail > 0) e.currentTarget.blur();
      }}
      onKeyDown={(e: KeyboardEvent) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        pick();
      }}
      className={cn(
        "group flex min-w-0 cursor-pointer flex-col border-2 border-black bg-white text-left text-black transition-colors hover:bg-yellow-200 motion-reduce:transition-none",
        active && "bg-yellow-300",
        focusRing,
        className
      )}
    >
      <span className={cn("block w-full overflow-hidden", shape)}>{children}</span>
      {!bare && (
        <span className="block w-full grow border-t-2 border-black px-1.5 py-1">
          <span className="line-clamp-2 text-xs font-bold leading-tight">{label}</span>
        </span>
      )}
    </div>
  );
}

export function Section({ title, note, action, children }: { title?: string; note?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="px-3.5 py-3">
      {(title || action) && (
        <div className="mb-2 flex min-h-7 items-center justify-between gap-2">
          {title && <h3 className={cn(display.className, "text-lg leading-none tracking-wide")}>{title}</h3>}
          {action}
        </div>
      )}
      {note && <p className="mb-2.5 text-sm font-medium leading-snug text-zinc-700">{note}</p>}
      {children}
    </section>
  );
}

const COLUMNS = { 2: "grid-cols-2 @lg:grid-cols-4", 3: "grid-cols-3 @lg:grid-cols-6", 4: "grid-cols-4 @lg:grid-cols-8" };

/** Rows of tiles, with twice as many side by side on a wide sheet. */
export const Grid = ({ cols, children }: { cols: 2 | 3 | 4; children: ReactNode }) => <div className={cn("grid gap-2", COLUMNS[cols])}>{children}</div>;

/** Stand-in page for drawing things in drawers, the size of an ordinary comic page. */
export const SAMPLE = { page: { id: "sample", width: 1200, height: 1840, backgroundColor: "#ffffff", elements: [] }, panel: null, at: [600, 900] as [number, number] };

/** The comic as of the last finished change: lists and small pictures don't follow every step of a drag. */
export function useCalmComic(): Comic | null {
  const now = useCreator((s) => (s.gesture ? null : s.comic));
  const last = useRef(now);
  if (now) last.current = now;
  return last.current;
}

/** Every element in the comic, for "in this comic" rows. */
export const useAllElements = () => {
  const comic = useCalmComic();
  return useMemo(() => comic?.pages.flatMap((p) => p.elements) ?? [], [comic]);
};

export const usePage = () => useCreator(pageOf);
