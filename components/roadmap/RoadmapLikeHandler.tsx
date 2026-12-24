import { Heart } from "lucide-react";
import LikersButton from "@/components/common/LikersButton";
import ReactionButton from "@/components/ui/ReactionButton";
import React, { useState } from "react";
import ComponentProtector from "../common/ComponentProtector";
import { useRoadmapLike } from "@/hooks/roadmaps/useRoadmapLike";
import { RoadmapType } from "@/types/Roadmap";

const RoadmapLikeHandler: React.FC<{ roadmap: RoadmapType }> = ({
  roadmap,
}) => {
  const { mutateAsync: toggleLike } = useRoadmapLike();

  const [isLiked, setIsLiked] = useState(roadmap.isLikedByCurrentUser || false);
  const [optimisticCount, setOptimisticCount] = useState(
    roadmap._count.likes || 0
  );

  const handleLike = async () => {
    // Optimistic updates
    const wasLiked = isLiked;
    setIsLiked(!wasLiked);
    setOptimisticCount((prev) => (wasLiked ? prev - 1 : prev + 1));

    try {
      await toggleLike({
        roadmapId: roadmap.id,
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
      <LikersButton contentType="roadmap" contentId={roadmap.id} count={optimisticCount} />
    </ComponentProtector>
  );
};

export default RoadmapLikeHandler;
