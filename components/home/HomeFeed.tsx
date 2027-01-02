"use client";

import React, { useCallback, useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Coffee, List, Map, Newspaper, RefreshCw, Star, type LucideIcon } from "lucide-react";
import ComicReview from "@/components/reviews/ComicReview";
import ComicReviewSkeleton from "@/components/reviews/ComicReviewSkeleton";
import PostCard from "@/components/posts/PostCard";
import ThoughtPreview from "@/components/book-club/ThoughtPreview";
import ThoughtPreviewSkeleton from "@/components/book-club/ThoughtPreviewSkeleton";
import { RoadmapPreviewCard } from "@/components/roadmap/RoadmapPreview";
import { CaptionBox, ComicButton, display } from "@/components/ui/comic";
import { useGetComicsRecommendations } from "@/hooks/comics/useGetComicsRecommendations";
import { useGetTopComics } from "@/hooks/comics/useGetTopComics";
import { HOME_FEED_KEY, patchHomeFeed } from "@/hooks/home/homeFeedCache";
import { useHomeFeed, type HomeTab } from "@/hooks/home/useHomeFeed";
import { useReadersToFollow } from "@/hooks/home/useReadersToFollow";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import { getTimeAgo } from "@/lib/date";
import type { FeedItem } from "@/types/Feed";
import { ComicsCard, ListCard } from "./FeedCards";
import RatingsCard from "./RatingsCard";
import ReadersToFollow from "./ReadersToFollow";
import ThoughtsCard from "./ThoughtsCard";

/** Feed cards between two "discover" cards. */
const DISCOVER_EVERY = 9;

const captions: Partial<Record<FeedItem["type"], { label: string; Icon: LucideIcon }>> = {
  review: { label: "Review", Icon: Star },
  thought: { label: "Comic thought", Icon: Coffee },
  thoughts: { label: "Comic thoughts", Icon: Coffee },
  post: { label: "Post", Icon: Newspaper },
  roadmap: { label: "Roadmap", Icon: Map },
  list: { label: "List", Icon: List },
};

const FeedCard = ({ item }: { item: FeedItem }) => {
  const queryClient = useQueryClient();
  const { data: user } = useGetLoggedInUser();

  switch (item.type) {
    case "review":
      return (
        <ComicReview
          review={item.data}
          isOwner={item.data.user.id === user?.id}
          onDeleteSuccess={() => patchHomeFeed(queryClient, item.id, () => null)}
        />
      );
    case "thought":
      return (
        <ThoughtPreview
          thoughtId={item.data.id}
          thoughtContent={item.data.content}
          comic={item.data.comic}
          createdAt={item.data.createdAt}
          user={item.data.user}
          hasSpoiler={item.data.hasSpoiler}
          release={item.data.release}
          attachments={item.data.attachments}
        />
      );
    case "thoughts":
      return <ThoughtsCard thoughts={item.data} count={item.count} />;
    case "post":
      return <PostCard post={item.data} />;
    case "roadmap":
      return <RoadmapPreviewCard roadmap={item.data} />;
    case "list":
      return <ListCard list={item.data} />;
    case "ratings":
      return <RatingsCard reviews={item.data} count={item.count} at={item.at} />;
    case "comics":
      return (
        <ComicsCard
          title={item.count === 1 ? "New on HatComics" : `${item.count} new comics`}
          comics={item.data}
          action={item.count > 3 ? { label: "See all", href: "/comics" } : undefined}
        />
      );
  }
};

/** These cards show their own date. */
const DATED: FeedItem["type"][] = ["review", "roadmap", "thought", "thoughts"];

/** What kind of thing the card below is, and when it was shared. */
const Caption = ({ item }: { item: FeedItem }) => {
  const caption = captions[item.type];
  if (!caption) return null; // the other cards say it themselves
  const { label, Icon } = caption;
  return (
    <p className="mb-2.5 flex items-center gap-2 text-zinc-400">
      <Icon className="h-4 w-4 text-orange-500" aria-hidden="true" />
      <span className={`${display.className} text-lg leading-none tracking-wide`}>{label}</span>
      {!DATED.includes(item.type) && (
        <time dateTime={item.at} className="ml-auto text-sm font-medium">
          {getTimeAgo(item.at)}
        </time>
      )}
    </p>
  );
};

