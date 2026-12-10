"use client";

import { useCreateReview } from "@/hooks/reviews/useCreateReview";
import { AlertTriangle } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "../ui/button";
import ComponentProtector from "../common/ComponentProtector";
import { Textarea } from "../ui/Textarea";
import { StarRating, display } from "@/components/ui/comic";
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
      toast.success("Review posted. You earned 2 points!");
    } catch (error) {
      console.error(error);
      toast.error(
        error instanceof Error ? error.message : "Couldn't post your review. Try again.",
      );
    }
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
      <div className="border-4 border-zinc-100 bg-zinc-900 p-5 shadow-[8px_8px_0_0_#ea580c] sm:p-7">
        <h3 className={`${display.className} mb-6 text-3xl tracking-wide text-yellow-300`}>
          {releaseId ? "Rate this release" : "Rate & review"}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Star rating */}
          <fieldset>
            <legend className="mb-2 text-sm font-bold uppercase tracking-wider text-zinc-100">
              Your rating <span className="text-orange-500" aria-hidden="true">*</span>
            </legend>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <StarRating
                value={rating}
                onChange={setRating}
                allowHalf
                disabled={isLoading}
                size={34}
              />
              {rating > 0 && (
                <span className={`${display.className} text-3xl leading-none tracking-wide text-yellow-300`}>
                  {formatRating(rating)}
                  <span className="text-xl text-zinc-400"> / 5</span>
                </span>
              )}
            </div>
            <p className="mt-2 text-sm text-zinc-400">
              Tap the left half of a star for a half rating, like 3.5.
            </p>
          </fieldset>

          {/* Review text */}
          <Textarea
            id="review"
            label="Your review (optional)"
            rows={6}
            minRows={5}
            value={review}
            onChange={(e) => setReview(e.target.value)}
            placeholder={`What did you think of this ${releaseId ? "release" : "comic"}?`}
            disabled={isLoading}
            helperText={`${review.length}/500 characters`}
          />

          {/* Spoiler flag, only once something is written */}
          {review.trim() && (
            <label
              htmlFor="spoilers"
              className="flex cursor-pointer items-start gap-3 border-[3px] border-zinc-700 bg-black/40 p-4"
            >
              <input
                type="checkbox"
                id="spoilers"
                checked={hasSpoilers}
                onChange={(e) => setHasSpoilers(e.target.checked)}
                className="mt-1 h-5 w-5 shrink-0 accent-orange-600"
                disabled={isLoading}
              />
              <span>
                <span className="flex items-center gap-2 font-bold text-zinc-100">
                  <AlertTriangle className="h-4 w-4 text-yellow-300" aria-hidden="true" />
                  This review contains spoilers
                </span>
                <span className="mt-1 block text-sm text-zinc-400">
                  Readers will have to tap to reveal it.
                </span>
              </span>
            </label>
          )}

          <div className="flex flex-col-reverse items-start gap-4 border-t-2 border-dashed border-zinc-700 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-zinc-400">
              {rating === 0 ? "Pick a star rating to post your review." : "You'll earn 2 points."}
            </p>
            <Button
              type="submit"
              disabled={rating === 0}
              isLoading={isLoading}
              shadow="light"
            >
              Post review
            </Button>
          </div>
        </form>
      </div>
    </ComponentProtector>
  );
};

export default ComicReviewForm;
