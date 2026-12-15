"use client";

import type { ReactNode } from "react";
import { cn } from "@/components/ui/comic";

export type MenuItem = {
  label: string;
  icon: ReactNode;
  onSelect: () => void;
  /** Shown as on/off, for toggles. */
  pressed?: boolean;
  disabled?: boolean;
};

type Props = { items: MenuItem[]; onClose: () => void };

/** The reader's options that don't fit in the top bar on phones. */
export default function ReaderMenu({ items, onClose }: Props) {
  return (
    <div
      role="menu"
      aria-label="More options"
      className="absolute right-3 top-16 z-20 w-64 border-2 border-zinc-700 bg-black p-1.5 text-zinc-100 shadow-[4px_4px_0_0_#ea580c] sm:hidden"
    >
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          role={item.pressed === undefined ? "menuitem" : "menuitemcheckbox"}
          aria-checked={item.pressed}
          disabled={item.disabled}
          onClick={() => {
            onClose();
            item.onSelect();
          }}
          className={cn(
            "flex min-h-11 w-full items-center gap-3 px-3 text-left text-base font-semibold",
            "hover:bg-zinc-800 disabled:opacity-40 disabled:hover:bg-transparent",
            "focus-visible:outline focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-yellow-300",
            item.pressed && "text-orange-400"
          )}
        >
          <span className="flex w-5 justify-center" aria-hidden="true">
            {item.icon}
          </span>
          {item.label}
        </button>
      ))}
    </div>
  );
}
