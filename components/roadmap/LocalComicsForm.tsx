"use client";

import { useGetComicsList } from "@/hooks/comics/useGetComicsList";
import React, { useState } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/comic";
import ComicCardSkeleton from "@/components/comics/ComicCardSekelton";
import { ComicPreview } from "@/types/Comic";
import { useDebounce } from "@/hooks/common/useDebounce";
import ComicCard from "@/components/comics/ComicCard";
import { ImportedComic } from "@/types/Roadmap";

interface Props {
  onSelect: (comic: ImportedComic) => void;
}

const LocalComicsList = ({ onSelect }: Props) => {
  const [comicNameFilter, setComicNameFilter] = useState("");

  const debouncedComicName = useDebounce(comicNameFilter, 500);

  const filters = {
    name: debouncedComicName || undefined,
  };

  const { data: comicsList, isLoading, error } = useGetComicsList(filters);

  const clearAllFilters = () => {
    setComicNameFilter("");
  };

  const hasActiveFilters = comicNameFilter;

  const handleSelect = (comic: ComicPreview) => {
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
            onChange={(e) => setComicNameFilter(e.target.value)}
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
      ) : !comicsList || comicsList.length === 0 ? (
        <p className="border-2 border-dashed border-zinc-700 p-8 text-center text-base text-zinc-400">
          No comics match that name. Try another one.
        </p>
      ) : (
        <>
          <p className="text-base font-medium text-zinc-300">
            <span className="font-bold text-yellow-300">{comicsList.length}</span> comics
            {hasActiveFilters && <span className="text-zinc-400"> (filtered)</span>}. Pick one.
          </p>
          <div className={pickerGrid}>
            {comicsList.map((comic: ComicPreview) => (
              <ComicCard comic={comic} key={comic.id} onSelect={handleSelect} />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

const pickerGrid = "grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3";

export default LocalComicsList;
