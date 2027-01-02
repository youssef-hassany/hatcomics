import { useInfiniteQuery } from "@tanstack/react-query";
import type { FollowKind, FollowListUser } from "@/types/User";

type FollowPage = { users: FollowListUser[]; nextCursor: string | null };

const getPage = async (kind: FollowKind, username: string, cursor: string | null): Promise<FollowPage> => {
  const query = cursor ? `?${new URLSearchParams({ cursor })}` : "";
  const response = await fetch(`/api/user/${encodeURIComponent(username)}/${kind}${query}`);
  if (!response.ok) throw new Error(`Couldn't load ${kind}`);
  const { data } = await response.json();
  return { users: data[kind], nextCursor: data.nextCursor };
};

/** Someone's followers, or the people they follow, a page at a time. Loads when `enabled`. */
export const useFollowList = (kind: FollowKind, username: string, enabled: boolean) => {
  const query = useInfiniteQuery({
    queryKey: [kind, username],
    queryFn: ({ pageParam }) => getPage(kind, username, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
    enabled: enabled && !!username,
    refetchOnWindowFocus: false,
  });

  return {
    users: query.data?.pages.flatMap((page) => page.users),
    isLoading: query.isLoading,
    error: query.error,
    more: {
      available: query.hasNextPage,
      isLoading: query.isFetching,
      failed: query.isFetchNextPageError,
      load: query.fetchNextPage,
    },
  };
};
