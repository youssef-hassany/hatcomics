import React from "react";
import { Skeleton, cn } from "@/components/ui/comic";

/** Loading placeholder shaped like ComicCard. */
const ComicCardSkeleton = ({ onLight = false }: { onLight?: boolean }) => (
  <div>
    <div
      className={cn(
        "aspect-[2/3] border-[3px]",
        onLight
          ? "border-zinc-400 shadow-[5px_5px_0_0_#a1a1aa]"
          : "border-zinc-700 shadow-[5px_5px_0_0_#3f3f46]"
      )}
    >
      <Skeleton onLight={onLight} className="h-full w-full" />
    </div>
    <div className="mt-3 space-y-2">
      <Skeleton onLight={onLight} className="h-5 w-4/5" />
      <Skeleton onLight={onLight} className="h-3.5 w-1/2" />
      <Skeleton onLight={onLight} className="h-3.5 w-2/3" />
    </div>
  </div>
);

export default ComicCardSkeleton;
