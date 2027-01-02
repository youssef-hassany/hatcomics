import Link from "next/link";
import Avatar from "@/components/ui/avatar";
import { cn, display, halftone } from "@/components/ui/comic";
import ThoughtBubble from "@/components/book-club/ThoughtBubble";
import { getTimeAgo } from "@/lib/date";
import type { ThoughtPreviewResponse } from "@/types/BookClub";

/** Bubbles in one box; a link leads to the rest. */
const SHOWN = 4;

const nameLink =
  "text-yellow-300 hover:underline focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300";

/** Several thoughts by one reader on one comic: a panel where they say them all. */
export default function ThoughtsCard({ thoughts, count }: { thoughts: ThoughtPreviewResponse[]; count: number }) {
  const { user, comic } = thoughts[0];
  const shown = thoughts.slice(0, SHOWN);
  const more = count - shown.length;

  return (
    <article className="border-4 border-zinc-100 bg-zinc-900 shadow-[6px_6px_0_0_#ea580c]">
      <header className="flex items-center gap-4 border-b-4 border-zinc-100 p-4 sm:px-5">
        <Link
          href={`/comics/${comic.id}`}
          aria-label={`Open ${comic.name}`}
          className="shrink-0 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300"
        >
          <img
            src={comic.image || "/placeholder-comic.jpg"}
            alt=""
            loading="lazy"
            className="aspect-[2/3] w-14 border-[3px] border-black bg-zinc-800 object-cover sm:w-16"
          />
        </Link>
        <h2
          className={`${display.className} min-w-0 flex-1 text-balance break-words text-xl leading-tight tracking-wide text-zinc-100 sm:text-2xl`}
        >
          <Link href={`/profile/${user.username}`} dir="auto" className={nameLink}>
            {user.fullname}
          </Link>{" "}
          is reading{" "}
          <Link href={`/comics/${comic.id}`} dir="auto" className={nameLink}>
            {comic.name}
          </Link>{" "}
          and these are their thoughts
        </h2>
      </header>

      <div className="p-4 pb-5 sm:px-5" style={halftone("rgba(255,255,255,0.06)", 14)}>
        {/* Balloons of one speaker, each joined to the next like in a comic; the
            last one's tail points at who is talking. */}
        <ul>
          {shown.map((thought, index) => {
            const last = index === shown.length - 1;
            return (
              <li key={thought.id} className={cn("relative", !last && "pb-5")}>
                <ThoughtBubble
                  thoughtId={thought.id}
                  content={thought.content}
                  hasSpoiler={thought.hasSpoiler}
                  release={thought.release}
                  imageCount={thought.attachments.length}
                  time={getTimeAgo(thought.createdAt)}
                  tail={last ? "left" : "none"}
                  className={index % 2 ? "ml-6 sm:ml-16" : "mr-6 sm:mr-16"}
                />
                {!last && (
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-1 left-1/2 z-10 h-7 w-7 -translate-x-1/2 border-x-4 border-black bg-white"
                  />
                )}
              </li>
            );
          })}
        </ul>

        <div className="mt-6 flex items-center gap-3 pl-8">
          <Avatar url={user.photo} username={user.username} badges={user.badges} className="h-10 w-10" />
          <p className="min-w-0 truncate font-bold text-zinc-100">@{user.username}</p>
          {more > 0 && (
            <Link
              href={`/comics/${comic.id}/comic-thoughts`}
              className="ml-auto shrink-0 text-sm font-bold text-orange-500 hover:text-yellow-300"
            >
              and {more} more
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
