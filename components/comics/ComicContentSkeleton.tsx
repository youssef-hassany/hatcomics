import React from "react";
import { HalftoneSection, Skeleton } from "@/components/ui/comic";

/** Loading placeholder shaped like ComicContent's hero. */
const ComicContentSkeleton = () => {
  return (
    <div className="min-h-screen bg-[#101014]">
      <HalftoneSection variant="ink" width="6xl" className="pb-16 pt-16 md:pt-12">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-3 lg:gap-12">
          <div className="mx-auto w-full max-w-xs lg:col-span-1 lg:max-w-none">
            <div className="aspect-[2/3] border-4 border-zinc-700 shadow-[9px_9px_0_0_#3f3f46]">
              <Skeleton className="h-full w-full" />
            </div>
            <Skeleton className="mt-8 h-12 w-full" />
            <Skeleton className="mt-4 h-16 w-full" />
          </div>
          <div className="space-y-4 lg:col-span-2">
            <Skeleton className="h-14 w-4/5" />
            <Skeleton className="h-14 w-1/2" />
            <Skeleton className="h-6 w-1/3" />
            <div className="grid grid-cols-1 gap-4 pt-4 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-2 border-[3px] border-zinc-800 px-4 py-3">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-5 w-32" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </HalftoneSection>
    </div>
  );
};

export default ComicContentSkeleton;
