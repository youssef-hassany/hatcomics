import { getPreview } from "@/lib/utils";
import { DraftPreview } from "@/types/Post";
import React, { useState } from "react";
import { Trash2 } from "lucide-react";
import { display } from "@/components/ui/comic";
import { Button } from "@/components/ui/button";
import IconButton from "@/components/ui/IconButton";
import { useDeletePost } from "@/hooks/posts/useDeletePost";

interface Props {
  onSelectDraft: (title: string, content: string, postId: string) => void;
  onDeleted: (postId: string) => void;
}

const Draft = ({
  id,
  content,
  title,
  updatedAt,
  onSelectDraft,
  onDeleted,
}: DraftPreview & Props) => {
  const [isConfirming, setIsConfirming] = useState(false);
  const { mutate: deleteDraft, isPending } = useDeletePost();

  return (
    <div className="border-[3px] border-zinc-600 bg-zinc-950 transition-colors focus-within:border-yellow-300 hover:border-yellow-300 motion-reduce:transition-none">
      <button
        type="button"
        className="block w-full cursor-pointer p-4 pb-2 text-left focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300"
        onClick={() => onSelectDraft(title, content, id)}
      >
        <h3
          dir="auto"
          className={`${display.className} mb-2 text-2xl leading-tight tracking-wide text-zinc-100`}
        >
          {title}
        </h3>
        <p dir="auto" className="line-clamp-2 text-base text-zinc-300">
          {getPreview(content)}…
        </p>
      </button>

      <div className="flex min-h-12 flex-wrap items-center justify-between gap-3 px-4 pb-3">
        {isConfirming ? (
          <>
            <p className="text-base font-bold text-zinc-100">Delete this draft?</p>
            <div className="flex gap-3">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setIsConfirming(false)}
                disabled={isPending}
              >
                Keep
              </Button>
              <Button
                type="button"
                size="sm"
                variant="danger"
                shadow="light"
                isLoading={isPending}
                onClick={() =>
                  deleteDraft(
                    { postId: id, isDraft: true },
                    { onSuccess: () => onDeleted(id) }
                  )
                }
              >
                Delete
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm font-medium text-zinc-500">
              Saved{" "}
              {new Date(updatedAt).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
            <IconButton label="Delete draft" onClick={() => setIsConfirming(true)}>
              <Trash2 className="h-5 w-5" aria-hidden="true" />
            </IconButton>
          </>
        )}
      </div>
    </div>
  );
};

export default Draft;
