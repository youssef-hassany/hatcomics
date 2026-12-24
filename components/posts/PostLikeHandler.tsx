import { usePostLike } from "@/hooks/posts/usePostLike";
import { PostPreview } from "@/types/Post";
import { Heart } from "lucide-react";
import LikersButton from "@/components/common/LikersButton";
import ReactionButton from "@/components/ui/ReactionButton";
import React, { useState } from "react";

const PostLikeHandler: React.FC<{ post: PostPreview }> = ({ post }) => {
  const { mutateAsync: toggleLike } = usePostLike();

  const [isLiked, setIsLiked] = useState(post.isLikedByCurrentUser || false);
  const [optimisticCount, setOptimisticCount] = useState(
    post._count.likes || 0
  );

  const handleLike = async () => {
    // Optimistic updates
    const wasLiked = isLiked;
    setIsLiked(!wasLiked);
    setOptimisticCount((prev) => (wasLiked ? prev - 1 : prev + 1));

    try {
      await toggleLike({
        postId: post.id,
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
    <>
      <ReactionButton
        Icon={Heart}
        active={isLiked}
        count={optimisticCount}
        label="Like"
        onClick={handleLike}
      />
      <LikersButton contentType="post" contentId={post.id} count={optimisticCount} />
    </>
  );
};

export default PostLikeHandler;
