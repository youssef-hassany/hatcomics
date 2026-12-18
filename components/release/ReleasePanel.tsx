"use client";

import React from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import ComicReviewForm from "@/components/reviews/ComicReviewForm";
import ComicReviewsList from "@/components/reviews/ComicReviewsList";
import { useGetRelease } from "@/hooks/release/useGetRelease";
import { formatReleaseType, releaseLabel } from "@/lib/release";
import { Release } from "@/types/Release";
import ReleaseBookClubButton from "./ReleaseBookClubButton";
import ReleaseCover from "./ReleaseCover";
import ReleaseManageActions from "./ReleaseManageActions";
import {
  ComicBadge,
  ComicPanel,
  StarRating,
  display,
} from "@/components/ui/comic";

interface Props {
  comicId: string;
  release: Release; // list item: shown instantly while the full release loads
  prev: Release | null;
  next: Release | null;
  onSelect: (id: string) => void;
  onClose: () => void;
  fallbackImage?: string | null; // shown when the release has no cover (the comic's image)
  canManage?: boolean; // admins/owners: Edit and Delete
}

const navButton = `${display.className} inline-flex items-center gap-1 border-2 border-zinc-600 px-2.5 py-0.5 text-lg tracking-wide text-zinc-200 transition-colors cursor-pointer hover:border-zinc-100 hover:text-white disabled:pointer-events-none disabled:opacity-40 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300 motion-reduce:transition-none`;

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
  canManage = false,
}: Props) => {
  const { data: detail } = useGetRelease(comicId, release.id);
  const current = detail ?? release;

  const releaseDate = current.releaseDate
    ? new Date(current.releaseDate).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: "UTC",
      })
    : null;

  return (
    <ComicPanel fill="ink" shadow="orange" shadowSize="lg" padding="none" className="mb-10">
      {/* Top bar: prev / next / close */}
      <div className="flex items-center justify-between gap-2 border-b-4 border-zinc-100 bg-black px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className={navButton}
            disabled={!prev}
            onClick={() => prev && onSelect(prev.id)}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            {prev ? releaseLabel(prev) : "Previous"}
          </button>
          <button
            type="button"
            className={navButton}
            disabled={!next}
            onClick={() => next && onSelect(next.id)}
          >
            {next ? releaseLabel(next) : "Next"}
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close release"
          className="border-2 border-zinc-100 bg-black p-1 text-zinc-100 shadow-[2px_2px_0_0_#ea580c] transition-transform hover:-translate-y-0.5 motion-reduce:transition-none focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300"
        >
          <X className="h-5 w-5" strokeWidth={3} />
        </button>
      </div>

      <div className="space-y-8 p-5 sm:p-6">
        {/* Details */}
        <div className="flex flex-col gap-6 sm:flex-row">
          <div className="aspect-[2/3] w-32 shrink-0 overflow-hidden border-[3px] border-zinc-100 bg-zinc-800 shadow-[5px_5px_0_0_#ea580c] sm:w-40">
            <ReleaseCover
              key={current.coverImage ?? "none"}
              release={current}
              comicImage={fallbackImage}
              size="lg"
              lazy={false}
            />
          </div>

          <div className="min-w-0 flex-1 space-y-4">
            <div>
              <ComicBadge tone="orange" className="mb-3">
                {formatReleaseType(current.releaseType)}
              </ComicBadge>
              <h3
                dir="auto"
                className={`${display.className} text-4xl leading-none tracking-wide text-zinc-100`}
              >
                {current.title}
              </h3>
              <p className="mt-1 text-base font-semibold text-zinc-400">
                {releaseLabel(current)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {current.averageRating ? (
                <>
                  <StarRating value={current.averageRating} size={20} />
                  <span className={`${display.className} text-2xl leading-none tracking-wide text-yellow-300`}>
                    {current.averageRating.toFixed(1)}
                  </span>
                  <span className="text-sm font-medium text-zinc-400">
                    / 5 · {current.totalReviews} review
                    {current.totalReviews === 1 ? "" : "s"}
                  </span>
                </>
              ) : (
                <span className="italic text-zinc-400">No ratings yet</span>
              )}
            </div>

            {(releaseDate || current.pageCount) && (
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm font-semibold text-zinc-400">
                {releaseDate && <span>Released {releaseDate}</span>}
                {current.pageCount && <span>{current.pageCount} pages</span>}
              </div>
            )}

            {current.description && (
              <p dir="auto" className="whitespace-pre-line text-lg text-zinc-200">
                {current.description}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <ReleaseBookClubButton comicId={comicId} releaseId={release.id} />
              {canManage && (
                <ReleaseManageActions
                  comicId={comicId}
                  release={current}
                  comicImage={fallbackImage}
                  // Deleted: close the panel; the list refetches without it
                  onDeleted={onClose}
                />
              )}
            </div>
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
          <h4 className={`${display.className} mb-5 text-3xl tracking-wide text-zinc-100`}>
            Reviews of <span dir="auto">{current.title}</span>
          </h4>
          <ComicReviewsList comicId={comicId} releaseId={release.id} />
        </div>
      </div>
    </ComicPanel>
  );
};

export default ReleasePanel;
