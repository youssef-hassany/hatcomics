"use client";

import ThoughtPageSkeleton from "@/components/book-club/ThoughtPageSkeleton";
import { CommentsSection } from "@/components/comments";
import AttachmentsDisplay from "@/components/common/AttachmentsDisplay";
import ComponentProtector from "@/components/common/ComponentProtector";
import PostActions from "@/components/posts/PostActions";
import PostLikeHandler from "@/components/posts/PostLikeHandler";
import Avatar from "@/components/ui/avatar";
import UserInfo from "@/components/ui/user-info";
import StatusScreen from "@/components/ui/StatusScreen";
import { useGetThought } from "@/hooks/book-club/useGetThought";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import { getTimeAgo } from "@/lib/date";
import { resolveActiveBadge } from "@/lib/active-badge-resolver";
import { ArrowLeft, ChevronRight, MessageCircle, SearchX } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ComicBadge, ComicButton, HalftoneSection } from "@/components/ui/comic";
import { ThoughtPreview } from "@/types/Post";
import ThoughtForm from "./ThoughtForm";
import ThoughtReleaseTag from "./ThoughtReleaseTag";

const crumbLink =
  "font-bold text-orange-500 transition-colors hover:text-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300 motion-reduce:transition-none";

/**
 * All thoughts › Comic › Comic thoughts, on one line at any width: the comic's
 * name shrinks and truncates; the other two always show in full.
 */
const Breadcrumbs = ({ comic }: { comic?: { id: string; name: string } | null }) => (
  <nav aria-label="Breadcrumb" className="mb-8">
    <ol className="flex min-w-0 items-center gap-1 whitespace-nowrap text-sm sm:gap-1.5 sm:text-base">
      <li className="shrink-0">
        <Link href="/posts" className={`${crumbLink} inline-flex items-center gap-1`}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All thoughts
        </Link>
      </li>
      {comic && (
        <>
          <li aria-hidden="true" className="shrink-0 text-zinc-600">
            <ChevronRight className="h-4 w-4" />
          </li>
          <li className="min-w-0">
            <Link
              href={`/comics/${comic.id}`}
              dir="auto"
              title={comic.name}
              className={`${crumbLink} block truncate`}
            >
              {comic.name}
            </Link>
          </li>
          <li aria-hidden="true" className="shrink-0 text-zinc-600">
            <ChevronRight className="h-4 w-4" />
          </li>
          <li className="shrink-0">
            <Link href={`/comics/${comic.id}/comic-thoughts`} className={crumbLink}>
              Comic thoughts
            </Link>
          </li>
        </>
      )}
    </ol>
  </nav>
);

interface Props {
  thoughtId: string;
  /** Rendered on the server, so the thought is in the HTML. */
  initialThought?: ThoughtPreview;
}

export default function ThoughtPageClient({ thoughtId, initialThought }: Props) {
  const { data: thought, isPending } = useGetThought(thoughtId, initialThought);
  const { data: loggedInUser } = useGetLoggedInUser();
  const [isEditing, setIsEditing] = useState(false);

  const isOwner = loggedInUser?.id === thought?.user.id;

  if (isPending) return <ThoughtPageSkeleton />;

  if (!thought) {
    return (
      <StatusScreen
        icon={<SearchX />}
        sticker="404!"
        stickerTone="yellow"
        title="Thought not found"
        description="This thought doesn't exist, or its author deleted it."
        showSupport={false}
        actions={
          <ComicButton size="sm" href="/posts" icon={<ArrowLeft className="h-5 w-5" />}>
            All thoughts
          </ComicButton>
        }
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#101014]">
      <HalftoneSection variant="ink" width="4xl" className="pb-16 pt-16 md:pt-10">
        <Breadcrumbs comic={thought.comic} />

        {isEditing && thought.comic ? (
          <ThoughtForm
            comicId={thought.comic.id}
            comicImage={thought.comic.image}
            thought={thought}
            onClose={() => setIsEditing(false)}
          />
        ) : (
        <article className="border-4 border-zinc-100 bg-zinc-900 p-5 shadow-[8px_8px_0_0_#ea580c] sm:p-7">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar
                url={thought.user?.photo || "/placeholder-avatar.png"}
                username={thought.user?.username as string}
                badges={thought.user?.badges}
                className="h-12 w-12"
              />
              <div className="min-w-0">
                <UserInfo
                  fullname={thought.user.fullname}
                  username={thought.user.username}
                  points={thought.user.points}
                  activeBadge={resolveActiveBadge(thought.user.points, thought.user.badges ?? [])}
                />
                <p className="text-sm font-medium text-zinc-400">
                  {getTimeAgo(thought.createdAt as unknown as string)}
                </p>
              </div>
            </div>

            <div className="text-zinc-200">
              <PostActions
                isOwner={isOwner}
                onEdit={() => setIsEditing(true)}
                postId={thought.id}
                showEdit={isOwner && !!thought.comic}
                postOwnerId={thought.user.id}
              />
            </div>
          </div>

          {(thought.comic || thought.release) && (
            <div className="mb-4 flex flex-wrap items-center gap-2 text-base text-zinc-400">
              {thought.comic && (
                <span>
                  On{" "}
                  <Link
                    href={`/comics/${thought.comic.id}`}
                    dir="auto"
                    className="font-bold text-orange-500 underline decoration-2 underline-offset-2 hover:text-yellow-300"
                  >
                    {thought.comic.name}
                  </Link>
                </span>
              )}
              {thought.release && <ThoughtReleaseTag release={thought.release} />}
            </div>
          )}

          {thought.hasSpoiler && (
            <ComicBadge tone="red" className="mb-3 text-white">
              Spoiler!
            </ComicBadge>
          )}

          <p dir="auto" className="whitespace-pre-wrap text-xl leading-relaxed text-zinc-100">
            {thought.content}
          </p>
          <AttachmentsDisplay attachments={thought.attachments || []} />

          <div className="-ml-2 mt-5 flex items-center gap-1 border-t-2 border-dashed border-zinc-700 pt-3 text-zinc-300">
            <ComponentProtector>
              {/* @ts-expect-error: PostLikeHandler's type wants a title, which it doesn't use */}
              <PostLikeHandler post={thought} />
            </ComponentProtector>
            <span
              className="inline-flex items-center gap-1.5 px-2 py-0.5 text-sm font-bold opacity-70"
              aria-label={`${thought._count?.comments ?? 0} comments`}
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {thought._count?.comments}
            </span>
          </div>
        </article>
        )}

        <div className="mt-16">
          <CommentsSection referenceId={thought.id} type="thought" />
        </div>
      </HalftoneSection>
    </div>
  );
}
