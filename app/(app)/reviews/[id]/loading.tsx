"use client";

import ComicReviewSkeleton from "@/components/reviews/ComicReviewSkeleton";
import { BackToReviews } from "@/components/reviews/ReviewPageClient";
import { HalftoneSection, Skeleton } from "@/components/ui/comic";

const ReviewPageLoading = () => {
  return (
    <div className="min-h-screen bg-[#101014]">
      <HalftoneSection variant="ink" width="4xl" className="pb-14 pt-16 md:pt-10">
        <BackToReviews />
        <Skeleton className="mb-3 h-12 w-3/4" />
        <Skeleton className="mb-10 h-5 w-1/3" />
        <ComicReviewSkeleton />
      </HalftoneSection>
    </div>
  );
};

export default ReviewPageLoading;
