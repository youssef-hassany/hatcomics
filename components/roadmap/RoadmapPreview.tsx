import Link from "next/link";
import { MessageCircle, Heart, Map } from "lucide-react";
import { RoadmapPreviewType } from "@/types/Roadmap";
import { getTimeAgo } from "@/lib/date";
import Avatar from "../ui/avatar";
import { ComicBadge, display } from "@/components/ui/comic";

interface RoadmapPreviewProps {
  roadmap: RoadmapPreviewType;
  isDraft?: boolean;
}

/** Plain-text excerpt of the rich-text description. */
const excerpt = (html: string) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

export function RoadmapPreviewCard({ roadmap, isDraft = false }: RoadmapPreviewProps) {
  const text = excerpt(roadmap.description || "");

  return (
    <article className="group relative flex h-full flex-col border-4 border-zinc-100 bg-zinc-900 shadow-[6px_6px_0_0_#ea580c] transition-transform focus-within:outline focus-within:outline-4 focus-within:outline-offset-4 focus-within:outline-yellow-300 hover:-translate-y-0.5 motion-reduce:transition-none">
      {/* Banner */}
      <div className="relative aspect-[21/9] overflow-hidden border-b-4 border-zinc-100 bg-zinc-800">
        {roadmap.image ? (
          <img src={roadmap.image} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Map className="h-14 w-14 text-zinc-600" aria-hidden="true" />
          </div>
        )}
        {isDraft && (
          <ComicBadge tone="yellow" className="absolute left-3 top-3">
            Draft
          </ComicBadge>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3
          dir="auto"
          className={`${display.className} mb-2 line-clamp-2 text-3xl leading-tight tracking-wide text-zinc-100 transition-colors group-hover:text-yellow-300 motion-reduce:transition-none`}
        >
          {/* The link covers the whole card */}
          <Link
            href={isDraft ? `/roadmaps/${roadmap.id}/manage` : `/roadmaps/${roadmap.id}`}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {roadmap.title}
          </Link>
        </h3>

        {text && (
          <p dir="auto" className="mb-4 line-clamp-3 text-base leading-relaxed text-zinc-300">
            {text}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 border-t-2 border-dashed border-zinc-700 pt-3">
          <div className="relative z-10 flex min-w-0 items-center gap-2">
            <Avatar
              url={roadmap.creator.photo || "/placeholder-avatar.png"}
              username={roadmap.creator.username}
              badges={roadmap.creator.badges}
              className="h-8 w-8"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-zinc-100">{roadmap.creator.fullname}</p>
              <p className="truncate text-xs text-zinc-400">{getTimeAgo(roadmap.createdAt)}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3 text-sm font-bold text-zinc-400">
            <span className="inline-flex items-center gap-1" aria-label={`${roadmap._count.likes} likes`}>
              <Heart className="h-4 w-4" aria-hidden="true" />
              {roadmap._count.likes}
            </span>
            <span className="inline-flex items-center gap-1" aria-label={`${roadmap._count.comments} comments`}>
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {roadmap._count.comments}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
