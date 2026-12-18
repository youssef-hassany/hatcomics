import React from "react";
import PostsHeader from "@/components/posts/PostsHeader";
import ThoughtPreviewSkeleton from "@/components/book-club/ThoughtPreviewSkeleton";
import { thoughtGrid } from "@/components/book-club/thoughtGrid";
import { HalftoneSection } from "@/components/ui/comic";

// Shaped like the default tab (Comics thoughts)
const Loading = () => (
  <div className="min-h-screen bg-[#101014]">
    <PostsHeader />
    <HalftoneSection variant="orange" width="6xl" className="py-14">
      <div className={thoughtGrid}>
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <ThoughtPreviewSkeleton key={i} />
        ))}
      </div>
    </HalftoneSection>
  </div>
);

export default Loading;
