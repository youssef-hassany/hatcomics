"use client";

import { useGetComicsList } from "@/hooks/comics/useGetComicsList";
import React, { useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/button";
import Pagination from "@/components/ui/Pagination";
import { FormMessage, cn } from "@/components/ui/comic";
import ComicCardSkeleton from "@/components/comics/ComicCardSekelton";
import { ComicCardData } from "@/types/Comic";
import { useDebounce } from "@/hooks/common/useDebounce";
import ComicCard from "@/components/comics/ComicCard";
import { ImportedComic } from "@/types/Roadmap";

interface Props {
  onSelect: (comic: ImportedComic) => void;
}

const LocalComicsList = ({ onSelect }: Props) => {
  const [comicNameFilter, setComicNameFilter] = useState("");
  const [page, setPage] = useState(1);
  const resultsRef = useRef<HTMLParagraphElement>(null);

  const debouncedComicName = useDebounce(comicNameFilter, 500);

  const filters = {
    name: debouncedComicName || undefined,
  };

  const { data: results, isLoading, isPlaceholderData, error } = useGetComicsList(filters, page);

  const search = (text: string) => {
    setComicNameFilter(text);
    setPage(1);
  };

  const goToPage = (next: number) => {
    setPage(next);
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const clearAllFilters = () => search("");

  const hasActiveFilters = comicNameFilter;

  const handleSelect = (comic: ComicCardData) => {
    const selectedComic: ImportedComic = {
      description: comic.description || "",
      image: comic.image,
      name: comic.name,
      comicId: comic.id,
    };

    onSelect(selectedComic);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Input
            id="local-comic-search"
            label="Comic name"
            value={comicNameFilter}
            onChange={(e) => search(e.target.value)}
            placeholder="e.g., Watchmen"
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
        {hasActiveFilters && (
          <Button type="button" variant="danger" onClick={clearAllFilters}>
            <X className="h-4 w-4" aria-hidden="true" />
            Clear
          </Button>
        )}
      </div>

      {error && (
        <FormMessage tone="error">
          Couldn&apos;t load comics ({error.message}). Try again.
        </FormMessage>
      )}

      {isLoading ? (
        <div className={pickerGrid}>
          {Array.from({ length: 6 }).map((_, index) => (
            <ComicCardSkeleton key={index} />
          ))}
        </div>
      ) : !results || results.total === 0 ? (
        <p className="border-2 border-dashed border-zinc-700 p-8 text-center text-base text-zinc-400">
          No comics match that name. Try another one.
        </p>
      ) : (
        <>
          <p ref={resultsRef} className="scroll-mt-24 text-base font-medium text-zinc-300">
            <span className="font-bold text-yellow-300">{results.total}</span>{" "}
            {results.total === 1 ? "comic" : "comics"}
            {hasActiveFilters && <span className="text-zinc-400"> (filtered)</span>}. Pick one.
          </p>
          <div
            aria-busy={isPlaceholderData}
            className={cn(pickerGrid, "transition-opacity", isPlaceholderData && "opacity-50")}
          >
            {results.data.map((comic) => (
              <ComicCard comic={comic} key={comic.id} onSelect={handleSelect} />
            ))}
          </div>
          <Pagination
            page={isPlaceholderData ? Math.min(page, results.totalPages) : results.currentPage}
            totalPages={results.totalPages}
            onPageChange={goToPage}
            label="Comic pages"
          />
        </>
      )}
    </div>
  );
};

const pickerGrid = "grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3";

export default LocalComicsList;
