"use client";

import { Braces, SlidersHorizontal, X } from "lucide-react";
import { cn, halftone } from "@/components/ui/comic";
import { setSide, useCreator, type SideId } from "@/lib/studio/creator/store";
import { focusRing } from "./controls";
import DataPanel from "./DataPanel";
import Inspector from "./inspector/Inspector";

const TABS: { id: SideId; label: string; Icon: typeof Braces }[] = [
  { id: "edit", label: "Edit", Icon: SlidersHorizontal },
  { id: "data", label: "Data", Icon: Braces },
];

/** Right side: change what's selected, or see it as data. */
export default function SidePanel() {
  const side = useCreator((s) => s.side);
  if (!side) return null;
  return (
    <aside
      aria-label={side === "edit" ? "Change what’s selected" : "Data"}
      className={cn(
        "flex min-h-0 flex-col bg-zinc-100 text-black",
        "max-md:absolute max-md:inset-x-0 max-md:bottom-0 max-md:z-30 max-md:border-t-4 max-md:border-black max-md:shadow-[0_-4px_0_0_#ea580c]",
        side === "data" ? "max-md:h-[78%]" : "max-md:h-[52%] [@media(height<30rem)]:max-md:h-[72%]",
        "md:shrink-0 md:border-l-4 md:border-black",
        side === "data" ? "md:w-[380px]" : "md:w-[292px]"
      )}
    >
      <div className="flex shrink-0 border-b-4 border-black" role="tablist">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={side === id}
            onClick={() => setSide(id)}
            className={cn("flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 border-r-2 border-black text-sm font-bold", side === id ? "bg-yellow-300" : "bg-white hover:bg-yellow-100", focusRing)}
          >
            <Icon className="h-4 w-4" aria-hidden="true" /> {label}
          </button>
        ))}
        <button type="button" aria-label="Hide this side" title="Hide this side" onClick={() => setSide(null)} className={cn("cursor-pointer bg-white px-2.5 hover:bg-yellow-100", focusRing)}>
          <X className="h-4 w-4" strokeWidth={3} />
        </button>
      </div>
      {side === "edit" ? (
        <div className="@container min-h-0 flex-1 overflow-y-auto overscroll-contain pb-8 scrollbar-orange" style={halftone("rgba(0,0,0,0.06)", 12)}>
          <Inspector />
        </div>
      ) : (
        <DataPanel />
      )}
    </aside>
  );
}
