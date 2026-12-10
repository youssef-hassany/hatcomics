import PostCardSkeleton from "@/components/posts/PostCardSkeleton";
import PostsHeader, { postsGrid } from "@/components/posts/PostsHeader";
import { HalftoneSection } from "@/components/ui/comic";
import React from "react";

const Loading = () => {
  return (
    <div className="min-h-screen bg-[#101014]">
      <PostsHeader />
      <HalftoneSection variant="ink" width="6xl" className="py-12">
        <div className={postsGrid}>
          {[1, 2, 3, 4].map((post) => (
            <PostCardSkeleton key={post} />
          ))}
        </div>
      </HalftoneSection>
    </div>
  );
};

export default Loading;
