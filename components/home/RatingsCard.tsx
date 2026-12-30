import Link from "next/link";
import { Star } from "lucide-react";
import Avatar from "@/components/ui/avatar";
import { cn, display } from "@/components/ui/comic";
import { getTimeAgo } from "@/lib/date";
import type { Review } from "@/types/Review";

const nameOf = (review: Review) => review.release?.title ?? review.comic.name;

const Rating = ({ value }: { value: number }) => (
  <span className="inline-flex items-center gap-1 text-sm font-bold text-yellow-300" aria-label={`${value} out of 5`}>
    <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
    {value}
  </span>
);

/** Ratings without a text, by one reader: a small card, however many there are. */
export default function RatingsCard({ reviews, count, at }: { reviews: Review[]; count: number; at: string }) {
  const { user } = reviews[0];
  const single = count === 1;
  const more = count - reviews.length;

  const cover = (review: Review, className: string) => (
    <img
      src={review.release?.coverImage || review.comic.image || "/placeholder-comic.jpg"}
      alt={single ? "" : nameOf(review)}
      loading="lazy"
      className={cn("aspect-[2/3] border-2 border-black bg-zinc-800 object-cover", className)}
    />
  );

  return (
    <article className="border-[3px] border-zinc-700 bg-zinc-900 px-4 py-3">
      <div className="flex items-center gap-3">
        <Avatar
          url={user.photo}
          username={user.username}
          badges={user.badges}
          className="h-9 w-9"
        />
        <p className="min-w-0 flex-1 text-base leading-snug text-zinc-300">
          <Link href={`/profile/${user.username}`} className="font-bold text-zinc-100 hover:text-yellow-300">
            {user.fullname}
          </Link>{" "}
          rated{" "}
          {single ? (
            <Link
              href={`/reviews/${reviews[0].id}`}
              dir="auto"
              className="font-bold text-zinc-100 underline decoration-zinc-600 decoration-2 underline-offset-2 hover:text-yellow-300"
            >
              {nameOf(reviews[0])}
            </Link>
          ) : (
            <span className={`${display.className} text-xl tracking-wide text-zinc-100`}>{count} comics</span>
          )}
          <span className="block text-sm text-zinc-500">{getTimeAgo(at)}</span>
        </p>
        {single && (
          <>
            <Rating value={reviews[0].rating} />
            <Link href={`/comics/${reviews[0].comic.id}`} aria-label={`Open ${reviews[0].comic.name}`} className="shrink-0">
              {cover(reviews[0], "w-10")}
            </Link>
          </>
        )}
      </div>

      {!single && (
        <ul className="mt-3 grid grid-cols-6 gap-2 sm:gap-3">
          {reviews.map((review) => (
            <li key={review.id} className="text-center">
              <Link href={`/reviews/${review.id}`} title={nameOf(review)} className="group block">
                {cover(review, "w-full transition-transform group-hover:-translate-y-0.5 motion-reduce:transition-none")}
                <Rating value={review.rating} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {more > 0 && (
        <Link
          href={`/profile/${user.username}`}
          className="mt-1 inline-block text-sm font-bold text-orange-500 hover:text-yellow-300"
        >
          and {more} more
        </Link>
      )}
    </article>
  );
}
