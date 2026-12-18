"use client";

import React, { useEffect, useRef, useCallback } from "react";
import PageHeader from "@/components/ui/PageHeader";
import { ComicButton, EmptyState, HalftoneSection } from "@/components/ui/comic";
import { useGetBookClubPostsList } from "@/hooks/book-club/useGetBookClubPostsList";
import ThoughtPreview from "@/components/book-club/ThoughtPreview";
import ThoughtPreviewSkeleton from "@/components/book-club/ThoughtPreviewSkeleton";
import { Coffee } from "lucide-react";

const BookClubsPage: React.FC = () => {
  const { data, isLoading, isFetchingNextPage, fetchNextPage, hasNextPage } =
    useGetBookClubPostsList();

  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  // Flatten all posts from all pages
  const allPosts = data?.pages.flatMap((page) => page.data) || [];

  // Intersection Observer callback
  const handleObserver = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const [target] = entries;
      if (target.isIntersecting && hasNextPage && !isFetchingNextPage) {
        fetchNextPage();
      }
    },
    [fetchNextPage, hasNextPage, isFetchingNextPage],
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
      <PageHeader
        Icon={Coffee}
        title="Book club"
        description="Reactions and thoughts from readers, straight from each comic's book club."
      />

      <HalftoneSection variant="orange" width="6xl" className="py-14">
        {/* Initial loading skeleton */}
        {isLoading && (
          <div className={thoughtGrid}>
            {[1, 2, 3, 4, 5, 6].map((post) => (
              <ThoughtPreviewSkeleton key={post} />
            ))}
          </div>
        )}

        {/* Thoughts */}
        {!isLoading && allPosts.length > 0 && (
          <div className={thoughtGrid}>
            {allPosts.map((post) => (
              <ThoughtPreview
                key={post.id}
                comic={post.comic}
                createdAt={post.createdAt}
                thoughtContent={post.content}
                thoughtId={post.id}
                user={post.user}
                hasSpoiler={post.hasSpoiler}
                release={post.release}
              />
            ))}
          </div>
        )}

        {/* Load more trigger */}
        {hasNextPage && (
          <div ref={loadMoreRef} className="flex justify-center pt-12">
            {isFetchingNextPage ? (
              <div className={`${thoughtGrid} w-full`}>
                {[1, 2, 3].map((skeleton) => (
                  <ThoughtPreviewSkeleton key={skeleton} />
                ))}
              </div>
            ) : (
              <p className="text-base font-bold text-black">Scroll to load more…</p>
            )}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && allPosts.length === 0 && (
          <EmptyState
            icon={<Coffee />}
            title="The club is quiet"
            description="No thoughts yet. Open a comic you're reading and share what you think in its book club."
            action={
              <ComicButton size="sm" variant="ink" shadow="light" href="/comics">
                Browse comics
              </ComicButton>
            }
          />
        )}
      </HalftoneSection>
    </div>
  );
};

// grid-cols-1 (minmax(0, 1fr)) lets the column shrink on phones; without it
// the speaker line's nowrap text widened the column past the screen.
const thoughtGrid = "grid grid-cols-1 gap-x-8 gap-y-16 md:grid-cols-2 md:gap-y-14 lg:grid-cols-3";

export default BookClubsPage;
