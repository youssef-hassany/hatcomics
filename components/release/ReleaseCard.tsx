import React from "react";
import { Star } from "lucide-react";
import { releaseLabel } from "@/lib/release";
import { Release } from "@/types/Release";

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
      className="group block w-full text-left cursor-pointer focus:outline-none"
    >
      <div
        className={`aspect-[2/3] rounded-xl overflow-hidden bg-zinc-800 border-2 transition-colors group-focus-visible:border-orange-500 ${
          isSelected
            ? "border-orange-500"
            : "border-zinc-700 group-hover:border-orange-500"
        }`}
      >
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={release.title}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center p-2 text-center text-sm text-zinc-500">
            {label}
          </div>
        )}
      </div>

      <div className="mt-2 space-y-0.5">
        <p
          className={`text-sm font-medium truncate transition-colors ${
            isSelected
              ? "text-orange-400"
              : "text-zinc-100 group-hover:text-orange-400"
          }`}
        >
          {label}
        </p>

        {/* custom titles (e.g. "Batman #300") show under the label */}
        {release.title !== label && (
          <p className="text-xs text-zinc-400 truncate">{release.title}</p>
        )}

        {release.averageRating ? (
          <div className="flex items-center gap-1 text-xs text-zinc-400">
            <Star className="w-3.5 h-3.5 text-orange-400 fill-current" />
            <span className="text-zinc-200">
              {release.averageRating.toFixed(1)}
            </span>
            <span>({release.totalReviews})</span>
          </div>
        ) : (
          <p className="text-xs text-zinc-500">Not rated yet</p>
        )}
      </div>
    </button>
  );
};

export default ReleaseCard;
