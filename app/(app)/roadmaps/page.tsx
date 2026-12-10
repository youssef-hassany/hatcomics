"use client";

import React, { useEffect, useRef, useCallback } from "react";
import {
  RoadmapPreviewSkeleton,
  roadmapGrid,
} from "@/components/roadmap/RoadmapPreviewSkeleton";
import RoadmapsHeader from "@/components/roadmap/RoadmapsHeader";
import { ComicButton, EmptyState, HalftoneSection } from "@/components/ui/comic";
import { RoadmapPreviewCard } from "@/components/roadmap/RoadmapPreview";
import { useGetRoadmapsList } from "@/hooks/roadmaps/useGetRoadmapsList";
import { Map } from "lucide-react";

const PostsPage: React.FC = () => {
  const { data, isLoading, isFetchingNextPage, fetchNextPage, hasNextPage } =
    useGetRoadmapsList();

  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  // Flatten all posts from all pages
  const allRoadmaps = data?.pages.flatMap((page) => page.data) || [];

  // Intersection Observer callback
  const handleObserver = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const [target] = entries;
      if (target.isIntersecting && hasNextPage && !isFetchingNextPage) {
        fetchNextPage();
      }
    },
    [fetchNextPage, hasNextPage, isFetchingNextPage]
  );

  // Set up intersection observer
  useEffect(() => {
    const element = loadMoreRef.current;
    if (!element) return;

    observerRef.current = new IntersectionObserver(handleObserver, {
      threshold: 0.1,
    });

    observerRef.current.observe(element);

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [handleObserver]);

  return (
    <div className="min-h-screen bg-[#101014]">
      <RoadmapsHeader />

      <HalftoneSection variant="ink" width="6xl" className="py-12">
        {/* Initial loading skeleton */}
        {isLoading && (
          <div className={roadmapGrid}>
            {[1, 2, 3, 4].map((post) => (
              <RoadmapPreviewSkeleton key={post} />
            ))}
          </div>
        )}

        {/* Roadmaps */}
        {!isLoading && allRoadmaps.length > 0 && (
          <div className={roadmapGrid}>
            {allRoadmaps.map((roadmap) => (
              <RoadmapPreviewCard key={roadmap.id} roadmap={roadmap} />
            ))}
          </div>
        )}

        {/* Load more trigger */}
        {hasNextPage && (
          <div ref={loadMoreRef} className="pt-8">
            {isFetchingNextPage ? (
              <div className={roadmapGrid}>
                {[1, 2].map((skeleton) => (
                  <RoadmapPreviewSkeleton key={skeleton} />
                ))}
              </div>
            ) : (
              <p className="text-center text-base font-semibold text-zinc-400">
                Scroll to load more…
              </p>
            )}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && allRoadmaps.length === 0 && (
          <EmptyState
            icon={<Map />}
            title="No roadmaps yet"
            description="Nobody has shared a reading order yet. Map out one you love."
            action={
              <ComicButton size="sm" href="/roadmaps/create">
                Create a roadmap
              </ComicButton>
            }
          />
        )}
      </HalftoneSection>
    </div>
  );
};

export default PostsPage;
