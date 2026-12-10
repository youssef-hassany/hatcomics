"use client";

import React, { useEffect, useRef, useCallback } from "react";
import { useGetPostsList } from "@/hooks/posts/useGetPostsList";
import PostCard from "@/components/posts/PostCard";
import PostCardSkeleton from "@/components/posts/PostCardSkeleton";
import PostsHeader, { postsGrid } from "@/components/posts/PostsHeader";
import { ComicButton, EmptyState, HalftoneSection } from "@/components/ui/comic";
import { Newspaper, PenLine } from "lucide-react";

const PostsPage: React.FC = () => {
  const { data, isLoading, isFetchingNextPage, fetchNextPage, hasNextPage } =
    useGetPostsList();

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
      <PostsHeader />

      <HalftoneSection variant="ink" width="6xl" className="py-12">
        {/* Initial loading skeleton */}
        {isLoading && (
          <div className={postsGrid}>
            {[1, 2, 3, 4].map((post) => (
              <PostCardSkeleton key={post} />
            ))}
          </div>
        )}

        {/* Posts list */}
        {!isLoading && allPosts.length > 0 && (
          <div className={postsGrid}>
            {allPosts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        )}

        {/* Load more trigger */}
        {hasNextPage && (
          <div ref={loadMoreRef} className="flex justify-center pt-8">
            {isFetchingNextPage ? (
              <div className={`${postsGrid} w-full`}>
                {[1, 2].map((skeleton) => (
                  <PostCardSkeleton key={skeleton} />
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
            icon={<Newspaper />}
            title="No posts yet"
            description="Nobody has posted yet. Write the first one and get the conversation going."
            action={
              <ComicButton size="sm" href="/posts/create" icon={<PenLine className="h-5 w-5" />}>
                Write a post
              </ComicButton>
            }
          />
        )}
      </HalftoneSection>
    </div>
  );
};

export default PostsPage;
