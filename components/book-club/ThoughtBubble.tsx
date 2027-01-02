import Link from "next/link";
import { Images } from "lucide-react";
import { ComicBadge, SpeechBubble, cn } from "@/components/ui/comic";
import type { ThoughtRelease } from "@/types/Post";
import ThoughtReleaseTag from "./ThoughtReleaseTag";

interface ThoughtBubbleProps {
  thoughtId: string;
  content: string;
  hasSpoiler: boolean;
  release?: ThoughtRelease | null;
  /** How many images the thought has. */
  imageCount: number;
  /** When it was shared, for bubbles without a speaker line of their own. */
  time?: string;
  tail?: "left" | "right" | "none";
  className?: string;
}

/** The start of a comic thought in a speech bubble that opens it. */
export default function ThoughtBubble({
  thoughtId,
  content,
  hasSpoiler,
  release,
  imageCount,
  time,
  tail = "right",
  className,
}: ThoughtBubbleProps) {
  return (
    <Link
      href={`/comic-thoughts/${thoughtId}`}
      className={cn(
        "group block rounded-[2rem] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-yellow-300",
        className,
      )}
    >
      <SpeechBubble
        tail={tail}
        className="flex h-full flex-col px-5 py-4 transition-transform group-hover:-translate-y-0.5 motion-reduce:transition-none"
      >
        {/* Which issue/volume it's about, first thing in the bubble */}
        {release && <ThoughtReleaseTag release={release} asLink={false} className="mb-2 self-start" />}
        {hasSpoiler ? (
          <div className="flex flex-col items-start gap-2">
            <ComicBadge tone="red" className="text-white">
              Spoiler!
            </ComicBadge>
            <p className="text-base font-medium text-zinc-700">
              This thought gives away part of the story. Open it to read.
            </p>
          </div>
        ) : (
          <p dir="auto" className="line-clamp-4 text-base font-medium leading-snug">
            {content.length > 180 ? `${content.slice(0, 180)}...` : content}
          </p>
        )}
        {(imageCount > 0 || time) && (
          <p className="mt-auto flex items-center gap-1.5 pt-3 text-sm font-semibold text-zinc-600">
            {imageCount > 0 && (
              <>
                <Images className="h-4 w-4 text-orange-600" aria-hidden="true" />
                {imageCount} {imageCount === 1 ? "image" : "images"}
              </>
            )}
            {time && <span className="ml-auto">{time}</span>}
          </p>
        )}
      </SpeechBubble>
    </Link>
  );
}
