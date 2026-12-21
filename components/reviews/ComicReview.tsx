"use client";

import { Eye, EyeOff, Book, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import ReviewActions from "./ReviewActions";
import Avatar from "../ui/avatar";
import ShareButton from "@/components/common/ShareButton";
import ReviewLikeHandler from "./ReviewLikeHandler";
import { starGenerator } from "@/lib/utils";
import { Review } from "@/types/Review";
import UserInfo from "../ui/user-info";
import { resolveActiveBadge } from "@/lib/active-badge-resolver";
import { formatReleaseType } from "@/lib/release";
import {
  ComicButton,
  ComicPanel,
  StarRating,
  cn,
  display,
} from "@/components/ui/comic";

interface ComicReviewProps {
  review: Review;
  isOwner?: boolean;
  onDeleteSuccess?: () => void;
  showFullContent?: boolean;
}

const ComicReview = ({
  review,
  isOwner = false,
  onDeleteSuccess,
  showFullContent = false,
}: ComicReviewProps) => {
  const [showSpoilers, setShowSpoilers] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const router = useRouter();

  // Release-level reviews target a specific release; otherwise they target the comic.
  const reviewTargetName = review.release?.title ?? review.comic.name;
  const reviewTargetImage = review.release?.coverImage ?? review.comic.image;

  const toggleSpoilers = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setShowSpoilers(!showSpoilers);
  };

  const toggleExpanded = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsExpanded(!isExpanded);
  };

  const handleReviewClick = (e: React.MouseEvent) => {
    // Don't navigate if clicking on interactive elements
    const target = e.target as HTMLElement;
    if (
      target.closest("button") ||
      target.closest("a") ||
      target.closest('[role="button"]') ||
      target.closest('[role="menu"]') ||
      // clicks inside portaled menus/dialogs still bubble through React
      !e.currentTarget.contains(target)
    ) {
      return;
    }

    // Only navigate if not showing full content (i.e., in list view)
    if (!showFullContent) {
      router.push(`/reviews/${review.id}`);
    }
  };

  // Determine content display based on context
  const getDisplayContent = () => {
    if (!review.description) return "";

    if (showFullContent) {
      // Full content view - show everything with expand/collapse for very long content
      const isVeryLongContent = review.description.length > 800;
      return isVeryLongContent && !isExpanded
        ? `${review.description.slice(0, 800)}...`
        : review.description;
    } else {
      // List view: the text is clamped to a few lines by CSS
      return review.description;
    }
  };

  const displayContent = getDisplayContent();
  const isVeryLongContent =
    showFullContent && review.description && review.description.length > 800;
  const shouldShowExpandButton = showFullContent && isVeryLongContent;
  // List view clamps to 4 lines: offer the full review when there is more
  const isClamped =
    !showFullContent &&
    !!review.description &&
    (review.description.length > 160 || review.description.split("\n").length > 4);

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(date));
  };

  const releaseMeta = review.release
    ? [
        formatReleaseType(review.release.releaseType),
        review.release.volumeNumber ? `Vol. ${review.release.volumeNumber}` : null,
        review.release.issueNumber ? `Issue #${review.release.issueNumber}` : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : null;

  const linkText =
    "font-bold text-orange-500 underline decoration-2 underline-offset-2 transition-colors hover:text-yellow-300 motion-reduce:transition-none";

  return (
    <ComicPanel
      as="article"
      fill="ink"
      shadow="orange"
      padding="none"
      className={cn(
        "flex flex-col overflow-hidden",
        !showFullContent &&
          "cursor-pointer transition-transform hover:-translate-y-0.5 motion-reduce:transition-none"
      )}
      onClick={handleReviewClick}
    >
      {/* Caption band: what was reviewed */}
      <Link
        href={`/comics/${review.comic.id}`}
        className="group flex items-center gap-3 border-b-4 border-black bg-yellow-300 px-4 py-3 focus-visible:outline focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-black sm:px-5"
      >
        {reviewTargetImage ? (
          <img
            src={reviewTargetImage}
            alt={`${reviewTargetName} cover`}
            className="h-14 w-10 shrink-0 border-2 border-black object-cover transition-transform group-hover:-rotate-3 motion-reduce:transition-none sm:h-16 sm:w-11"
          />
        ) : (
          <div className="flex h-14 w-10 shrink-0 items-center justify-center border-2 border-black bg-zinc-800 sm:h-16 sm:w-11">
            <Book className="h-5 w-5 text-zinc-400" aria-hidden="true" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h3
            dir="auto"
            className={`${display.className} truncate text-2xl leading-tight tracking-wide text-black`}
          >
            {reviewTargetName}
          </h3>
          <p className="truncate text-sm font-semibold text-zinc-800">
            {review.release
              ? `${review.comic.name}${releaseMeta ? ` · ${releaseMeta}` : ""}`
              : review.comic.publisher}
          </p>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4 text-zinc-100 sm:p-6">
        {/* Reviewer + actions */}
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Avatar
              url={review.user.photo || "/placeholder-avatar.png"}
              username={review.user.username}
              badges={review.user.badges}
              className="h-11 w-11"
            />
            <div className="min-w-0 flex-1">
              <UserInfo
                fullname={review.user.fullname}
                username={review.user.username}
                points={review.user.points}
                activeBadge={resolveActiveBadge(
                  review.user.points,
                  review.user.badges,
                )}
              />
              <time
                dateTime={new Date(review.createdAt).toISOString()}
                className="text-sm font-medium text-zinc-400"
              >
                {formatDate(new Date(review.createdAt))}
              </time>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <ShareButton
              contentType="review"
              contentTitle={reviewTargetName}
              contentPublisher={review.user.fullname}
              showText={false}
              url={
                typeof window !== "undefined"
                  ? `${window.location.origin}/reviews/${review.id}`
                  : ""
              }
              title={`${review.user.fullname}'s review of ${reviewTargetName}`}
              text={`Check out this ${starGenerator(review.rating)} review of ${
                reviewTargetName
              } by ${review.user.fullname}!`}
            />
            <ReviewActions
              reviewId={review.id}
              isOwner={isOwner}
              onSuccess={onDeleteSuccess}
              reviewOwnerId={review.user.id}
            />
          </div>
        </div>

        {/* Rating */}
        <div className="mb-4 flex items-center gap-2">
          <StarRating value={review.rating} size={22} />
          <span className={`${display.className} text-2xl leading-none tracking-wide`}>
            {review.rating}/5
          </span>
        </div>

        {/* Review text */}
        {review.description && (
          <div className="mb-6">
            {review.spoiler && !showSpoilers ? (
              <div className="flex flex-col items-start gap-3 border-[3px] border-dashed border-yellow-300 bg-black/60 p-4 text-zinc-100 sm:flex-row sm:items-center sm:justify-between">
                <p className="flex items-center gap-2 font-semibold">
                  <Eye className="h-5 w-5 text-yellow-300" aria-hidden="true" />
                  <span>
                    <span className={`${display.className} mr-1 text-xl tracking-wide text-yellow-300`}>
                      Spoiler warning!
                    </span>
                    This review gives away part of the story.
                  </span>
                </p>
                <ComicButton
                  size="sm"
                  variant="yellow"
                  shadow="light"
                  className="shrink-0 px-3 py-0.5 text-base"
                  onClick={toggleSpoilers}
                >
                  Show it
                </ComicButton>
              </div>
            ) : (
              <div className="relative">
                {review.spoiler && showSpoilers && (
                  <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-zinc-400">
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                    Spoilers below
                    <button
                      type="button"
                      onClick={toggleSpoilers}
                      className={`ml-auto ${linkText}`}
                    >
                      Hide spoilers
                    </button>
                  </div>
                )}

                <p
                  dir="auto"
                  className={cn(
                    "whitespace-pre-wrap leading-relaxed text-zinc-100",
                    showFullContent ? "text-lg" : "line-clamp-4 text-base sm:text-lg"
                  )}
                >
                  {displayContent}
                </p>

                {/* Expand/collapse very long reviews in full view */}
                {shouldShowExpandButton && (
                  <button type="button" onClick={toggleExpanded} className={`mt-3 ${linkText}`}>
                    {isExpanded ? "Show less" : "Show more"}
                  </button>
                )}

                {/* Read more in list view */}
                {isClamped && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      router.push(`/reviews/${review.id}`);
                    }}
                    className={`mt-3 ${linkText}`}
                  >
                    Read the full review
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="mt-auto flex items-center gap-2 border-t-2 border-dashed border-zinc-700 pt-3 text-zinc-300">
          <ReviewLikeHandler review={review} />
          <span
            className="inline-flex items-center gap-1.5 px-2 py-0.5 text-sm font-bold opacity-70"
            aria-label={`${review._count?.comments ?? 0} comments`}
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            {review._count?.comments}
          </span>
        </div>
      </div>
    </ComicPanel>
  );
};

export default ComicReview;
