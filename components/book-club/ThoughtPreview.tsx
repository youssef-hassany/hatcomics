import Link from "next/link";
import React from "react";
import Avatar from "../ui/avatar";
import { ThoughtPreviewType } from "@/types/BookClub";
import { getTimeAgo } from "@/lib/date";
import ThoughtReleaseTag from "./ThoughtReleaseTag";
import { ComicBadge, SpeechBubble } from "@/components/ui/comic";

/** A book-club thought as a speech bubble, with its reader and comic underneath. */
const ThoughtPreview = (thought: ThoughtPreviewType) => {
  const { comic, createdAt, thoughtContent, thoughtId, user, hasSpoiler, release } =
    thought;

  return (
    <article className="flex h-full min-w-0 flex-col">
      <Link
        href={`/comic-thoughts/${thoughtId}`}
        className="group block flex-1 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-yellow-300"
      >
        <SpeechBubble
          tail="right"
          className="h-full px-5 py-4 transition-transform group-hover:-translate-y-0.5 motion-reduce:transition-none"
        >
          {/* Which issue/volume it's about, first thing in the bubble */}
          {release && <ThoughtReleaseTag release={release} asLink={false} className="mb-2" />}
          {hasSpoiler ? (
            <div className="flex flex-col items-start gap-2">
              <ComicBadge tone="red" className="text-white">
                Spoiler!
              </ComicBadge>
              <p className="text-base font-medium text-zinc-700">
                This thought gives away part of the story. Open it to read.
              </p>
            </div>
          ) : (
            <p dir="auto" className="line-clamp-4 text-base font-medium leading-snug">
              {thoughtContent.length > 180
                ? `${thoughtContent.slice(0, 180)}...`
                : thoughtContent}
            </p>
          )}
        </SpeechBubble>
      </Link>

      {/* Speaker. pr-10 puts the avatar under the bubble's right tail. */}
      <div className="mt-6 flex items-center gap-3 pl-3 pr-10">
        <Link
          href={`/comics/${comic.id}`}
          className="shrink-0 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300"
        >
          <img
            src={comic.image || "/placeholder-comic.jpg"}
            alt={`${comic.name} cover`}
            className="h-14 w-10 border-2 border-black object-cover shadow-[3px_3px_0_0_#000] transition-transform hover:-rotate-3 motion-reduce:transition-none"
          />
        </Link>

        <Link href={`/comic-thoughts/${thoughtId}`} className="min-w-0 flex-1">
          <p className="truncate text-base font-bold">@{user.username}</p>
          <p className="truncate text-sm font-medium opacity-80">
            on {comic.name} · {getTimeAgo(createdAt)}
          </p>
        </Link>

        <Avatar
          url={user.photo || "/placeholder-avatar.png"}
          username={user.username}
          badges={user.badges}
          className="h-9 w-9"
        />
      </div>
    </article>
  );
};

export default ThoughtPreview;
