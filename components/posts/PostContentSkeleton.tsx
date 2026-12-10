import React from "react";
import { HalftoneSection, Skeleton } from "@/components/ui/comic";

/** Loading placeholder shaped like PostContent: ink header, paper body. */
const PostContentSkeleton = () => {
  return (
    <div className="min-h-screen bg-[#101014]">
      <HalftoneSection variant="ink" width="4xl" className="pb-12 pt-16 md:pt-10">
        <Skeleton className="mb-8 h-5 w-24" />
        <Skeleton className="mb-3 h-12 w-4/5" />
        <Skeleton className="mb-8 h-12 w-1/2" />
        <div className="flex items-center gap-3">
          <Skeleton className="h-12 w-12 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      </HalftoneSection>

      <HalftoneSection variant="paper" width="4xl" className="py-12 sm:py-16">
        <div className="mx-auto max-w-3xl space-y-8">
          {[["w-full", "w-11/12", "w-4/5"], ["w-full", "w-3/4", "w-5/6", "w-2/3"], ["w-full", "w-4/5"]].map(
            (lines, i) => (
              <div key={i} className="space-y-3">
                {lines.map((w, j) => (
                  <Skeleton key={j} onLight className={`h-4 ${w}`} />
                ))}
              </div>
            )
          )}
          <Skeleton onLight className="h-56 w-full" />
        </div>
      </HalftoneSection>
    </div>
  );
};

export default PostContentSkeleton;
