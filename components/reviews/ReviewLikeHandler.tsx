import { Heart } from "lucide-react";
import LikersButton from "@/components/common/LikersButton";
import ReactionButton from "@/components/ui/ReactionButton";
import React, { useState } from "react";
import ComponentProtector from "../common/ComponentProtector";
import { Review } from "@/types/Review";
import { useReviewLike } from "@/hooks/reviews/useReviewLike";

const ReviewLikeHandler: React.FC<{ review: Review }> = ({ review }) => {
  const { mutateAsync: toggleLike } = useReviewLike();

  const [isLiked, setIsLiked] = useState(review.isLikedByCurrentUser || false);
  const [optimisticCount, setOptimisticCount] = useState(
    review._count?.likes || 0,
  );

  const handleLike = async () => {
    // Optimistic updates
    const wasLiked = isLiked;
    setIsLiked(!wasLiked);
    setOptimisticCount((prev) => (wasLiked ? prev - 1 : prev + 1));

    try {
      await toggleLike({
        reviewId: review.id,
        isLiked: wasLiked, // Pass the original state
      });
    } catch (error) {
      // Revert optimistic updates on error
      setIsLiked(wasLiked);
      setOptimisticCount((prev) => (wasLiked ? prev + 1 : prev - 1));
      console.error("Failed to toggle like:", error);
    }
  };

  return (
    <ComponentProtector>
      <ReactionButton
        Icon={Heart}
        active={isLiked}
        count={optimisticCount}
        label="Like"
        onClick={handleLike}
      />
      <LikersButton contentType="review" contentId={review.id} count={optimisticCount} />
    </ComponentProtector>
  );
};

export default ReviewLikeHandler;
