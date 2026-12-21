"use client";

import { useGetPostsByUsername } from "@/hooks/posts/useGetPostsByUsername";
import { useGetReviewsByUsername } from "@/hooks/reviews/useGetReviewsByUsername";
import React, { useState } from "react";
import PostCard from "../posts/PostCard";
import ComicReview from "../reviews/ComicReview";
import { Award, Bookmark, Library, Newspaper, Star } from "lucide-react";
import ComicReviewSkeleton from "../reviews/ComicReviewSkeleton";
import PostCardSkeleton from "../posts/PostCardSkeleton";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import BookmarksList from "./BookmarksList";
import UserReadList from "./UserReadList";
import BadgeInventory from "./BadgeInventory";
import { UserProfile } from "@/types/User";
import { useGetUserByUsername } from "@/hooks/user/useGetUserByUsername";
import { useScrollEdges } from "@/hooks/common/useScrollEdges";
import { postsGrid } from "../posts/PostsHeader";
import {
  ComicButton,
  ComicChip,
  EmptyState,
  HalftoneSection,
} from "@/components/ui/comic";

interface Props {
  username: string;
  userProfileData: UserProfile;
}

type Tab = "reviews" | "posts" | "bookmarks" | "readlist" | "badges";

const tabs: { id: Tab; icon: React.ReactNode; label: string }[] = [
  { id: "reviews", icon: <Star className="h-4 w-4" aria-hidden="true" />, label: "Reviews" },
  { id: "posts", icon: <Newspaper className="h-4 w-4" aria-hidden="true" />, label: "Posts" },
  {
    id: "bookmarks",
    icon: <Bookmark className="h-4 w-4" aria-hidden="true" />,
    label: "Bookmarks",
  },
  { id: "readlist", icon: <Library className="h-4 w-4" aria-hidden="true" />, label: "Readlist" },
  { id: "badges", icon: <Award className="h-4 w-4" aria-hidden="true" />, label: "Badges" },
];

const ProfileContent = ({ username, userProfileData }: Props) => {
  const { data: user } = useGetLoggedInUser();
  const { data: userInProfile } = useGetUserByUsername(username);

  const { data: posts, isPending: isPostsLoading } =
    useGetPostsByUsername(username);
  const { data: reviews, isPending: isReviewsLoading } =
    useGetReviewsByUsername(username);

  const [content, setContent] = useState<Tab>("reviews");
  const { ref: tabsRef, fadeStyle: tabsFade } = useScrollEdges<HTMLDivElement>();
  const isOwnProfile = user?.username === username;

  const visibleTabs = tabs.filter((tab) => {
    if (tab.id === "bookmarks" || tab.id === "badges") return isOwnProfile;
    if (tab.id === "readlist") return !!userProfileData;
    return true;
  });

  const emptyMessage = (type: "reviews" | "posts") => (
    <EmptyState
      icon={type === "reviews" ? <Star /> : <Newspaper />}
      title={`No ${type} yet`}
      description={
        isOwnProfile
          ? type === "reviews"
            ? "Rate a comic you've read and your reviews will show up here."
            : "Write your first post and it will show up here."
          : `When @${username} writes ${type}, they'll show up here.`
      }
      action={
        isOwnProfile ? (
          <ComicButton size="sm" href={type === "reviews" ? "/comics" : "/posts/create"}>
            {type === "reviews" ? "Browse comics" : "Write a post"}
          </ComicButton>
        ) : undefined
      }
    />
  );

  return (
    <HalftoneSection variant="ink" width="5xl" rule className="pb-16 pt-10">
      {/* Tabs: one swipeable row on phones */}
      <div
        className="no-scrollbar -mx-6 mb-8 flex gap-2 overflow-x-auto px-6 pb-2 sm:mx-0 sm:mb-10 sm:flex-wrap sm:gap-3 sm:overflow-visible sm:px-0 sm:pb-0"
        role="group"
        aria-label="Profile sections"
        ref={tabsRef}
        style={tabsFade}
      >
        {visibleTabs.map((tab) => (
          <ComicChip
            key={tab.id}
            active={content === tab.id}
            onClick={(e) => {
              setContent(tab.id);
              // Bring a half-hidden tab fully into view
              e.currentTarget.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
            }}
            className="shrink-0 scroll-mx-6"
          >
            {tab.icon}
            {tab.label}
          </ComicChip>
        ))}
      </div>

      {content === "posts" &&
        (isPostsLoading ? (
          <div className={postsGrid}>
            {[1, 2].map((el) => (
              <PostCardSkeleton key={el} />
            ))}
          </div>
        ) : !posts?.length ? (
          emptyMessage("posts")
        ) : (
          <div className={postsGrid}>
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        ))}

      {content === "reviews" &&
        (isReviewsLoading ? (
          <div className="space-y-8">
            {[1, 2].map((el) => (
              <ComicReviewSkeleton key={el} />
            ))}
          </div>
        ) : !reviews?.length ? (
          emptyMessage("reviews")
        ) : (
          <div className="space-y-8">
            {reviews.map((review) => (
              <ComicReview key={review.id} review={review} />
            ))}
          </div>
        ))}

      {content === "bookmarks" && isOwnProfile && <BookmarksList />}

      {content === "badges" && isOwnProfile && <BadgeInventory user={user} />}

      {content === "readlist" && userInProfile && (
        <UserReadList userId={userInProfile.id} />
      )}
    </HalftoneSection>
  );
};

export default ProfileContent;
