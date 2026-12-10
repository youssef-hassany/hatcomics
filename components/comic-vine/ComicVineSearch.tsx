"use client";

import { useGetComicVineComics } from "@/hooks/comic-vine/useGetComicVineComics";
import React, { useEffect, useRef, useState } from "react";
import { Calendar, Book } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/button";
import {
  ComicField,
  ComicSelect,
  FormMessage,
  Skeleton,
  display,
} from "@/components/ui/comic";
import { useDebounce } from "@/hooks/common/useDebounce";
import { ComicIssue } from "@/types/comic-vine";

interface Props {
  /** Called with the raw Comic Vine result the user picked. */
  onPick: (comic: ComicIssue) => void;
  /** Label for each result's button. */
  actionLabel?: string;
  defaultType?: string;
  /** Three columns on large screens (full-page use). */
  wide?: boolean;
}

/** Comic Vine search with type filter, results and infinite scroll. */
const ComicVineSearch = ({
  onPick,
  actionLabel = "Use this",
  defaultType = "volume",
  wide = false,
}: Props) => {
  const [searchQuery, setSearchQuery] = useState("spider-man");
  const [resourceType, setResourceType] = useState(defaultType);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const searchDebounce = useDebounce(searchQuery);

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    error,
  } = useGetComicVineComics(searchDebounce, resourceType);

  // Flatten all pages of results
  const allComics = data?.pages.flatMap((page) => page.results) ?? [];
  const totalResults = data?.pages[0]?.totalResults ?? 0;

  // Intersection Observer for infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 }
    );

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }

    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  const formatDate = (dateString: string) => {
    if (!dateString) return "Unknown";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const stripHtmlTags = (html: string) => {
    if (!html) return "";
    return html
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, " ")
      .trim();
  };

  const resourceOptions = [
    { value: "issue", label: "Issues" },
    { value: "volume", label: "Volumes" },
    { value: "character", label: "Characters" },
    { value: "story_arc", label: "Story Arcs" },
    { value: "publisher", label: "Publishers" },
    { value: "person", label: "People" },
    { value: "team", label: "Teams" },
  ];

  const truncateText = (text: string, maxLength: number) => {
    if (!text) return "";
    const cleanText = stripHtmlTags(text);
    return cleanText.length <= maxLength
      ? cleanText
      : cleanText.substring(0, maxLength) + "...";
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // This list opens in a portaled modal inside other forms; React events
    // bubble through portals, so keep this submit from reaching them.
    e.stopPropagation();
    // The query will automatically refetch due to dependency change
  };

  const resultGrid = wide ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" : "grid gap-4 sm:grid-cols-2";

  return (
    <div className="space-y-6">
      {/* Search + type */}
      <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Input
            id="comic-vine-search"
            label="Search Comic Vine"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Comics, characters, volumes..."
          />
        </div>
        <ComicField id="comic-vine-type" label="Type">
          <ComicSelect
            id="comic-vine-type"
            value={resourceType}
            onChange={(e) => setResourceType(e.target.value)}
          >
            {resourceOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </ComicSelect>
        </ComicField>
      </form>

      {error && (
        <FormMessage tone="error">
          Couldn&apos;t reach Comic Vine ({error.message}). Try again in a moment.
        </FormMessage>
      )}

      {isLoading ? (
        <div className={resultGrid}>
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-44 w-full" />
          ))}
        </div>
      ) : allComics.length === 0 ? (
        <p className="border-2 border-dashed border-zinc-700 p-8 text-center text-base text-zinc-400">
          Nothing found. Try a different search or type.
        </p>
      ) : (
        <>
          <p className="text-base font-medium text-zinc-300">
            <span className="font-bold text-yellow-300">{totalResults.toLocaleString()}</span>{" "}
            results · showing {allComics.length}
          </p>

          <ul className={resultGrid}>
            {allComics.map((comic, index) => (
              <li
                key={`${comic.id}-${index}`}
                className="flex gap-4 border-[3px] border-zinc-700 bg-zinc-950 p-3"
              >
                <div className="relative h-36 w-24 shrink-0 border-2 border-black bg-zinc-800">
                  <img
                    src={comic.image?.original_url || comic.image?.super_url}
                    alt={comic.name}
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = "none";
                      target.nextElementSibling?.classList.remove("hidden");
                    }}
                  />
                  <div className="absolute inset-0 hidden items-center justify-center [&:not(.hidden)]:flex">
                    <Book className="h-8 w-8 text-zinc-500" aria-hidden="true" />
                  </div>
                  {comic.issue_number && (
                    <span className="absolute -right-2 -top-2 border-2 border-black bg-yellow-300 px-1.5 text-xs font-bold text-black">
                      #{comic.issue_number}
                    </span>
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col">
                  <h3 className={`${display.className} line-clamp-2 text-xl leading-tight tracking-wide text-zinc-100`}>
                    {comic.name || "Untitled"}
                  </h3>
                  {comic.volume?.name && (
                    <p className="truncate text-sm font-semibold text-orange-500">{comic.volume.name}</p>
                  )}
                  <p className="mt-1 line-clamp-2 text-sm text-zinc-400">
                    {truncateText(comic.description, 120) || "No description available."}
                  </p>
                  {(comic.cover_date || comic.store_date) && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-zinc-500">
                      <Calendar className="h-3 w-3" aria-hidden="true" />
                      {comic.cover_date
                        ? `Cover ${formatDate(comic.cover_date)}`
                        : `Store ${formatDate(comic.store_date)}`}
                    </p>
                  )}
                  <div className="mt-auto pt-2">
                    <Button
                      type="button"
                      onClick={() => onPick(comic)}
                      className="px-3 py-0.5 text-base"
                      shadow="light"
                    >
                      {actionLabel}
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {/* Infinite scroll trigger */}
          <div ref={loadMoreRef}>
            {isFetchingNextPage && (
              <div className={resultGrid}>
                {Array.from({ length: 2 }).map((_, index) => (
                  <Skeleton key={index} className="h-44 w-full" />
                ))}
              </div>
            )}
            {!hasNextPage && allComics.length > 0 && (
              <p className="py-4 text-center text-sm font-semibold text-zinc-500">
                That&apos;s everything.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default ComicVineSearch;
