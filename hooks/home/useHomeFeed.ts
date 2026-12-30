import { useInfiniteQuery } from "@tanstack/react-query";
import type { FeedPage } from "@/types/Feed";
import { HOME_FEED_KEY } from "./homeFeedCache";

export type HomeTab = "for-you" | "following";

const getPage = async (tab: HomeTab, cursor: string | null): Promise<FeedPage> => {
  const params = new URLSearchParams({ tab });
  if (cursor) params.set("cursor", cursor);
  const response = await fetch(`/api/home/feed?${params}`);
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.message ?? "Couldn't load the feed");
  return body.data;
};

export const useHomeFeed = (tab: HomeTab) =>
  useInfiniteQuery({
    queryKey: [...HOME_FEED_KEY, tab],
    queryFn: ({ pageParam }) => getPage(tab, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
    // A refetch loads every page again, so don't do it on each focus or when
    // coming back from an item. Posting something forgets the feed instead.
    staleTime: 5 * 60_000,
    gcTime: 15 * 60_000,
    refetchOnWindowFocus: false,
  });
