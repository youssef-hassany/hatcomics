"use client";

import { useGetComicReviews } from "@/hooks/reviews/useGetComicReviews";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import React from "react";
import ComicReviewSkeleton from "./ComicReviewSkeleton";
import ComicReview from "./ComicReview";
import { CaptionBox } from "@/components/ui/comic";
import { Review } from "@/types/Review";

interface Props {
  comicId: string;
  // When set, lists that release's reviews. When omitted, lists title-level reviews only.
  releaseId?: string;
  /** Reviews rendered on the server, shown before the API answers. */
  initialReviews?: Review[];
}

const ComicReviewsList = ({ comicId, releaseId, initialReviews }: Props) => {
  const { data: reviews, isPending } = useGetComicReviews(
    comicId,
    releaseId,
    initialReviews,
  );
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
