"use client";

import ListPreview from "@/components/lists/ListPreview";
import ListPreviewSkeleton from "@/components/lists/ListPreviewSkeleton";
import ListsHeader, { listsGrid } from "@/components/lists/ListsHeader";
import { ComicButton, EmptyState, HalftoneSection } from "@/components/ui/comic";
import { Input } from "@/components/ui/Input";
import { useDebounce } from "@/hooks/common/useDebounce";
import { useGetAllLists } from "@/hooks/lists/useGetAllLists";
import { List, Search } from "lucide-react";
import React, { useCallback, useEffect, useRef, useState } from "react";

const ListsPage = () => {
  const [filter, setFilter] = useState("");
  const filterDebounce = useDebounce(filter);

  const { data, isLoading, isFetchingNextPage, fetchNextPage, hasNextPage } =
    useGetAllLists(filterDebounce);

  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  // Flatten all posts from all pages
  const allLists = data?.pages.flatMap((page) => page.data) || [];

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
      <ListsHeader />

      <HalftoneSection variant="ink" width="7xl" className="py-12">
        <div className="mb-10 max-w-xl">
          <Input
            aria-label="Search lists"
            placeholder="Search for a list..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>

        {/* Initial loading skeleton */}
        {isLoading && (
          <div className={listsGrid}>
            {[1, 2, 3, 4].map((post) => (
              <ListPreviewSkeleton key={post} />
            ))}
          </div>
        )}

        {/* Lists */}
        {!isLoading && allLists.length > 0 && (
          <div className={listsGrid}>
            {allLists.map((list) => (
              <ListPreview
                image={list.image}
                title={list.title}
                user={list.creator}
                key={list.id}
                url={`/lists/${list.id}`}
              />
            ))}
          </div>
        )}

        {/* Load more trigger */}
        {hasNextPage && (
          <div ref={loadMoreRef} className="pt-10">
            {isFetchingNextPage ? (
              <div className={listsGrid}>
                {[1, 2, 3, 4].map((skeleton) => (
                  <ListPreviewSkeleton key={skeleton} />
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
        {!isLoading && allLists.length === 0 && (
          <EmptyState
            icon={<List />}
            title={filter ? "No matching lists" : "No lists yet"}
            description={
              filter
                ? "No list matches that search. Try other words."
                : "Nobody has made a list yet. Start one: your favourites, a ranking, a reading guide."
            }
            action={
              filter ? (
                <ComicButton size="sm" onClick={() => setFilter("")}>
                  Clear search
                </ComicButton>
              ) : (
                <ComicButton size="sm" href="/lists/create">
                  Create a list
                </ComicButton>
              )
            }
          />
        )}
      </HalftoneSection>
    </div>
  );
};

export default ListsPage;
