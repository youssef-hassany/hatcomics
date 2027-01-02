import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import type { RankedUser } from "@/types/User";

type TopUsersPage = { data: RankedUser[]; total: number; nextCursor: string | null };

const getPage = async (search: string, cursor: string | null) => {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (cursor) params.set("cursor", cursor);
  const response = await fetch(`/api/top-users?${params}`);
  if (!response.ok) throw new Error("Couldn't load the leaderboard");
  return (await response.json()) as TopUsersPage;
};

/** The leaderboard a page at a time, or the people on it whose name contains `search`. */
export const useGetTopUsers = (search = "", enabled = true) =>
  useInfiniteQuery({
    queryKey: ["top-users", search],
    queryFn: ({ pageParam }) => getPage(search, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
    enabled,
    // While typing, the last results stay until the new ones arrive
    placeholderData: keepPreviousData,
    // A refetch loads every page again, so don't do it on each focus or return
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
