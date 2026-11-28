"use client";

import { useGetComicReviews } from "@/hooks/reviews/useGetComicReviews";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import React from "react";
import ComicReviewSkeleton from "./ComicReviewSkeleton";
import ComicReview from "./ComicReview";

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
      <div className="space-y-6">
        {[1, 2, 3, 4, 5].map((el) => (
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
      <p className="text-zinc-400">
        No reviews yet. Be the first to share your thoughts!
      </p>
    );
  }

  return (
    <div className="space-y-6">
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
