import React from "react";
import { Star } from "lucide-react";
import { releaseLabel } from "@/lib/release";
import { Release } from "@/types/Release";
import { cn, display } from "@/components/ui/comic";

interface Props {
  release: Release;
  isSelected?: boolean;
  onSelect: (id: string) => void;
  fallbackImage?: string | null; // shown when the release has no cover (the comic's image)
}

const ReleaseCard = ({
  release,
  isSelected = false,
  onSelect,
  fallbackImage,
}: Props) => {
  const label = releaseLabel(release);
  const image = release.coverImage || fallbackImage;

  return (
    <button
      type="button"
      onClick={() => onSelect(release.id)}
      aria-pressed={isSelected}
      className="group block w-full cursor-pointer text-left focus:outline-none"
    >
      <div
        className={cn(
          "aspect-[2/3] overflow-hidden border-[3px] bg-zinc-900 transition-transform motion-reduce:transition-none",
          "group-focus-visible:outline group-focus-visible:outline-4 group-focus-visible:outline-offset-4 group-focus-visible:outline-yellow-300",
          isSelected
            ? "-translate-y-1 border-yellow-300 shadow-[5px_5px_0_0_#facc15]"
            : "border-zinc-100 shadow-[4px_4px_0_0_#ea580c] group-hover:-translate-y-1 group-hover:-rotate-1"
        )}
      >
        {image ? (
          <img
            src={image}
            alt={release.title}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div
            className={`${display.className} flex h-full w-full items-center justify-center p-2 text-center text-xl tracking-wide text-zinc-500`}
          >
            {label}
          </div>
        )}
      </div>

      <div className="mt-3">
        <p
          className={cn(
            display.className,
            "truncate text-xl leading-tight tracking-wide transition-colors motion-reduce:transition-none",
            isSelected ? "text-yellow-300" : "text-zinc-100 group-hover:text-orange-500"
          )}
        >
          {label}
        </p>

        {/* custom titles (e.g. "Batman #300") show under the label */}
        {release.title !== label && (
          <p dir="auto" className="truncate text-sm font-medium text-zinc-400">
            {release.title}
          </p>
        )}

        {release.averageRating ? (
          <p className="mt-0.5 flex items-center gap-1 text-sm font-semibold text-zinc-300">
            <Star className="h-3.5 w-3.5 fill-yellow-400 stroke-black" strokeWidth={2.5} aria-hidden="true" />
            {release.averageRating.toFixed(1)}
            <span className="font-medium text-zinc-500">({release.totalReviews})</span>
          </p>
        ) : (
          <p className="mt-0.5 text-sm italic text-zinc-500">Not rated yet</p>
        )}
      </div>
    </button>
  );
};

export default ReleaseCard;
