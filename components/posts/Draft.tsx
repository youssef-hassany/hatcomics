import { getPreview } from "@/lib/utils";
import { DraftPreview } from "@/types/Post";
import React from "react";
import { display } from "@/components/ui/comic";

interface Props {
  onSelectDraft: (title: string, content: string, postId: string) => void;
}

const Draft = ({
  id,
  content,
  title,
  createdAt,
  onSelectDraft,
}: DraftPreview & Props) => {
  return (
    <button
      type="button"
      className="block w-full cursor-pointer border-[3px] border-zinc-600 bg-zinc-950 p-4 text-left transition-colors hover:border-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300 motion-reduce:transition-none"
      onClick={() => onSelectDraft(title, content, id)}
    >
      <h3
        dir="auto"
        className={`${display.className} mb-2 text-2xl leading-tight tracking-wide text-zinc-100`}
      >
        {title}
      </h3>
      <p dir="auto" className="mb-3 line-clamp-2 text-base text-zinc-300">
        {getPreview(content)}…
      </p>
      <p className="text-sm font-medium text-zinc-500">
        Saved{" "}
        {new Date(createdAt).toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        })}
      </p>
    </button>
  );
};

export default Draft;
