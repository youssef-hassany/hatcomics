import { useToggleBookmark } from "@/hooks/bookmarks/useToggleBookmark";
import { PostPreview } from "@/types/Post";
import { Bookmark } from "lucide-react";
import ReactionButton from "@/components/ui/ReactionButton";
import React, { useState } from "react";
import ComponentProtector from "../common/ComponentProtector";

const BookmarkHandler = ({ post }: { post: PostPreview }) => {
  const { mutateAsync: toggleBookmark } = useToggleBookmark();
  const [isBookmarked, setIsBookmarked] = useState(post.isBookmarked || false);
  const [optimisticCount, setOptimisticCount] = useState(post._count.bookmarks);

  const handleClick = async () => {
    // Optimistic updates
    const wasBookmarked = isBookmarked;
    setIsBookmarked(!wasBookmarked);
    setOptimisticCount((prev) => (wasBookmarked ? prev - 1 : prev + 1));

    try {
      await toggleBookmark({
        isBookmarked: wasBookmarked,
        postId: post.id,
      });
    } catch (error) {
      // Revert optimistic updates on error
      setIsBookmarked(wasBookmarked);
      setOptimisticCount((prev) => (wasBookmarked ? prev + 1 : prev - 1));
      console.error(error);
    }
  };

  return (
    <ComponentProtector>
      <ReactionButton
        Icon={Bookmark}
        active={isBookmarked}
        count={optimisticCount}
        label="Bookmark"
        onClick={handleClick}
      />
    </ComponentProtector>
  );
};

export default BookmarkHandler;
