"use client";

import React, { useEffect, useRef, useCallback } from "react";
import {
  ComicButton,
  EmptyState,
  HalftoneSection,
} from "@/components/ui/comic";
import { useGetBookClubPostsList } from "@/hooks/book-club/useGetBookClubPostsList";
import ThoughtPreview from "@/components/book-club/ThoughtPreview";
import ThoughtPreviewSkeleton from "@/components/book-club/ThoughtPreviewSkeleton";
import { Coffee } from "lucide-react";
import { thoughtGrid } from "./thoughtGrid";

/** Book club thoughts from every comic, newest first, with infinite scroll. */
export default function ComicThoughtsFeed() {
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
    <HalftoneSection variant="ink" width="6xl" className="py-12">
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
              attachments={post.attachments}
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
            <p className="text-base font-semibold text-zinc-400">
              Scroll to load more…
            </p>
          )}
        </div>
      )}

      {/* Empty state */}
      {!isLoading && allPosts.length === 0 && (
        <EmptyState
          icon={<Coffee />}
          title="The club is quiet"
          description="No thoughts yet. Open a comic you're reading and share what you think of it."
          action={
            <ComicButton size="sm" href="/comics">
              Browse comics
            </ComicButton>
          }
        />
      )}
    </HalftoneSection>
  );
}
