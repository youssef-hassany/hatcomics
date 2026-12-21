"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { PostPreview, PostWithUser } from "@/types/Post";
import { useGetPostById } from "@/hooks/posts/useGetPostById";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import PostContentSkeleton from "./PostContentSkeleton";
import PostActions from "./PostActions";
import EditPostForm from "./EditPostForm";
import CommentsSection from "../comments/CommentsSection";
import { useState } from "react";
import Avatar from "../ui/avatar";
import UserInfo from "../ui/user-info";
import PostLikeHandler from "./PostLikeHandler";
import BookmarkHandler from "./BookmarkHandler";
import ComponentProtector from "../common/ComponentProtector";
import { BanUserModal } from "../user/BanUserModal";
import { CreateReportModal } from "../reports/CreateReportModal";
import ShareButton from "../common/ShareButton";
import { HalftoneSection, SectionHeading } from "@/components/ui/comic";
import { resolveActiveBadge } from "@/lib/active-badge-resolver";

interface PostContentProps {
  initialPost: PostWithUser;
}

export const BackToPosts = () => (
  <Link
    href="/posts"
    className="mb-8 hidden items-center gap-1 text-base font-bold text-orange-500 md:inline-flex transition-colors hover:text-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300 motion-reduce:transition-none"
  >
    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
    All posts
  </Link>
);

const PostContent = ({ initialPost }: PostContentProps) => {
  const [isEditing, setIsEditing] = useState(false);

  // initialPost is the full post rendered on the server, so readers and
  // crawlers get the text without waiting for the API.
  const { data: post, isPending } = useGetPostById(initialPost.id, initialPost);
  const { data: loggedInUser } = useGetLoggedInUser();

  const isOwner = loggedInUser?.id === post?.userId;

  if (isPending) {
    return <PostContentSkeleton />;
  }

  if (isEditing && post) {
    return <EditPostForm post={post} onCancel={() => setIsEditing(false)} />;
  }

  // The post endpoint returns the counts/flags the reaction handlers need,
  // but `Post` doesn't declare them.
  const reactionPost = post as unknown as PostPreview;

  return (
    <div className="min-h-screen bg-[#101014]">
      {/* Header */}
      <HalftoneSection
        variant="ink"
        width="4xl"
        className="pb-12 pt-16 md:pt-10"
      >
        <BackToPosts />

        <SectionHeading as="h1" size="md" tilt className="mb-8">
          <span dir="auto">{post?.title}</span>
        </SectionHeading>

        <div className="flex flex-wrap items-center justify-between gap-4">
          {post && (
            <div className="flex min-w-0 items-center gap-3">
              <Avatar
                url={post.user?.photo || "/placeholder-avatar.png"}
                className="h-12 w-12"
                username={post.user?.username || "username"}
                badges={post.user?.badges}
                height={48}
                width={48}
              />
              <div className="min-w-0">
                <UserInfo
                  fullname={post.user.fullname}
                  username={post.user.username}
                  points={post.user.points}
                  activeBadge={resolveActiveBadge(
                    post.user.points,
                    post.user.badges,
                  )}
                />
                <time
                  dateTime={new Date(post.createdAt).toISOString()}
                  className="text-sm font-medium text-zinc-400"
                >
                  {new Date(post.createdAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </time>
              </div>
            </div>
          )}

          <div className="flex items-center gap-1 text-zinc-200">
            {post && (
              <ShareButton
                contentPublisher={post.user.fullname}
                contentTitle={post.title}
                contentType="post"
                showText={false}
              />
            )}
            {post && (
              <ComponentProtector>
                <PostActions
                  postId={post.id}
                  onEdit={() => setIsEditing(true)}
                  isOwner={isOwner}
                  postOwnerId={post.userId}
                  showEdit={loggedInUser?.id === post.userId}
                />
              </ComponentProtector>
            )}
          </div>
        </div>
      </HalftoneSection>

      {/* Body */}
      <HalftoneSection variant="paper" width="4xl" className="py-12 sm:py-16">
        <div className="mx-auto max-w-3xl">
          <article
            className="comic-prose comic-prose-paper rich-text-editor text-zinc-900"
            dangerouslySetInnerHTML={{ __html: post?.content || "" }}
          />

          <div className="mt-12 flex items-center justify-between gap-4 border-t-4 border-black pt-4 text-zinc-900">
            <p className="text-sm font-bold uppercase tracking-wider">
              Liked it?
            </p>
            {post && (
              <div className="-mr-2 flex items-center gap-1">
                <ComponentProtector>
                  <PostLikeHandler post={reactionPost} />
                </ComponentProtector>
                <BookmarkHandler post={reactionPost} />
              </div>
            )}
          </div>
        </div>
      </HalftoneSection>

      {/* Comments */}
      <HalftoneSection variant="ink" width="4xl" className="py-14">
        <CommentsSection referenceId={post?.id || ""} type="post" />
      </HalftoneSection>

      <BanUserModal />
      <CreateReportModal />
    </div>
  );
};

export default PostContent;
