import React from "react";
import { HalftoneSection, Skeleton } from "@/components/ui/comic";
import ComicReviewSkeleton from "../reviews/ComicReviewSkeleton";

/** Loading placeholder shaped like the profile page. */
const ProfilePageSkeleton = () => {
  return (
    <div className="min-h-screen bg-[#101014]">
      <HalftoneSection variant="ink" width="5xl" className="pb-12 pt-16 md:pt-12">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start">
          <Skeleton className="h-28 w-28 shrink-0 sm:h-36 sm:w-36" />
          <div className="flex-1 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-3">
                <Skeleton className="h-10 w-56" />
                <Skeleton className="h-5 w-40" />
              </div>
              <Skeleton className="h-11 w-32" />
            </div>
            <Skeleton className="h-5 w-full max-w-lg" />
            <div className="flex flex-wrap gap-4 pt-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-24" />
              ))}
            </div>
          </div>
        </div>
        <Skeleton className="mt-12 h-48 w-full" />
      </HalftoneSection>

      <HalftoneSection variant="ink" width="5xl" className="pb-16 pt-10">
        <div className="mb-10 flex flex-wrap gap-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-9 w-28" />
          ))}
        </div>
        <div className="space-y-8">
          <ComicReviewSkeleton />
          <ComicReviewSkeleton />
        </div>
      </HalftoneSection>
    </div>
  );
};

export default ProfilePageSkeleton;
