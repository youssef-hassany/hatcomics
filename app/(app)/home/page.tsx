"use client";

import React from "react";
import {
  BookOpen,
  TrendingUp,
  Trophy,
  Coffee,
  Sparkles,
  Clock,
  ArrowRight,
  PenLine,
} from "lucide-react";
import Link from "next/link";
import ComicCard from "@/components/comics/ComicCard";
import ComicCardSkeleton from "@/components/comics/ComicCardSekelton";
import PostCard from "@/components/posts/PostCard";
import PostCardSkeleton from "@/components/posts/PostCardSkeleton";
import ThoughtPreview from "@/components/book-club/ThoughtPreview";
import ThoughtPreviewSkeleton from "@/components/book-club/ThoughtPreviewSkeleton";
import Avatar from "@/components/ui/avatar";
import {
  CaptionBox,
  ComicButton,
  ComicPanel,
  HalftoneSection,
  SectionHeading,
  Skeleton,
  cn,
  display,
  textShadows,
} from "@/components/ui/comic";
import { useGetTopComics } from "@/hooks/comics/useGetTopComics";
import { useGetTopPosts } from "@/hooks/posts/useGetTopPosts";
import { useGetTopUsers } from "@/hooks/user/useGetTopUsers";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import { useGetRecentBookClubPosts } from "@/hooks/book-club/useGetRecentBookClubPosts";
import { useGetComicsRecommendations } from "@/hooks/comics/useGetComicsRecommendations";
import { useGetRecentPosts } from "@/hooks/posts/useGetRecentPosts";

type Surface = "onDark" | "onPaper" | "onOrange";

/** Horizontally scrolling feed row with a lettered heading and a "See all" link. */
const FeedRow = ({
  icon,
  title,
  href,
  surface = "onDark",
  isEmpty = false,
  emptyText,
  children,
  rowClassName,
}: {
  icon: React.ReactNode;
  title: string;
  href?: string;
  surface?: Surface;
  isEmpty?: boolean;
  emptyText?: React.ReactNode;
  children: React.ReactNode;
  rowClassName: string;
}) => (
  <section className="[&+&]:mt-12">
    <div className="mb-5 flex items-end justify-between gap-4">
      <h2
        className={cn(
          display.className,
          "flex items-center gap-3 text-3xl leading-none tracking-wide md:text-4xl",
          surface === "onPaper" ? "text-black" : surface === "onOrange" ? "text-white" : "text-zinc-100"
        )}
        style={{ textShadow: surface === "onOrange" ? textShadows.ink : undefined }}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-black bg-black text-yellow-300 [&>svg]:h-5 [&>svg]:w-5">
          {icon}
        </span>
        {title}
      </h2>
      {href && (
        <Link
          href={href}
          className={cn(
            display.className,
            "group flex shrink-0 items-center gap-1 text-xl tracking-wide transition-colors motion-reduce:transition-none",
            "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300",
            surface === "onPaper"
              ? "text-orange-700 hover:text-black"
              : surface === "onOrange"
                ? "text-black hover:text-white"
                : "text-orange-500 hover:text-yellow-300"
          )}
        >
          See all
          <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
        </Link>
      )}
    </div>

    {isEmpty ? (
      <CaptionBox tone={surface === "onPaper" ? "yellow" : "white"} className="w-fit max-w-xl">
        {emptyText}
      </CaptionBox>
    ) : (
      // Negative margin + padding lets cards scroll edge to edge without clipping their hard shadows
      <div className={cn("-mx-6 overflow-x-auto px-6 pb-5 pt-1 scrollbar-orange", rowClassName)}>
        {children}
      </div>
    )}
  </section>
);

const comicRow =
  "grid grid-flow-col auto-cols-[8.5rem] gap-5 sm:auto-cols-[9.5rem] md:auto-cols-[10.5rem]";
const cardRow = "flex gap-6 [&>*]:w-80 [&>*]:shrink-0 sm:[&>*]:w-96";

const leaderFills = ["yellow", "white", "sky"] as const;

