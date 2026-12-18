"use client";

import ListPreview from "@/components/lists/ListPreview";
import ListPreviewSkeleton from "@/components/lists/ListPreviewSkeleton";
import { listsGrid } from "@/components/lists/ListsHeader";
import {
  ComicButton,
  EmptyState,
  HalftoneSection,
} from "@/components/ui/comic";
import { Input } from "@/components/ui/Input";
import { useDebounce } from "@/hooks/common/useDebounce";
import { useGetAllLists } from "@/hooks/lists/useGetAllLists";
import { List, Search } from "lucide-react";
import React, { useCallback, useEffect, useRef, useState } from "react";

const COPY = {
  flat: {
    noun: "lists",
    search: "Search for a list...",
    empty:
      "Nobody has made a list yet. Start one: your favourites or a reading guide.",
    createHref: "/lists/create",
    createLabel: "Create a list",
  },
  numbered: {
    noun: "tier lists",
    search: "Search for a tier list...",
    empty:
      "Nobody has ranked anything yet. Make a numbered list and set the order.",
    createHref: "/lists/create?type=numbered",
    createLabel: "Create a tier list",
  },
} as const;

/**
 * Search + grid of lists of one type, with infinite scroll.
 * "flat" = the Lists tab, "numbered" (rankings) = the Tier lists tab.
 */
export default function ListsFeed({ type }: { type: "flat" | "numbered" }) {
  const copy = COPY[type];
  const noun = copy.noun;
  const [filter, setFilter] = useState("");
  const filterDebounce = useDebounce(filter);

  const { data, isLoading, isFetchingNextPage, fetchNextPage, hasNextPage } =
    useGetAllLists(filterDebounce, type);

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
    <HalftoneSection variant="ink" width="7xl" className="py-12">
      <div className="mb-10 max-w-xl">
        <Input
          aria-label={`Search ${noun}`}
          placeholder={copy.search}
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
          title={filter ? `No matching ${noun}` : `No ${noun} yet`}
          description={
            filter
              ? `No ${noun.slice(0, -1)} matches that search. Try other words.`
              : copy.empty
          }
          action={
            filter ? (
              <ComicButton size="sm" onClick={() => setFilter("")}>
                Clear search
              </ComicButton>
            ) : (
              <ComicButton size="sm" href={copy.createHref}>
                {copy.createLabel}
              </ComicButton>
            )
          }
        />
      )}
    </HalftoneSection>
  );
}
