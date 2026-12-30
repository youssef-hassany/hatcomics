import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type { FeedItem, FeedPage } from "@/types/Feed";

export const HOME_FEED_KEY = ["home", "feed"];

/**
 * Forgets the feed so the next visit home starts fresh, with what was just
 * posted on top. A feed that is on screen is left alone.
 */
export const forgetHomeFeed = (queryClient: QueryClient) =>
  queryClient.removeQueries({ queryKey: HOME_FEED_KEY, type: "inactive" });

/** Changes one card in the loaded feeds; return null to take it out. */
export const patchHomeFeed = (
  queryClient: QueryClient,
  id: string,
  change: (item: FeedItem) => FeedItem | null,
) =>
  queryClient.setQueriesData<InfiniteData<FeedPage>>({ queryKey: HOME_FEED_KEY }, (feed) =>
    feed && {
      ...feed,
      pages: feed.pages.map((page) => ({
        ...page,
        items: page.items.flatMap((item) => (item.id === id ? (change(item) ?? []) : [item])),
      })),
    },
  );

type Reaction = { on: boolean; type: "like" | "bookmark" };

/** Keeps a card's like or bookmark right for when the reader comes back to it. */
export const patchHomeReaction = (queryClient: QueryClient, id: string, { on, type }: Reaction) =>
  patchHomeFeed(queryClient, id, (item) => {
    const step = on ? 1 : -1;
    if (item.type === "review" && type === "like") {
      const counts = item.data._count ?? { likes: 0, comments: 0 };
      return {
        ...item,
        data: { ...item.data, isLikedByCurrentUser: on, _count: { ...counts, likes: counts.likes + step } },
      };
    }
    if (item.type === "post") {
      const { _count } = item.data;
      return {
        ...item,
        data:
          type === "like"
            ? { ...item.data, isLikedByCurrentUser: on, _count: { ..._count, likes: _count.likes + step } }
            : { ...item.data, isBookmarked: on, _count: { ..._count, bookmarks: _count.bookmarks + step } },
      };
    }
    return item;
  });
