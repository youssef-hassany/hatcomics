import React from "react";
import { Skeleton } from "@/components/ui/comic";

const DraftSkeleton = () => {
  return (
    <div className="space-y-3 border-[3px] border-zinc-800 p-4">
      <Skeleton className="h-6 w-3/4" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-3 w-28" />
    </div>
  );
};

export default DraftSkeleton;
