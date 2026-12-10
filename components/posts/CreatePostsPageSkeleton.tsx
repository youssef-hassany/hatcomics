import React from "react";
import { HalftoneSection, Skeleton } from "@/components/ui/comic";

/** Loading placeholder shaped like PostFormLayout. */
const CreatePostsPageSkeleton = () => {
  return (
    <div className="min-h-screen bg-[#101014]">
      <HalftoneSection variant="ink" width="4xl" className="py-10 pt-16 md:pt-10 lg:py-14">
        <div className="flex items-end justify-between gap-6">
          <div className="space-y-3">
            <Skeleton className="h-12 w-64" />
            <Skeleton className="h-5 w-80 max-w-full" />
          </div>
          <Skeleton className="hidden h-11 w-28 sm:block" />
        </div>
      </HalftoneSection>
      <HalftoneSection variant="ink" width="4xl" className="pb-16 pt-4">
        <div className="space-y-8">
          <div className="space-y-2">
            <Skeleton className="h-4 w-12" />
            <Skeleton className="h-14 w-full" />
          </div>
          <div className="space-y-3">
            <div className="flex justify-between">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-8 w-44" />
            </div>
            <Skeleton className="h-80 w-full" />
          </div>
          <div className="flex justify-end gap-4">
            <Skeleton className="h-11 w-32" />
            <Skeleton className="h-11 w-28" />
          </div>
        </div>
      </HalftoneSection>
    </div>
  );
};

export default CreatePostsPageSkeleton;
