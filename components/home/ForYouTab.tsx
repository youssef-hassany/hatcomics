"use client";

import React from "react";
import { Clock, Coffee, Sparkles, Star, Trophy, Users } from "lucide-react";
import ComicCard from "@/components/comics/ComicCard";
import ComicCardSkeleton from "@/components/comics/ComicCardSekelton";
import ComicReview from "@/components/reviews/ComicReview";
import ComicReviewSkeleton from "@/components/reviews/ComicReviewSkeleton";
import PostCard from "@/components/posts/PostCard";
import PostCardSkeleton from "@/components/posts/PostCardSkeleton";
import ThoughtPreview from "@/components/book-club/ThoughtPreview";
import ThoughtPreviewSkeleton from "@/components/book-club/ThoughtPreviewSkeleton";
import { CaptionBox, ComicButton, HalftoneSection } from "@/components/ui/comic";
import { useGetComicsRecommendations } from "@/hooks/comics/useGetComicsRecommendations";
import { useGetForYouFeed } from "@/hooks/home/useGetForYouFeed";
import { FeedRow, cardRow, comicRow } from "./FeedRow";

// One scrolling row, like the other feeds; reviews are wider than post cards
// Same phone sizing as cardRow: the next review always peeks in at the edge
const reviewRow =
  "flex gap-4 [&>*]:w-[min(20rem,calc(100vw-6rem))] [&>*]:shrink-0 sm:gap-6 sm:[&>*]:w-[28rem]";

/**
 * For you: comics recommended for you, then the latest reviews, book club
 * thoughts and posts from your mutuals (people you follow who follow you back).
 */
export default function ForYouTab() {
  const { data: recommendations, isLoading: recsLoading } = useGetComicsRecommendations();
  const { data: feed, isLoading: feedLoading } = useGetForYouFeed();

  const recommended = recommendations?.recommendations ?? [];
  const noMutuals = !feedLoading && feed?.mutualCount === 0;

  return (
    <>
      {/* Comics: a paper page */}
      <HalftoneSection variant="paper" width="7xl" className="py-14">
        <FeedRow
          icon={<Sparkles />}
          title="Recommended for you"
          href="/comics"
          surface="onPaper"
          isEmpty={!recsLoading && recommended.length === 0}
          emptyText="Review a few comics you liked (3.5 stars or more) and we'll suggest similar ones here."
          rowClassName={comicRow}
        >
          {recsLoading
            ? [...Array(8)].map((_, i) => <ComicCardSkeleton key={i} onLight />)
            : recommended.map((comic) => <ComicCard key={comic.id} comic={comic} onLight />)}
        </FeedRow>
      </HalftoneSection>

      {noMutuals ? (
        <HalftoneSection variant="ink" width="7xl" className="py-14">
          <CaptionBox tone="white" className="max-w-2xl">
            <span className="flex flex-col items-start gap-4">
              <span>
                <Users className="mr-2 inline h-5 w-5 align-[-3px]" aria-hidden="true" />
                When you and another reader follow each other, their reviews, posts and book club
                thoughts show up here.
              </span>
              <ComicButton size="sm" href="/top-users" icon={<Trophy className="h-5 w-5" />}>
                Find readers to follow
              </ComicButton>
            </span>
          </CaptionBox>
        </HalftoneSection>
      ) : (
        <>
          <HalftoneSection variant="ink" width="7xl" className="py-14">
            <FeedRow
              icon={<Star />}
              title="Mutuals' reviews"
              isEmpty={!feedLoading && !feed?.reviews.length}
              emptyText="Your mutuals haven't reviewed anything yet."
              rowClassName={reviewRow}
            >
              {feedLoading
                ? [...Array(3)].map((_, i) => <ComicReviewSkeleton key={i} />)
                : feed?.reviews.map((review) => <ComicReview key={review.id} review={review} />)}
            </FeedRow>
          </HalftoneSection>

          {/* Book club: speech bubbles on orange */}
          <HalftoneSection variant="orange" width="7xl" className="py-14">
            <FeedRow
              icon={<Coffee />}
              title="Mutuals' book club thoughts"
              surface="onOrange"
              isEmpty={!feedLoading && !feed?.thoughts.length}
              emptyText="Your mutuals haven't shared any book club thoughts yet."
              rowClassName={cardRow}
            >
              {feedLoading
                ? [...Array(3)].map((_, i) => <ThoughtPreviewSkeleton key={i} />)
                : feed?.thoughts.map((thought) => (
                    <ThoughtPreview
                      key={thought.id}
                      comic={thought.comic}
                      thoughtContent={thought.content}
                      thoughtId={thought.id}
                      createdAt={thought.createdAt}
                      user={thought.user}
                      hasSpoiler={thought.hasSpoiler}
                      release={thought.release}
                    />
                  ))}
            </FeedRow>
          </HalftoneSection>

          <HalftoneSection variant="ink" width="7xl" className="py-14">
            <FeedRow
              icon={<Clock />}
              title="Mutuals' posts"
              isEmpty={!feedLoading && !feed?.posts.length}
              emptyText="Your mutuals haven't written any posts yet."
              rowClassName={cardRow}
            >
              {feedLoading
                ? [...Array(3)].map((_, i) => <PostCardSkeleton key={i} />)
                : feed?.posts.map((post) => <PostCard key={post.id} post={post} />)}
            </FeedRow>
          </HalftoneSection>
        </>
      )}
    </>
  );
}
