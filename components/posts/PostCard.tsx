import React from "react";
import Link from "next/link";
import { ChevronRight, MessageCircle } from "lucide-react";
import Avatar from "../ui/avatar";
import PostLikeHandler from "./PostLikeHandler";
import BookmarkHandler from "./BookmarkHandler";
import { PostPreview } from "@/types/Post";
import ComponentProtector from "../common/ComponentProtector";
import UserInfo from "../ui/user-info";
import { resolveActiveBadge } from "@/lib/active-badge-resolver";
import { ComicPanel, display } from "@/components/ui/comic";

const PostCard: React.FC<{ post: PostPreview }> = ({ post }) => {
  return (
    <ComicPanel
      as="article"
      fill="ink"
      shadow="orange"
      padding="sm"
      className="group relative flex h-full flex-col transition-transform focus-within:outline focus-within:outline-4 focus-within:outline-offset-2 focus-within:outline-yellow-300 hover:-translate-y-0.5 motion-reduce:transition-none"
    >
      {/* Author */}
      <div className="relative z-10 mb-3 flex min-w-0 items-center gap-3">
        <Avatar
          url={post.user.photo || "/placeholder-avatar.png"}
          username={post.user.username}
          badges={post.user.badges}
          className="h-9 w-9"
        />
        <UserInfo
          fullname={post.user.fullname}
          points={post.user.points}
          username={post.user.username}
          activeBadge={resolveActiveBadge(post.user.points, post.user.badges)}
        />
      </div>

      {/* Title: its link covers the whole card, so a tap anywhere opens the post */}
      <Link
        href={`/posts/${post.id}`}
        className="mb-auto block focus-visible:outline-none after:absolute after:inset-0"
      >
        <h2
          dir="auto"
          className={`${display.className} line-clamp-3 text-2xl leading-tight tracking-wide text-zinc-100 transition-colors group-hover:text-yellow-300 motion-reduce:transition-none`}
        >
          {post.title}
        </h2>
      </Link>

      {/* Engagement */}
      <div className="mt-4 flex items-center justify-between gap-3 border-t-2 border-zinc-700 pt-3">
        <div className="relative z-10 flex min-w-0 items-center gap-1">
          <ComponentProtector>
            <PostLikeHandler post={post} />
          </ComponentProtector>

          <span
            className="inline-flex items-center gap-1.5 px-2 py-0.5 text-sm font-bold opacity-70"
            aria-label={`${post._count.comments} comments`}
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            {post._count.comments}
          </span>

          <BookmarkHandler post={post} />
        </div>

        <ChevronRight
          className="h-6 w-6 shrink-0 text-orange-500 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
          aria-hidden="true"
        />
      </div>
    </ComicPanel>
  );
};

export default PostCard;
