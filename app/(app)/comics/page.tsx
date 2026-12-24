"use client";

import { useGetComicsList } from "@/hooks/comics/useGetComicsList";
import React, { useEffect, useRef, useState } from "react";
import { Book, SlidersHorizontal, Search, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import ComicCardSkeleton from "@/components/comics/ComicCardSekelton";
import ComicCard from "@/components/comics/ComicCard";
import PageHeader from "@/components/ui/PageHeader";
import { Input } from "@/components/ui/Input";
import { ComicPreview } from "@/types/Comic";
import { useDebounce } from "@/hooks/common/useDebounce";
import {
  ComicButton,
  ComicChip,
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
  const [isBeginnerFriendlyFilter, setisBeginnerFriendlyFilter] = useState<
    boolean | undefined
  >(undefined);
  const [isIndieFilter, setIsIndieFilter] = useState<boolean | undefined>(
    undefined
  );
  const [longevityFilter, setLongevityFilter] = useState<
    "short" | "medium" | "long" | undefined
  >(undefined);
  const [sortBy, setSortBy] = useState<
    "A-Z" | "Z-A" | "rating" | "none" | undefined
  >(undefined);
  const [language, setLanguage] = useState<"ar" | "" | undefined>(undefined);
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
    isBeginnerFriendly: isBeginnerFriendlyFilter,
    isIndie: isIndieFilter,
    longevity: longevityFilter,
    sortBy: sortBy,
    language: language || undefined,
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
    setisBeginnerFriendlyFilter(undefined);
    setIsIndieFilter(undefined);
    setLongevityFilter(undefined);
    setSortBy(undefined);
    setLanguage(undefined);
  };

  const hasActiveFilters =
    comicNameFilter ||
    characterFilter ||
    publisherFilter ||
    authorFilter ||
    isBeginnerFriendlyFilter !== undefined ||
    isIndieFilter !== undefined ||
    longevityFilter ||
    sortBy ||
    language;

  // Filters hidden in the panel, shown as a count on the toggle
  const panelFilterCount = [
    characterFilter,
    publisherFilter,
    authorFilter,
    isBeginnerFriendlyFilter !== undefined,
    isIndieFilter !== undefined,
    longevityFilter,
    language,
  ].filter(Boolean).length;

  const yesNo = (value: boolean | undefined) =>
    value === undefined ? "" : value.toString();
  const parseYesNo = (value: string) =>
    value === "" ? undefined : value === "true";

  return (
    <div className="min-h-screen bg-[#101014]">
      <PageHeader
        Icon={Book}
        title="Comics"
        description="Browse every comic our community has added to the collection."
      />

      {/* Toolbar */}
      <HalftoneSection variant="ink" width="7xl" className="py-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
          <div className="flex-1">
            <Input
              aria-label="Search comics by title or character"
              value={comicNameFilter}
              onChange={(e) => setComicNameFilter(e.target.value)}
              placeholder="Search by title or character, e.g. Iron Man"
              leftIcon={<Search className="h-5 w-5" />}
            />
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="w-56">
              <ComicSelect
                aria-label="Sort comics"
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

            <ComicChip
              active={showFilters}
              aria-expanded={showFilters}
              aria-controls="comic-filters"
              onClick={() => setShowFilters(!showFilters)}
              className="py-2"
            >
              <SlidersHorizontal className="h-5 w-5" />
              Filters
              {panelFilterCount > 0 && (
                <span className="ml-1 border-2 border-black bg-orange-600 px-1.5 text-base leading-tight text-white">
                  {panelFilterCount}
                </span>
              )}
            </ComicChip>

            {hasActiveFilters && (
              <ComicButton
                size="sm"
                variant="danger"
                shadow="light"
                onClick={clearAllFilters}
              >
                <X className="h-5 w-5" aria-hidden="true" />
                Clear all
              </ComicButton>
            )}
          </div>
        </div>

        {/* Filter panel (opens on click) */}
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
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
                    <Input
                      label="Character"
                      value={characterFilter}
                      onChange={(e) => setCharacterFilter(e.target.value)}
                      placeholder="e.g. Spider-Man"
                    />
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
                    <ComicSelect
                      label="Series length"
                      value={longevityFilter || ""}
                      onChange={(e) => {
                        const value = e.target.value;
                        setLongevityFilter(
                          value === ""
                            ? undefined
                            : (value as "short" | "medium" | "long")
                        );
                      }}
                    >
                      <option value="">Any length</option>
                      <option value="short">Short (1-12 issues)</option>
                      <option value="medium">Medium (13-30 issues)</option>
                      <option value="long">Long (30+ issues)</option>
                    </ComicSelect>
                    <ComicSelect
                      label="Beginner friendly"
                      value={yesNo(isBeginnerFriendlyFilter)}
                      onChange={(e) =>
                        setisBeginnerFriendlyFilter(parseYesNo(e.target.value))
                      }
                    >
                      <option value="">All</option>
                      <option value="true">Yes</option>
                      <option value="false">No</option>
                    </ComicSelect>
                    <ComicSelect
                      label="Indie comics"
                      value={yesNo(isIndieFilter)}
                      onChange={(e) => setIsIndieFilter(parseYesNo(e.target.value))}
                    >
                      <option value="">All</option>
                      <option value="true">Yes</option>
                      <option value="false">No</option>
                    </ComicSelect>
                    <ComicSelect
                      label="Language"
                      value={language === undefined ? "" : language.toString()}
                      onChange={(e) =>
                        setLanguage(e.target.value === "" ? undefined : "ar")
                      }
                    >
                      <option value="">All</option>
                      <option value="ar">Arabic</option>
                    </ComicSelect>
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
