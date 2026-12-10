import React from "react";
import { HalftoneSection, Skeleton } from "@/components/ui/comic";

/** Loading placeholder shaped like the single-thought page. */
const ThoughtPageSkeleton = () => {
  return (
    <div className="min-h-screen bg-[#101014]">
      <HalftoneSection variant="ink" width="4xl" className="pb-16 pt-16 md:pt-10">
        <Skeleton className="mb-8 h-5 w-28" />
        <div className="space-y-5 border-4 border-zinc-700 bg-zinc-900 p-5 sm:p-7">
          <div className="flex items-center gap-3">
            <Skeleton className="h-12 w-12 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
          <div className="space-y-3">
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-11/12" />
            <Skeleton className="h-5 w-2/3" />
          </div>
          <Skeleton className="h-56 w-full" />
          <Skeleton className="h-5 w-24" />
        </div>
      </HalftoneSection>
    </div>
  );
};

export default ThoughtPageSkeleton;
