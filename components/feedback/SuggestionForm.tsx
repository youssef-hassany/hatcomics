"use client";

import React, { useState } from "react";
import { EyeOff } from "lucide-react";
import { toast } from "sonner";
import SendBox from "@/components/feedback/SendBox";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/Textarea";
import { useSendSuggestion } from "@/hooks/feedback/useFeedback";
import { MESSAGE_MAX } from "@/lib/feedback";

/** Ask for something on the site, with or without your name on it. */
const SuggestionForm = () => {
  const [content, setContent] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const { mutate: send, isPending, isSuccess, reset } = useSendSuggestion();
  const isEmpty = !content.trim();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEmpty) return;
    send(
      { content: content.trim(), anonymous },
      {
        onSuccess: () => setContent(""),
        onError: (error) => toast.error(error.message),
      },
    );
  };

  return (
    <SendBox
      title="What should we add?"
      signedOutText="Sign in to send a suggestion. You can still send it without your name."
      sent={isSuccess}
      sentText={
        anonymous
          ? "Your suggestion was sent without your name."
          : "Your suggestion is with the HatComics team now."
      }
      onSendAnother={reset}
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <Textarea
          label="Your request or suggestion"
          required
          minRows={6}
          maxLength={MESSAGE_MAX}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="A comic that's missing, a new feature, something to change..."
          disabled={isPending}
        />

        <label className="flex cursor-pointer items-start gap-3 border-[3px] border-zinc-700 bg-black/40 p-4">
          <input
            type="checkbox"
            checked={anonymous}
            onChange={(e) => setAnonymous(e.target.checked)}
            className="mt-1 h-5 w-5 shrink-0 accent-orange-600"
            disabled={isPending}
          />
          <span>
            <span className="flex items-center gap-2 font-bold text-zinc-100">
              <EyeOff className="h-4 w-4 text-yellow-300" aria-hidden="true" />
              Send anonymously
            </span>
            <span className="mt-1 block text-sm text-zinc-400">
              Your name and account aren&apos;t saved with it, so we can&apos;t see who sent it.
            </span>
          </span>
        </label>

        <div className="flex flex-col-reverse items-start gap-4 border-t-2 border-dashed border-zinc-700 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-zinc-400">
            {isEmpty
              ? "Write something to send it."
              : anonymous
                ? "It will be sent without your name."
                : "Your username is sent with it. Only the HatComics team sees it."}
          </p>
          <Button type="submit" disabled={isEmpty} isLoading={isPending} shadow="light">
            Send suggestion
          </Button>
        </div>
      </form>
    </SendBox>
  );
};

export default SuggestionForm;
