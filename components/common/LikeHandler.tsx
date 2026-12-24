"use client";

import { useLike } from "@/hooks/likes/useLike";
import { ContentType } from "@/types/Common";
import { Heart } from "lucide-react";
import LikersButton from "@/components/common/LikersButton";
import ReactionButton from "@/components/ui/ReactionButton";
import React, { useState } from "react";

interface Props {
  isLikedByCurrentUser: boolean;
  likesInitialCount: number;
  contentType: ContentType;
  contentId: string;
}

const LikeHandler = ({
  isLikedByCurrentUser = false,
  likesInitialCount = 0,
  contentId,
  contentType,
}: Props) => {
  const { mutateAsync: toggleLike } = useLike();

  const [isLiked, setIsLiked] = useState(isLikedByCurrentUser);
  const [optimisticCount, setOptimisticCount] = useState(likesInitialCount);

  const handleLike = async () => {
    // Optimistic updates
    const wasLiked = isLiked;
    setIsLiked(!wasLiked);
    setOptimisticCount((prev) => (wasLiked ? prev - 1 : prev + 1));

    try {
      await toggleLike({
        contentId,
        isLiked: wasLiked, // Pass the original state
        contentType,
      });
    } catch (error) {
      // Revert optimistic updates on error
      setIsLiked(wasLiked);
      setOptimisticCount((prev) => (wasLiked ? prev + 1 : prev - 1));
      console.error("Failed to toggle like:", error);
    }
  };

  return (
    <>
      <ReactionButton
        Icon={Heart}
        active={isLiked}
        count={optimisticCount}
        label="Like"
        onClick={handleLike}
      />
      <LikersButton contentType={contentType} contentId={contentId} count={optimisticCount} />
    </>
  );
};

export default LikeHandler;
