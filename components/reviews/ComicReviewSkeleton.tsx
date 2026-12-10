import React from "react";
import { Skeleton } from "@/components/ui/comic";

/** Loading placeholder shaped like ComicReview (paper panel, yellow caption band). */
const ComicReviewSkeleton = () => {
  return (
    <div className="overflow-hidden border-4 border-zinc-700 bg-zinc-900 shadow-[6px_6px_0_0_#3f3f46]">
      <div className="flex items-center gap-3 border-b-4 border-zinc-700 px-4 py-3">
        <Skeleton className="h-14 w-10" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-3.5 w-1/3" />
        </div>
      </div>
      <div className="space-y-4 p-4 sm:p-6">
        <div className="flex items-center gap-3">
          <Skeleton className="h-11 w-11 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
        <Skeleton className="h-5 w-36" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-3/5" />
        </div>
      </div>
    </div>
  );
};

export default ComicReviewSkeleton;