const HomePage = () => {
  const { data: topComics, isLoading: comicsLoading } = useGetTopComics();
  const { data: topPosts, isLoading: postsLoading } = useGetTopPosts();
  const { data: recentPosts, isLoading: recentPostsLoading } =
    useGetRecentPosts();
  const { data: topUsers, isLoading: usersLoading } = useGetTopUsers();
  const { data: currentUser } = useGetLoggedInUser();
  const { data: recentBookClubPosts, isLoading: bookClubLoading } =
    useGetRecentBookClubPosts();
  const { data: recommendations } = useGetComicsRecommendations();

  const top3Users = topUsers?.slice(0, 3) || [];

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#101014]">
      {/* Welcome + community leaders */}
      <HalftoneSection variant="ink" width="7xl" className="pb-14 pt-16 md:pt-12">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            as="h1"
            size="md"
            tilt
            subtitle="New reviews, fresh posts and what the book clubs are talking about."
          >
            Welcome back, {currentUser?.fullname || "comic fan"}!
          </SectionHeading>

          {currentUser?.rank && currentUser.rank > 3 && (
            <ComicPanel
              fill="ink"
              shadow="orange"
              shadowSize="sm"
              padding="none"
              className="flex shrink-0 items-center gap-3 px-4 py-3"
            >
              <Avatar
                url={currentUser.photo || "/placeholder-avatar.png"}
                username={currentUser.username}
                className="h-10 w-10"
              />
              <div>
                <p className="text-sm font-semibold text-zinc-400">Your rank</p>
                <p className={`${display.className} text-3xl leading-none tracking-wide text-yellow-300`}>
                  #{currentUser.rank}
                </p>
              </div>
            </ComicPanel>
          )}
        </div>

        <div className="mt-12">
          <FeedRow
            icon={<Trophy />}
            title="Community leaders"
            href="/top-users"
            rowClassName="flex gap-6 [&>*]:w-64 [&>*]:shrink-0 sm:[&>*]:w-72"
          >
            {usersLoading
              ? [...Array(3)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3 border-4 border-zinc-700 p-4">
                    <Skeleton className="h-12 w-12 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                ))
              : top3Users.map((user, index) => (
                  <ComicPanel
                    key={user.id}
                    fill={leaderFills[index]}
                    shadow="orange"
                    padding="none"
                    className={cn(
                      "relative flex items-center gap-3 p-4",
                      index === 0 ? "-rotate-1" : index === 2 ? "rotate-1" : ""
                    )}
                  >
                    <Avatar
                      url={user.photo || "/placeholder-avatar.png"}
                      username={user.username}
                      className="h-12 w-12"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-lg font-bold leading-tight">{user.fullname}</p>
                      <p className="truncate text-sm font-semibold opacity-70">@{user.username}</p>
                    </div>
                    <span
                      className={`${display.className} flex h-11 w-11 shrink-0 items-center justify-center border-[3px] border-black bg-black text-2xl text-yellow-300`}
                      aria-label={`Rank ${index + 1}`}
                    >
                      #{index + 1}
                    </span>
                  </ComicPanel>
                ))}
          </FeedRow>
        </div>
      </HalftoneSection>

      {/* Comics: a paper page */}
      <HalftoneSection variant="paper" width="7xl" className="py-14">
        <FeedRow
          icon={<BookOpen />}
          title="Top rated comics"
          href="/comics"
          surface="onPaper"
          isEmpty={!comicsLoading && !topComics?.length}
          emptyText="No rated comics yet. Rate one you've read to get the chart started."
          rowClassName={comicRow}
        >
          {comicsLoading
            ? [...Array(8)].map((_, i) => <ComicCardSkeleton key={i} onLight />)
            : topComics?.map((comic) => (
                <ComicCard key={comic.id} comic={comic} onLight />
              ))}
        </FeedRow>

        {recommendations?.recommendations &&
          recommendations.recommendations.length > 0 && (
            <FeedRow
              icon={<Sparkles />}
              title="Recommended for you"
              href="/comics"
              surface="onPaper"
              rowClassName={comicRow}
            >
              {recommendations.recommendations.map((comic) => (
                <ComicCard key={comic.id} comic={comic} onLight />
              ))}
            </FeedRow>
          )}
      </HalftoneSection>

      {/* Book club: speech bubbles on orange */}
      <HalftoneSection variant="orange" width="7xl" className="py-14">
        <FeedRow
          icon={<Coffee />}
          title="Book club activity"
          href="/book-club"
          surface="onOrange"
          isEmpty={!bookClubLoading && !recentBookClubPosts?.length}
          emptyText="The book clubs are quiet. Open a comic and share what you thought of it."
          rowClassName={cardRow}
        >
          {bookClubLoading
            ? [...Array(3)].map((_, i) => <ThoughtPreviewSkeleton key={i} />)
            : recentBookClubPosts?.map((thought) => (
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

      {/* Posts */}
      <HalftoneSection variant="ink" width="7xl" className="py-14">
        <FeedRow
          icon={<Clock />}
          title="Latest posts"
          href="/posts"
          isEmpty={!recentPostsLoading && !recentPosts?.length}
          emptyText={
            <span className="flex flex-wrap items-center gap-4">
              Nobody has posted yet. Write the first one.
              <ComicButton size="sm" href="/posts/create" icon={<PenLine className="h-5 w-5" />}>
                Write a post
              </ComicButton>
            </span>
          }
          rowClassName={cardRow}
        >
          {recentPostsLoading
            ? [...Array(3)].map((_, i) => <PostCardSkeleton key={i} />)
            : recentPosts?.map((post) => <PostCard key={post.id} post={post} />)}
        </FeedRow>

        <FeedRow
          icon={<TrendingUp />}
          title="Trending posts"
          href="/posts"
          isEmpty={!postsLoading && !topPosts?.length}
          emptyText="Nothing is trending yet. Like the posts you enjoy to push them up here."
          rowClassName={cardRow}
        >
          {postsLoading
            ? [...Array(3)].map((_, i) => <PostCardSkeleton key={i} />)
            : topPosts?.slice(0, 5).map((post) => <PostCard key={post.id} post={post} />)}
        </FeedRow>
      </HalftoneSection>
    </div>
  );
};

export default HomePage;
