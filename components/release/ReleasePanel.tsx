"use client";

import React from "react";
import { ChevronLeft, ChevronRight, Star, X } from "lucide-react";
import ComicReviewForm from "@/components/reviews/ComicReviewForm";
import ComicReviewsList from "@/components/reviews/ComicReviewsList";
import { useGetRelease } from "@/hooks/release/useGetRelease";
import { formatReleaseType, releaseLabel } from "@/lib/release";
import { Release } from "@/types/Release";

interface Props {
  comicId: string;
  release: Release; // list item: shown instantly while the full release loads
  prev: Release | null;
  next: Release | null;
  onSelect: (id: string) => void;
  onClose: () => void;
  fallbackImage?: string | null; // shown when the release has no cover (the comic's image)
}

const navButton =
  "inline-flex items-center gap-1 text-zinc-400 hover:text-orange-400 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:text-zinc-400";

// Render with key={release.id} so the review form's local state resets
// when moving to another release.
const ReleasePanel = ({
  comicId,
  release,
  prev,
  next,
  onSelect,
  onClose,
  fallbackImage,
}: Props) => {
  const { data: detail } = useGetRelease(comicId, release.id);
  const current = detail ?? release;
  const image = current.coverImage || fallbackImage;

  const releaseDate = current.releaseDate
    ? new Date(current.releaseDate).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: "UTC",
      })
    : null;

  return (
    <div className="rounded-xl border border-zinc-700 bg-zinc-950/40 mb-6">
      {/* Top bar: prev / next / close */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-zinc-800 text-sm">
        <div className="flex items-center gap-4">
          <button
            type="button"
            className={navButton}
            disabled={!prev}
            onClick={() => prev && onSelect(prev.id)}
          >
            <ChevronLeft className="w-4 h-4" />
            {prev ? releaseLabel(prev) : "Previous"}
          </button>
          <button
            type="button"
            className={navButton}
            disabled={!next}
            onClick={() => next && onSelect(next.id)}
          >
            {next ? releaseLabel(next) : "Next"}
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close release"
          className="p-1 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-4 space-y-6">
        {/* Details */}
        <div className="flex gap-4">
          <div className="w-24 sm:w-32 shrink-0 aspect-[2/3] rounded-xl overflow-hidden bg-zinc-800 border border-zinc-700">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={image}
                alt={current.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-2 text-center text-xs text-zinc-600">
                No cover
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-3">
            <div>
              <span className="inline-block px-2 py-1 mb-2 rounded-md bg-orange-600/20 text-orange-400 text-xs font-medium">
                {formatReleaseType(current.releaseType)}
              </span>
              <h4 className="text-2xl font-bold text-zinc-100">
                {current.title}
              </h4>
              <p className="text-zinc-400">{releaseLabel(current)}</p>
            </div>

            <div className="flex items-center gap-2">
              <Star className="w-5 h-5 text-orange-400 fill-current" />
              {current.averageRating ? (
                <>
                  <span className="text-xl font-bold text-zinc-100">
                    {current.averageRating.toFixed(1)}
                  </span>
                  <span className="text-sm text-zinc-400">
                    / 5 · {current.totalReviews} review
                    {current.totalReviews === 1 ? "" : "s"}
                  </span>
                </>
              ) : (
                <span className="text-zinc-400">No ratings yet</span>
              )}
            </div>

            {(releaseDate || current.pageCount) && (
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-zinc-400">
                {releaseDate && <span>Released {releaseDate}</span>}
                {current.pageCount && <span>{current.pageCount} pages</span>}
              </div>
            )}

            {current.description && (
              <p className="text-zinc-300 whitespace-pre-line">
                {current.description}
              </p>
            )}
          </div>
        </div>

        {/* Wait for the detail so the form doesn't flash for already-reviewed releases */}
        {detail && (
          <ComicReviewForm
            comicId={comicId}
            releaseId={release.id}
            initialReviewed={detail.isReviewed}
          />
        )}

        <div>
          <h4 className="mb-4 font-bold text-xl">
            Reviews of {current.title}:
          </h4>
          <ComicReviewsList comicId={comicId} releaseId={release.id} />
        </div>
      </div>
    </div>
  );
};

export default ReleasePanel;
