import React from "react";
import { Skeleton } from "@/components/ui/comic";

/** Loading placeholder shaped like ListPreview. */
const ListPreviewSkeleton = () => {
  return (
    <div>
      <Skeleton className="aspect-[2/3] w-full" />
      <Skeleton className="mt-4 h-6 w-4/5" />
      <div className="mt-2 flex items-center gap-2">
        <Skeleton className="h-6 w-6 rounded-full" />
        <Skeleton className="h-3 w-20" />
      </div>
    </div>
  );
};

export default ListPreviewSkeleton;
