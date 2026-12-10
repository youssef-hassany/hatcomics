import React from "react";
import { Skeleton } from "@/components/ui/comic";

/** Loading placeholder shaped like a top-level Comment. */
const CommentSkeleton = () => {
  return (
    <div className="flex gap-4 border-[3px] border-zinc-800 bg-zinc-900 p-4 sm:p-5">
      <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
      <div className="flex-1 space-y-3">
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-16" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </div>
        <Skeleton className="h-4 w-24" />
      </div>
    </div>
  );
};

export default CommentSkeleton;
