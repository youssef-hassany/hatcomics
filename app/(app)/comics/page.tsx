"use client";

import { useGetComicsList } from "@/hooks/comics/useGetComicsList";
import React, { useEffect, useRef, useState } from "react";
import { Book, Search, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import ComicCardSkeleton from "@/components/comics/ComicCardSekelton";
import ComicCard from "@/components/comics/ComicCard";
import ComicFilterStrip from "@/components/comics/ComicFilterStrip";
import PageHeader from "@/components/ui/PageHeader";
import { Input } from "@/components/ui/Input";
import { ComicPreview } from "@/types/Comic";
import { useDebounce } from "@/hooks/common/useDebounce";
import {
  ComicButton,
  ComicPanel,
  ComicSelect,
  EmptyState,
  HalftoneSection,
  display,
} from "@/components/ui/comic";
import { comicGrid } from "@/components/comics/ComicCard";
import Pagination from "@/components/ui/Pagination";

const PAGE_SIZE = 20;

const StoredComicsPage = () => {
  const [comicNameFilter, setComicNameFilter] = useState("");
  const [characterFilter, setCharacterFilter] = useState("");
  const [publisherFilter, setPublisherFilter] = useState("");
  const [authorFilter, setAuthorFilter] = useState("");
  const [beginnerFriendlyOnly, setBeginnerFriendlyOnly] = useState(false);
  const [indieOnly, setIndieOnly] = useState(false);
  const [arabicOnly, setArabicOnly] = useState(false);
  const [longevityFilter, setLongevityFilter] = useState<
    "short" | "medium" | "long" | undefined
  >(undefined);
  const [sortBy, setSortBy] = useState<
    "A-Z" | "Z-A" | "rating" | "none" | undefined
  >(undefined);
  const [showFilters, setShowFilters] = useState(false);

  const debouncedComicName = useDebounce(comicNameFilter, 500);
  const debouncedCharacter = useDebounce(characterFilter, 500);
  const debouncedPublisher = useDebounce(publisherFilter, 500);
  const debouncedAuthor = useDebounce(authorFilter, 500);

  const filters = {
    name: debouncedComicName || undefined,
    character: debouncedCharacter || undefined,
    publisher: debouncedPublisher || undefined,
    author: debouncedAuthor || undefined,
    isBeginnerFriendly: beginnerFriendlyOnly || undefined,
    isIndie: indieOnly || undefined,
    longevity: longevityFilter,
    sortBy: sortBy,
    language: arabicOnly ? ("ar" as const) : undefined,
  };

  const { data: comicsList, isLoading, error } = useGetComicsList(filters);

  // Pagination. The API returns every match (it filters and sorts some
  // fields in memory), so pages are sliced here.
  const [page, setPage] = useState(1);
  const resultsRef = useRef<HTMLDivElement>(null);
  const filtersKey = JSON.stringify(filters);
  useEffect(() => setPage(1), [filtersKey]);

  const totalPages = Math.max(1, Math.ceil((comicsList?.length ?? 0) / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageComics = comicsList?.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE) ?? [];

  const goToPage = (next: number) => {
    setPage(next);
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const clearAllFilters = () => {
    setComicNameFilter("");
    setCharacterFilter("");
    setPublisherFilter("");
    setAuthorFilter("");
    setBeginnerFriendlyOnly(false);
    setIndieOnly(false);
    setArabicOnly(false);
    setLongevityFilter(undefined);
    setSortBy(undefined);
  };

  const hasActiveFilters =
    comicNameFilter ||
    characterFilter ||
    publisherFilter ||
    authorFilter ||
    beginnerFriendlyOnly ||
    indieOnly ||
    arabicOnly ||
    longevityFilter ||
    sortBy;

  // Typed filters hidden in the panel, shown as a count on its button
  const panelFilterCount = [publisherFilter, authorFilter, characterFilter].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-[#101014]">
      <PageHeader
        Icon={Book}
        title="Comics"
        description="Browse every comic our community has added to the collection."
      />

      {/* Toolbar */}
      <HalftoneSection variant="ink" width="7xl" className="py-5 sm:py-8">
        <div className="flex flex-col gap-3 sm:gap-4 lg:flex-row lg:items-end">
          <div className="flex-1">
            <Input
              aria-label="Search comics by title or character"
              value={comicNameFilter}
              onChange={(e) => setComicNameFilter(e.target.value)}
              placeholder="Search by title or character, e.g. Iron Man"
              leftIcon={<Search className="h-5 w-5" />}
              className="max-sm:py-2 max-sm:text-base"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:w-[24rem] xl:w-[30rem]">
            <ComicSelect
              aria-label="Series length"
              className="max-sm:py-1.5 max-sm:pl-3 max-sm:pr-9 max-sm:text-base"
              value={longevityFilter || ""}
              onChange={(e) =>
                setLongevityFilter((e.target.value || undefined) as typeof longevityFilter)
              }
            >
              <option value="">Any length</option>
              <option value="short">Short (1-12 issues)</option>
              <option value="medium">Medium (13-30 issues)</option>
              <option value="long">Long (over 30 issues)</option>
            </ComicSelect>
            <ComicSelect
              aria-label="Sort comics"
              className="max-sm:py-1.5 max-sm:pl-3 max-sm:pr-9 max-sm:text-base"
              value={sortBy || "none"}
              onChange={(e) => {
                const value = e.target.value;
                setSortBy(
                  value === "none"
                    ? undefined
                    : (value as "A-Z" | "Z-A" | "rating")
                );
              }}
            >
              <option value="none">{comicNameFilter.trim() ? "Best match" : "Default order"}</option>
              <option value="A-Z">Title (A-Z)</option>
              <option value="Z-A">Title (Z-A)</option>
              <option value="rating">Rating (high to low)</option>
            </ComicSelect>
          </div>
        </div>

        <div className="mt-4 sm:mt-6">
          <ComicFilterStrip
            beginnerFriendly={{ active: beginnerFriendlyOnly, onChange: setBeginnerFriendlyOnly }}
            indie={{ active: indieOnly, onChange: setIndieOnly }}
            arabic={{ active: arabicOnly, onChange: setArabicOnly }}
            more={{
              panelId: "comic-filters",
              open: showFilters,
              count: panelFilterCount,
              onToggle: () => setShowFilters(!showFilters),
            }}
          />
        </div>

        {/* Typed filters (open on click) */}
        <AnimatePresence initial={false}>
          {showFilters && (
            <motion.div
              id="comic-filters"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
              className="overflow-hidden"
            >
              {/* Padding keeps the hard shadow inside the clipped area */}
              <div className="pb-3 pr-3 pt-6">
                <ComicPanel fill="ink" shadow="orange" padding="md">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
                    <Input
                      label="Publisher"
                      value={publisherFilter}
                      onChange={(e) => setPublisherFilter(e.target.value)}
                      placeholder="e.g. Marvel"
                    />
                    <Input
                      label="Author"
                      value={authorFilter}
                      onChange={(e) => setAuthorFilter(e.target.value)}
                      placeholder="e.g. Hickman"
                    />
                    <Input
                      label="Character"
                      value={characterFilter}
                      onChange={(e) => setCharacterFilter(e.target.value)}
                      placeholder="e.g. Spider-Man"
                    />
                  </div>
                </ComicPanel>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </HalftoneSection>

      {/* Results: a paper page of covers */}
      <HalftoneSection variant="paper" width="7xl" className="min-h-[60vh] py-12">
        {error && (
          <ComicPanel fill="red" padding="sm" className="mb-8 w-fit font-semibold text-white">
            Couldn&apos;t load comics: {error.message}. Refresh the page to try again.
          </ComicPanel>
        )}

        {isLoading ? (
          <div className={comicGrid}>
            {Array.from({ length: 10 }).map((_, index) => (
              <ComicCardSkeleton key={index} onLight />
            ))}
          </div>
        ) : !comicsList || comicsList.length === 0 ? (
          !error && (
            <EmptyState
              icon={<Book />}
              title={hasActiveFilters ? "No matches" : "No comics yet"}
              description={
                hasActiveFilters
                  ? "No comic matches all of these filters. Loosen one or clear them all."
                  : "The collection is empty for now. Check back soon."
              }
              action={
                hasActiveFilters ? (
                  <ComicButton size="sm" variant="ink" onClick={clearAllFilters}>
                    Clear filters
                  </ComicButton>
                ) : undefined
              }
            />
          )
        ) : (
          <>
            <div ref={resultsRef} className="mb-8 flex scroll-mt-24 flex-wrap items-baseline justify-between gap-2">
              <p className="text-lg font-semibold text-zinc-700">
                <span className={`${display.className} mr-1 text-3xl tracking-wide text-black`}>
                  {comicsList.length}
                </span>
                {comicsList.length === 1 ? "comic" : "comics"}
                {hasActiveFilters && " match your filters"}
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="ml-3 inline-flex cursor-pointer items-center gap-1 font-bold text-black underline decoration-2 underline-offset-2 hover:text-orange-700 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    Clear all
                  </button>
                )}
              </p>
              {totalPages > 1 && (
                <p className="text-base font-semibold text-zinc-600">
                  Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                  {Math.min(currentPage * PAGE_SIZE, comicsList.length)} · page {currentPage} of {totalPages}
                </p>
              )}
            </div>

            <div className={comicGrid}>
              {pageComics.map((comic: ComicPreview) => (
                <ComicCard comic={comic} key={comic.id} onLight />
              ))}
            </div>

            <Pagination
              page={currentPage}
              totalPages={totalPages}
              onPageChange={goToPage}
              onLight
              label="Comic pages"
              className="mt-14"
            />
          </>
        )}
      </HalftoneSection>
    </div>
  );
};

export default StoredComicsPage;
