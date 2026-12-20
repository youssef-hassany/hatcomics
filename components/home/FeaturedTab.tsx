"use client";

import React from "react";
import { BookOpen, Map, TrendingUp, Trophy } from "lucide-react";
import ComicCard from "@/components/comics/ComicCard";
import ComicCardSkeleton from "@/components/comics/ComicCardSekelton";
import PostCard from "@/components/posts/PostCard";
import PostCardSkeleton from "@/components/posts/PostCardSkeleton";
import Avatar from "@/components/ui/avatar";
import { RoadmapPreviewCard } from "@/components/roadmap/RoadmapPreview";
import { RoadmapPreviewSkeleton, roadmapGrid } from "@/components/roadmap/RoadmapPreviewSkeleton";
import { ComicPanel, HalftoneSection, Skeleton, cn, display } from "@/components/ui/comic";
import { useGetTopComics } from "@/hooks/comics/useGetTopComics";
import { useGetTopPosts } from "@/hooks/posts/useGetTopPosts";
import { useGetTopUsers } from "@/hooks/user/useGetTopUsers";
import { useGetRoadmapsList } from "@/hooks/roadmaps/useGetRoadmapsList";
import { FeedRow, cardRow, comicRow } from "./FeedRow";

const leaderFills = ["yellow", "white", "sky"] as const;

/** Featured: the top 3 readers, top rated comics, most liked posts and the newest roadmaps. */
export default function FeaturedTab() {
  const { data: topUsers, isLoading: usersLoading } = useGetTopUsers();
  const { data: topComics, isLoading: comicsLoading } = useGetTopComics();
  const { data: topPosts, isLoading: postsLoading } = useGetTopPosts();
  const { data: roadmapPages, isLoading: roadmapsLoading } = useGetRoadmapsList();

  const top3Users = topUsers?.slice(0, 3) || [];
  const latestRoadmaps = roadmapPages?.pages[0]?.data.slice(0, 4) ?? [];

  return (
    <>
      <HalftoneSection variant="ink" width="7xl" className="py-14">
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
                    badges={user.badges}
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
            : topComics?.map((comic) => <ComicCard key={comic.id} comic={comic} onLight />)}
        </FeedRow>
      </HalftoneSection>

      <HalftoneSection variant="ink" width="7xl" className="py-14">
        <FeedRow
          icon={<TrendingUp />}
          title="Most liked posts"
          href="/posts"
          isEmpty={!postsLoading && !topPosts?.length}
          emptyText="No liked posts yet. Like the posts you enjoy to push them up here."
          rowClassName={cardRow}
        >
          {postsLoading
            ? [...Array(3)].map((_, i) => <PostCardSkeleton key={i} />)
            : topPosts?.slice(0, 5).map((post) => <PostCard key={post.id} post={post} />)}
        </FeedRow>

        <FeedRow
          icon={<Map />}
          title="Latest roadmaps"
          href="/lists?tab=roadmaps"
          isEmpty={!roadmapsLoading && latestRoadmaps.length === 0}
          emptyText="No roadmaps yet. Make one to guide new readers through a series."
          rowClassName={roadmapGrid}
        >
          {roadmapsLoading
            ? [...Array(2)].map((_, i) => <RoadmapPreviewSkeleton key={i} />)
            : latestRoadmaps.map((roadmap) => (
                <RoadmapPreviewCard key={roadmap.id} roadmap={roadmap} />
              ))}
        </FeedRow>
      </HalftoneSection>
    </>
  );
}
