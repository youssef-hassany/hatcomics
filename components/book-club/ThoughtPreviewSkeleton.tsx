import React from "react";
import { Skeleton } from "@/components/ui/comic";

/** Loading placeholder shaped like ThoughtPreview. */
const ThoughtPreviewSkeleton = ({ onLight = false }: { onLight?: boolean }) => {
  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2.5 rounded-[2rem] border-4 border-zinc-700 bg-zinc-900 px-5 py-5">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      <div className="mt-6 flex items-center gap-3 pl-3">
        <Skeleton onLight={onLight} className="h-14 w-10" />
        <div className="flex-1 space-y-1.5">
          <Skeleton onLight={onLight} className="h-4 w-24" />
          <Skeleton onLight={onLight} className="h-3 w-32" />
        </div>
      </div>
    </div>
  );
};

export default ThoughtPreviewSkeleton;
