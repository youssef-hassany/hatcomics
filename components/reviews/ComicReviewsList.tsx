"use client";

import { useGetComicReviews } from "@/hooks/reviews/useGetComicReviews";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import React from "react";
import ComicReviewSkeleton from "./ComicReviewSkeleton";
import ComicReview from "./ComicReview";
import { CaptionBox } from "@/components/ui/comic";

interface Props {
  comicId: string;
  // When set, lists that release's reviews. When omitted, lists title-level reviews only.
  releaseId?: string;
}

const ComicReviewsList = ({ comicId, releaseId }: Props) => {
  const { data: reviews, isPending } = useGetComicReviews(comicId, releaseId);
  const { data: loggedInUser } = useGetLoggedInUser();

  if (isPending) {
    return (
      <div className="space-y-8">
        {[1, 2, 3].map((el) => (
          <ComicReviewSkeleton key={el} />
        ))}
      </div>
    );
  }

  if (!reviews) {
    return null;
  }

  if (reviews.length === 0) {
    return (
      <CaptionBox tone="white" className="w-fit">
        No reviews yet. Be the first to share what you thought!
      </CaptionBox>
    );
  }

  return (
    <div className="space-y-8">
      {reviews.map((review) => (
        <ComicReview
          review={review}
          isOwner={loggedInUser?.id === review.user.id}
          key={review.id}
        />
      ))}
    </div>
  );
};

export default ComicReviewsList;
