import React from "react";
import { Skeleton } from "@/components/ui/comic";

/** Loading placeholder shaped like PostCard. */
const PostCardSkeleton: React.FC = () => {
  return (
    <div className="flex h-full flex-col border-4 border-zinc-700 bg-zinc-900 p-4 shadow-[6px_6px_0_0_#3f3f46]">
      <div className="mb-4 flex items-center gap-2">
        <Skeleton className="h-9 w-9 rounded-full" />
        <div className="space-y-1.5">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>

      <div className="mb-auto space-y-2">
        <Skeleton className="h-6 w-11/12" />
        <Skeleton className="h-6 w-2/3" />
      </div>

      <div className="mt-4 flex items-center justify-between border-t-2 border-zinc-800 pt-3">
        <div className="flex gap-3">
          <Skeleton className="h-5 w-10" />
          <Skeleton className="h-5 w-10" />
          <Skeleton className="h-5 w-10" />
        </div>
        <Skeleton className="h-8 w-20" />
      </div>
    </div>
  );
};

export default PostCardSkeleton;
