"use client";

import React from "react";
import RatingBreakdown from "@/components/reviews/RatingBreakdown";
import { display } from "@/components/ui/comic";
import { useGetComicReviews } from "@/hooks/reviews/useGetComicReviews";
import { averageRating, countRatings } from "@/lib/ratings";
import type { Review } from "@/types/Review";

interface Props {
  comicId: string;
  /** Set on a release's page; without it, ratings of the comic as a whole. */
  releaseId?: string;
  /** Reviews rendered on the server, shown before the API answers. */
  initialReviews?: Review[];
}

/** How many people gave each star rating. Hidden until someone rates it. */
const ComicRatings = ({ comicId, releaseId, initialReviews }: Props) => {
  // The review list's own query, so a new rating shows up here too
  const { data: reviews } = useGetComicReviews(comicId, releaseId, initialReviews);
  if (!reviews?.length) return null;

  const ratings = reviews.map(({ rating }) => rating);
  return (
    <section aria-labelledby="ratings-heading" className="mb-10 border-[3px] border-zinc-700 bg-zinc-900 p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4">
        <h3 id="ratings-heading" className={`${display.className} text-2xl tracking-wide text-zinc-100`}>
          Ratings by star
        </h3>
        <p className="text-base font-medium text-zinc-400">
          {averageRating(ratings)?.toFixed(1)} average from {ratings.length}{" "}
          {ratings.length === 1 ? "rating" : "ratings"}
        </p>
      </div>
      <RatingBreakdown counts={countRatings(ratings)} />
    </section>
  );
};

export default ComicRatings;
