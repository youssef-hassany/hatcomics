import { useEffect } from "react";
import { ComicCardData } from "@/types/Comic";
import { keepPreviousData, queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";

interface ComicsFilters {
  name?: string;
  character?: string;
  publisher?: string;
  author?: string;
  isBeginnerFriendly?: boolean;
  isIndie?: boolean;
  longevity?: "short" | "medium" | "long";
  sortBy?: "A-Z" | "Z-A" | "rating";
  language?: "ar";
}

interface ComicsPage {
  data: ComicCardData[];
  /** Comics on all pages together. */
  total: number;
  currentPage: number;
  totalPages: number;
  pageSize: number;
  hasNextPage: boolean;
}

const fetchComicsPage = async (filters: ComicsFilters, page: number) => {
  const params = new URLSearchParams({ page: String(page) });
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined) params.set(key, String(value));
  }
  const response = await fetch(`/api/comics?${params}`);
  if (!response.ok) throw new Error("the server didn't answer");
  return (await response.json()) as ComicsPage;
};

const comicsPage = (filters: ComicsFilters, page: number) =>
  queryOptions({
    queryKey: ["comics", "list", filters, page],
    queryFn: () => fetchComicsPage(filters, page),
    staleTime: 60_000,
  });

/** One page of comics. The page before stays up while the next one loads. */
export const useGetComicsList = (filters: ComicsFilters, page: number) => {
  const queryClient = useQueryClient();
  const query = useQuery({ ...comicsPage(filters, page), placeholderData: keepPreviousData });

  // Load the next page early, so "next" opens right away
  const next = query.data?.hasNextPage && !query.isPlaceholderData ? query.data.currentPage + 1 : null;
  const key = JSON.stringify(filters);
  useEffect(() => {
    if (next) queryClient.prefetchQuery(comicsPage(JSON.parse(key), next));
  }, [queryClient, key, next]);

  return query;
};
