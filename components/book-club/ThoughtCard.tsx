import React from "react";
import { MessageCircle } from "lucide-react";
import { ThoughtPreview } from "@/types/Post";
import Avatar from "../ui/avatar";
import PostLikeHandler from "../posts/PostLikeHandler";
import AttachmentsDisplay from "../common/AttachmentsDisplay";
import Link from "next/link";
import { getTimeAgo } from "@/lib/date";
import ComponentProtector from "../common/ComponentProtector";
import { ComicBadge, display } from "@/components/ui/comic";
import ThoughtReleaseTag from "./ThoughtReleaseTag";

/** One book-club thought in a comic's club feed. */
const ThoughtCard: React.FC<{ thought: ThoughtPreview }> = ({ thought }) => {
  const href = `/comic-thoughts/${thought.id}`;

  return (
    <article className="border-[3px] border-zinc-700 bg-zinc-900 p-4 transition-colors hover:border-zinc-500 motion-reduce:transition-none sm:p-5">
      <div className="flex gap-3 sm:gap-4">
        <Avatar
          url={thought.user.photo || "/placeholder-avatar.png"}
          username={thought.user.username}
          badges={thought.user.badges}
          className="h-10 w-10"
        />

        <div className="min-w-0 flex-1">
          {/* Header */}
          <div className="mb-2 flex flex-wrap items-baseline gap-x-2">
            <span className="font-bold text-zinc-100">{thought.user.fullname}</span>
            <span className="text-sm text-zinc-500">@{thought.user.username}</span>
            <span className="text-sm text-zinc-500">· {getTimeAgo(thought?.createdAt)}</span>
          </div>

          {thought.release && (
            <div className="mb-2">
              <ThoughtReleaseTag release={thought.release} />
            </div>
          )}

          {/* Content (links to the thought) */}
          <Link
            href={href}
            className="block focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300"
          >
            {thought.hasSpoiler ? (
              <div className="relative min-h-[120px] overflow-hidden">
                <div className="pointer-events-none select-none blur-md" aria-hidden="true">
                  <p className="text-lg leading-relaxed text-zinc-100">{thought.content}</p>
                </div>
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 border-2 border-dashed border-yellow-300 bg-black/70 p-4 text-center">
                  <ComicBadge tone="red" className="text-white">
                    Spoiler!
                  </ComicBadge>
                  <p className="text-base font-semibold text-zinc-100">
                    This thought gives away part of the story.
                  </p>
                  <span className={`${display.className} text-lg tracking-wide text-yellow-300`}>
                    Tap to read it
                  </span>
                </div>
              </div>
            ) : (
              <p
                dir="auto"
                className="whitespace-pre-wrap text-lg leading-relaxed text-zinc-100"
              >
                {thought.content}
              </p>
            )}
          </Link>

          {!thought.hasSpoiler && <AttachmentsDisplay attachments={thought.attachments} />}

          {/* Engagement */}
          <div className="-ml-2 mt-3 flex items-center gap-1 text-zinc-300">
            <ComponentProtector>
              {/* @ts-expect-error: PostLikeHandler's type wants a title, which it doesn't use */}
              <PostLikeHandler post={thought} />
            </ComponentProtector>

            <Link
              href={href}
              className="inline-flex items-center gap-1.5 px-2 py-0.5 text-sm font-bold opacity-70 transition-colors hover:text-orange-500 hover:opacity-100 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300 motion-reduce:transition-none"
              aria-label={`${thought._count.comments} comments`}
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {thought._count.comments}
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
};

export default ThoughtCard;
