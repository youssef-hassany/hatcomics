"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import SendBox from "@/components/feedback/SendBox";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/Textarea";
import { StarRating, display } from "@/components/ui/comic";
import { useSendFeedback } from "@/hooks/feedback/useFeedback";
import { MESSAGE_MAX } from "@/lib/feedback";

/** Rate the site, write about it, or both. */
const FeedbackForm = () => {
  const [rating, setRating] = useState(0);
  const [content, setContent] = useState("");
  const { mutate: send, isPending, isSuccess, reset } = useSendFeedback();
  const isEmpty = !rating && !content.trim();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEmpty) return;
    send(
      { rating: rating || undefined, content: content.trim() || undefined },
      {
        onSuccess: () => {
          setRating(0);
          setContent("");
        },
        onError: (error) => toast.error(error.message),
      },
    );
  };

  return (
    <SendBox
      title="Rate HatComics"
      signedOutText="Sign in to send us your feedback."
      sent={isSuccess}
      sentText="Your feedback is with the HatComics team now."
      onSendAnother={reset}
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <fieldset>
          <legend className="mb-2 text-sm font-bold uppercase tracking-wider text-zinc-100">
            Your rating (optional)
          </legend>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <StarRating value={rating} onChange={setRating} allowHalf disabled={isPending} size={34} />
            {rating > 0 && (
              <>
                <span className={`${display.className} text-3xl leading-none tracking-wide text-yellow-300`}>
                  {rating.toFixed(1)}
                  <span className="text-xl text-zinc-400"> / 5</span>
                </span>
                <button
                  type="button"
                  onClick={() => setRating(0)}
                  disabled={isPending}
                  className="cursor-pointer text-sm font-bold text-zinc-300 underline decoration-2 underline-offset-2 hover:text-orange-500 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300"
                >
                  Remove rating
                </button>
              </>
            )}
          </div>
          <p className="mt-2 text-sm text-zinc-400">
            Tap the left half of a star for a half rating, like 3.5.
          </p>
        </fieldset>

        <Textarea
          label="Your feedback (optional)"
          minRows={5}
          maxLength={MESSAGE_MAX}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="What do you like? What gets in your way?"
          disabled={isPending}
        />

        <div className="flex flex-col-reverse items-start gap-4 border-t-2 border-dashed border-zinc-700 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-zinc-400">
            {isEmpty
              ? "Pick a star rating, write something, or do both."
              : "Your username is sent with it. Only the HatComics team sees it."}
          </p>
          <Button type="submit" disabled={isEmpty} isLoading={isPending} shadow="light">
            Send feedback
          </Button>
        </div>
      </form>
    </SendBox>
  );
};

export default FeedbackForm;