/** Cards slipped into "for you", in turn, until there is nothing left to suggest. */
function useDiscoverCards(enabled: boolean): React.ReactNode[] {
  const { data: recommendations } = useGetComicsRecommendations(enabled);
  const { data: topComics } = useGetTopComics(enabled);
  const { data: readers } = useReadersToFollow(enabled);
  if (!enabled) return [];

  const recommended = recommendations?.recommendations ?? [];
  const top = topComics ?? [];
  const suggest = (from: number) =>
    recommended.length > from && (
      <ComicsCard title="You might like" comics={recommended.slice(from, from + 3)} />
    );
  const best = (from: number) =>
    top.length > from && <ComicsCard title="Top rated" comics={top.slice(from, from + 3)} />;

  return [
    suggest(0),
    !!readers?.length && <ReadersToFollow readers={readers.slice(0, 3)} />,
    best(0),
    suggest(3),
    best(3),
    suggest(6),
    best(6),
  ].filter(Boolean);
}

const FeedSkeleton = () => (
  <div className="space-y-10" aria-hidden="true">
    <ComicReviewSkeleton />
    <ThoughtPreviewSkeleton />
    <ComicReviewSkeleton />
  </div>
);

/** "Following" for someone who follows nobody yet. */
const FollowSomeone = () => {
  const queryClient = useQueryClient();
  const { data: readers } = useReadersToFollow();
  return (
    <div className="space-y-8">
      <CaptionBox tone="white">
        You don&apos;t follow anyone yet. Follow a few readers and what they share shows up here.
      </CaptionBox>
      {!!readers?.length && <ReadersToFollow readers={readers} />}
      <ComicButton
        size="sm"
        icon={<RefreshCw className="h-5 w-5" />}
        onClick={() => queryClient.resetQueries({ queryKey: [...HOME_FEED_KEY, "following"] })}
      >
        Show my feed
      </ComicButton>
    </div>
  );
};

/** Everything readers share, one card after another, loading more on scroll. */
export default function HomeFeed({ tab }: { tab: HomeTab }) {
  const { data, isPending, isError, isFetching, isFetchingNextPage, hasNextPage, fetchNextPage, refetch } =
    useHomeFeed(tab);
  const discover = useDiscoverCards(tab === "for-you");

  // Loads the next page before the reader reaches the end. Watching again after
  // each page loads the one after it too, if the end is still in sight.
  const endRef = useRef<HTMLDivElement>(null);
  const canLoad = hasNextPage && !isFetching && !isError;
  const loadMore = useCallback(() => void fetchNextPage(), [fetchNextPage]);
  useEffect(() => {
    const end = endRef.current;
    if (!end || !canLoad) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && loadMore(), {
      rootMargin: "1500px",
    });
    observer.observe(end);
    return () => observer.disconnect();
  }, [canLoad, loadMore]);

  const items = data?.pages.flatMap((page) => page.items) ?? [];

  if (isPending) return <FeedSkeleton />;
  if (data?.pages[0]?.followsNobody) return <FollowSomeone />;

  return (
    <div>
      <div className="space-y-10">
        {items.map((item, index) => {
          const slot = (index + 1) % DISCOVER_EVERY === 0 ? (index + 1) / DISCOVER_EVERY - 1 : -1;
          return (
            <React.Fragment key={`${item.type}-${item.id}`}>
              <div>
                <Caption item={item} />
                <FeedCard item={item} />
              </div>
              {discover[slot]}
            </React.Fragment>
          );
        })}
      </div>

      <div ref={endRef} className="pt-10" aria-live="polite">
        {isFetchingNextPage ? (
          <FeedSkeleton />
        ) : isError ? (
          <CaptionBox tone="white" className="flex flex-wrap items-center justify-between gap-4">
            Couldn&apos;t load {items.length ? "more" : "the feed"}.
            <ComicButton size="sm" variant="ink" onClick={() => (items.length ? fetchNextPage() : refetch())}>
              Try again
            </ComicButton>
          </CaptionBox>
        ) : (
          !hasNextPage && (
            <p className="text-center text-base font-semibold text-zinc-400">
              {items.length
                ? "You've reached the end."
                : tab === "following"
                  ? "The readers you follow haven't shared anything yet."
                  : "Nothing here yet. Review a comic to get it started."}
            </p>
          )
        )}
      </div>
    </div>
  );
}
