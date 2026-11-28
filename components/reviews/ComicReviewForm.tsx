"use client";

import { useCreateReview } from "@/hooks/reviews/useCreateReview";
import { Star, AlertTriangle } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "../ui/button";
import ComponentProtector from "../common/ComponentProtector";
import { useGetComic } from "@/hooks/comics/useGetComic";

interface ComicReviewFormProps {
  comicId: string;
  releaseId?: string; // set when reviewing a release instead of the whole title
  initialReviewed?: boolean; // server-computed: viewer already reviewed this release
}

const ComicReviewForm = ({
  comicId,
  releaseId,
  initialReviewed = false,
}: ComicReviewFormProps) => {
  const [rating, setRating] = useState<number>(0);
  const [hoveredRating, setHoveredRating] = useState<number>(0);
  const [review, setReview] = useState<string>("");
  const [hasSpoilers, setHasSpoilers] = useState<boolean>(false);
  const [submitted, setSubmitted] = useState<boolean>(false);
  const router = useRouter();

  const { mutateAsync: createReview, isPending: isLoading } = useCreateReview();
  const { data: comic } = useGetComic(comicId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (rating === 0) {
      return;
    }

    try {
      const formData = {
        rating,
        description: review.trim() || undefined,
        spoiler: hasSpoilers,
        releaseId,
        comicId,
      };

      await createReview(formData);

      setRating(0);
      setReview("");
      setHasSpoilers(false);

      setSubmitted(true);
      router.refresh(); // re-render server components (e.g. the release header average)
      toast.success("Review Added, You got 2 points!");
    } catch (error) {
      console.error(error);
      toast.error(
        error instanceof Error ? error.message : "Failed To Add Review",
      );
    }
  };

  const handleStarClick = (starValue: number, isHalf: boolean = false) => {
    const newRating = isHalf ? starValue - 0.5 : starValue;
    setRating(newRating);
  };

  const handleStarHover = (starValue: number, isHalf: boolean = false) => {
    const newRating = isHalf ? starValue - 0.5 : starValue;
    setHoveredRating(newRating);
  };

  const handleStarLeave = () => {
    setHoveredRating(0);
  };

  const renderStar = (starValue: number) => {
    const currentRating = hoveredRating || rating;
    const isFullStar = starValue <= currentRating;
    const isHalfStar =
      starValue - 0.5 <= currentRating && starValue > currentRating;
    const isHovered = hoveredRating > 0;

    return (
      <div
        key={starValue}
        className={`relative inline-block cursor-pointer transition-all duration-200 ease-out ${
          isHovered ? "scale-110" : "hover:scale-105"
        }`}
      >
        {/* Background star (empty state) */}
        <div className="relative">
          <Star
            className={`w-8 h-8 transition-all duration-200 ease-out ${
              isFullStar || isHalfStar
                ? "text-zinc-700"
                : isHovered
                  ? "text-zinc-500"
                  : "text-zinc-600 hover:text-zinc-500"
            }`}
          />

          {/* Full star fill with glow effect */}
          {isFullStar && (
            <Star
              className={`absolute inset-0 w-8 h-8 text-orange-400 fill-current transition-all duration-200 ease-out ${
                isHovered ? "drop-shadow-[0_0_8px_rgba(251,146,60,0.4)]" : ""
              }`}
            />
          )}

          {/* Half star fill with glow effect */}
          {isHalfStar && !isFullStar && (
            <div
              className="absolute inset-0 overflow-hidden transition-all duration-200 ease-out"
              style={{ width: "50%" }}
            >
              <Star
                className={`w-8 h-8 text-orange-400 fill-current transition-all duration-200 ease-out ${
                  isHovered ? "drop-shadow-[0_0_8px_rgba(251,146,60,0.4)]" : ""
                }`}
              />
            </div>
          )}

          {/* Subtle pulse animation on hover */}
          {isHovered && (isFullStar || isHalfStar) && (
            <div className="absolute inset-0 animate-pulse">
              <Star className="w-8 h-8 text-orange-300 fill-current opacity-30" />
            </div>
          )}

          {/* Invisible click areas */}
          <div className="absolute inset-0 flex">
            {/* Half star click area */}
            <button
              type="button"
              onClick={() => handleStarClick(starValue, true)}
              onMouseEnter={() => handleStarHover(starValue, true)}
              onMouseLeave={handleStarLeave}
              className="w-1/2 h-full focus:outline-none focus:ring-2 focus:ring-orange-400 focus:ring-opacity-60 focus:ring-offset-1 focus:ring-offset-zinc-900 rounded-l transition-all duration-150 cursor-pointer"
              disabled={isLoading}
              aria-label={`${starValue - 0.5} stars`}
            />

            {/* Full star click area */}
            <button
              type="button"
              onClick={() => handleStarClick(starValue, false)}
              onMouseEnter={() => handleStarHover(starValue, false)}
              onMouseLeave={handleStarLeave}
              className="w-1/2 h-full focus:outline-none focus:ring-2 focus:ring-orange-400 focus:ring-opacity-60 focus:ring-offset-1 focus:ring-offset-zinc-900 rounded-r transition-all duration-150 cursor-pointer"
              disabled={isLoading}
              aria-label={`${starValue} stars`}
            />
          </div>
        </div>
      </div>
    );
  };

  const formatRating = (rating: number) => {
    if (rating % 1 === 0) {
      return `${rating}.0`;
    }
    return rating.toString();
  };

  // release forms use the server-computed flag; the title form uses the comic query
  if ((releaseId ? initialReviewed : comic?.isReviewed) || submitted) {
    return;
  }

  return (
    <ComponentProtector>
      <div className="bg-zinc-900 shadow-xl border border-zinc-800 p-6 lg:p-8">
        <h3 className="text-2xl font-bold text-zinc-100 mb-6">
          {releaseId ? "Rate this release" : "Rate & Review"}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Star Rating */}
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-3">
              Your Rating *
            </label>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((starValue) => renderStar(starValue))}
              {rating > 0 && (
                <span className="ml-3 text-sm text-zinc-400">
                  {formatRating(rating)} out of 5 stars
                </span>
              )}
            </div>
            <div className="mt-2 text-xs text-zinc-500">
              Click on the left half of a star for half ratings (0.5, 1.5, 2.5,
              etc.)
            </div>
          </div>

          {/* Review Textarea */}
          <div>
            <label
              htmlFor="review"
              className="block text-sm font-medium text-zinc-300 mb-3"
            >
              Write a Review (Optional)
            </label>
            <textarea
              id="review"
              rows={6}
              value={review}
              onChange={(e) => setReview(e.target.value)}
              placeholder={`Share your thoughts about this ${
                releaseId ? "release" : "comic"
              }...`}
              className="w-full px-4 py-3 bg-zinc-800 border border-zinc-700 rounded-lg text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-vertical min-h-[120px]"
              disabled={isLoading}
            />
            <div className="mt-2 text-xs text-zinc-500">
              {review.length}/500 characters
            </div>
          </div>

          {/* Spoiler Checkbox - Only show if user has written something */}
          {review.trim() && (
            <div className="flex items-start gap-3 p-4 bg-zinc-800/50 rounded-lg border border-zinc-700">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="spoilers"
                  checked={hasSpoilers}
                  onChange={(e) => setHasSpoilers(e.target.checked)}
                  className="w-4 h-4 text-orange-600 bg-zinc-700 border-zinc-600 rounded focus:ring-orange-500 focus:ring-2"
                  disabled={isLoading}
                />
              </div>
              <div className="flex-1">
                <label
                  htmlFor="spoilers"
                  className="flex items-center gap-2 text-sm font-medium text-zinc-300 cursor-pointer"
                >
                  <AlertTriangle className="w-4 h-4 text-yellow-500" />
                  This review contains spoilers
                </label>
                <p className="text-xs text-zinc-500 mt-1">
                  Check this box if your review reveals plot details or
                  surprises
                </p>
              </div>
            </div>
          )}

          {/* Submit Button */}
          <div className="flex items-center justify-between pt-4 border-t border-zinc-800">
            <div className="text-xs text-zinc-500">* Rating is required</div>
            <Button
              type="submit"
              disabled={rating === 0 || isLoading}
              isLoading={isLoading}
            >
              Submit Review
            </Button>
          </div>
        </form>
      </div>
    </ComponentProtector>
  );
};

export default ComicReviewForm;
