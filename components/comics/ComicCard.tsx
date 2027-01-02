import { ComicCardData } from "@/types/Comic";
import { Book, Star } from "lucide-react";
import Link from "next/link";
import React from "react";
import { ComicBadge, StarRating, cn, display } from "@/components/ui/comic";

interface Props {
  comic: ComicCardData;
  onSelect?: (comic: ComicCardData) => void;
  /** Set when the card sits on a light (paper) background. */
  onLight?: boolean;
}

/** Responsive grid for pages of ComicCards (browse, readlist). */
export const comicGrid =
  "grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";

const ComicCard = ({ comic, onSelect, onLight = false }: Props) => {
  const format = comic.isGraphicNovel
    ? "Graphic novel"
    : comic.ongoing
      ? "Ongoing"
      : `${comic.numberOfIssues} issues`;

  return (
    <Link
      href={onSelect ? "#" : `/comics/${comic.id}`}
      onClick={(e) => {
        if (onSelect) {
          e.preventDefault();
          onSelect(comic);
        }
      }}
      className="group block focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-yellow-300"
    >
      {/* Cover */}
      <div
        className={cn(
          "relative aspect-[2/3] border-[3px] transition-transform motion-reduce:transition-none",
          "group-hover:-translate-y-1 group-hover:-rotate-1",
          onLight
            ? "border-black bg-black shadow-[5px_5px_0_0_#000]"
            : "border-zinc-100 bg-zinc-900 shadow-[5px_5px_0_0_#ea580c]"
        )}
      >
        <img
          src={comic.image}
          alt={`${comic.name} cover`}
          className="h-full w-full object-cover"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.style.display = "none";
            target.nextElementSibling?.classList.remove("hidden");
          }}
        />
        <div className="absolute inset-0 hidden items-center justify-center bg-zinc-900 [&:not(.hidden)]:flex">
          <Book className="h-8 w-8 text-zinc-600" />
        </div>

        {/* Stickers */}
        <div className="absolute inset-x-1.5 top-1.5 flex items-start justify-between gap-1">
          {comic.isBeginnerFriendly && (
            <ComicBadge tone="sky" className="px-1.5 text-sm">
              Beginner
            </ComicBadge>
          )}
          {comic.averageRating ? (
            <span
              className={`${display.className} ml-auto flex items-center gap-0.5 border-2 border-black bg-yellow-300 px-1.5 text-base leading-tight text-black`}
            >
              <Star className="h-3 w-3 fill-black" aria-hidden="true" />
              {comic.averageRating.toFixed(1)}
            </span>
          ) : null}
        </div>
      </div>

      {/* Details */}
      <div className="mt-3">
        <h3
          dir="auto"
          className={cn(
            display.className,
            "line-clamp-2 text-xl leading-tight tracking-wide transition-colors motion-reduce:transition-none",
            onLight
              ? "text-black group-hover:text-orange-700"
              : "text-zinc-100 group-hover:text-orange-500"
          )}
        >
          {comic.name}
        </h3>

        {comic.publisher && (
          <p
            className={cn(
              "truncate text-sm font-bold",
              onLight ? "text-orange-700" : "text-orange-500"
            )}
          >
            {comic.publisher}
          </p>
        )}

        <p
          className={cn(
            "mt-1 text-sm font-medium",
            onLight ? "text-zinc-700" : "text-zinc-400"
          )}
        >
          {format} · {comic.totalReviews}{" "}
          {comic.totalReviews === 1 ? "review" : "reviews"}
        </p>

        {comic.averageRating ? (
          <StarRating value={comic.averageRating} size={14} className="mt-1" />
        ) : (
          <p
            className={cn(
              "mt-1 text-sm italic",
              onLight ? "text-zinc-600" : "text-zinc-500"
            )}
          >
            No ratings yet
          </p>
        )}
      </div>
    </Link>
  );
};

export default ComicCard;
