import Link from "next/link";
import { ComicBadge, display } from "@/components/ui/comic";
import { publisherName } from "@/lib/jsonld";
import type { BrowseComic } from "@/lib/browse";

/** A cover, title and rating linking to the comic page (dark sections). */
export default function ComicTile({
  comic,
  showPublisher = false,
}: {
  comic: BrowseComic;
  showPublisher?: boolean;
}) {
  return (
    <Link
      href={`/comics/${comic.id}`}
      className="group block focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-yellow-300"
    >
      {comic.image ? (
        <img
          src={comic.image}
          alt=""
          loading="lazy"
          className="aspect-[2/3] w-full border-4 border-zinc-100 object-cover shadow-[5px_5px_0_0_#ea580c] transition-transform group-hover:-translate-y-1 group-hover:-rotate-1 motion-reduce:transition-none"
        />
      ) : (
        <div className="flex aspect-[2/3] w-full items-center justify-center border-4 border-zinc-100 bg-zinc-900 p-3 text-center shadow-[5px_5px_0_0_#ea580c]">
          <span className={`${display.className} text-2xl tracking-wide text-zinc-300`}>{comic.name}</span>
        </div>
      )}
      <h3
        dir="auto"
        className={`${display.className} mt-3 line-clamp-2 text-xl leading-tight tracking-wide text-zinc-100 group-hover:text-yellow-300`}
      >
        {comic.name}
      </h3>
      <p className="text-sm font-semibold text-zinc-400">
        {showPublisher && <>{publisherName(comic.publisher)} · </>}
        {comic.averageRating != null && (
          <span className="text-yellow-300">★ {comic.averageRating.toFixed(1)} · </span>
        )}
        {comic.totalReviews} review{comic.totalReviews === 1 ? "" : "s"}
      </p>
      {comic.isBeginnerFriendly && (
        <ComicBadge tone="sky" className="mt-2">
          Beginner friendly
        </ComicBadge>
      )}
    </Link>
  );
}
