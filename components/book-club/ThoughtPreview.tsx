import Link from "next/link";
import React from "react";
import Avatar from "../ui/avatar";
import { ThoughtPreviewType } from "@/types/BookClub";
import { getTimeAgo } from "@/lib/date";
import ThoughtBubble from "./ThoughtBubble";

/** A book-club thought as a speech bubble, with its reader and comic underneath. */
const ThoughtPreview = (thought: ThoughtPreviewType) => {
  const { comic, createdAt, thoughtContent, thoughtId, user, hasSpoiler, release, attachments } =
    thought;

  return (
    <article className="flex h-full min-w-0 flex-col">
      <ThoughtBubble
        thoughtId={thoughtId}
        content={thoughtContent}
        hasSpoiler={hasSpoiler}
        release={release}
        imageCount={attachments.length}
        className="flex-1"
      />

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
