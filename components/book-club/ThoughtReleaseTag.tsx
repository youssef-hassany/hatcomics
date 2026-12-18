import Link from "next/link";
import { BookOpen } from "lucide-react";
import { display } from "@/components/ui/comic";
import { thoughtReleaseLabel } from "@/lib/release";
import type { ThoughtRelease } from "@/types/Post";

const tagClass = `${display.className} inline-flex max-w-full items-center gap-1.5 border-2 border-black bg-yellow-300 px-2 py-0.5 text-base leading-tight tracking-wide text-black shadow-[2px_2px_0_0_#000]`;

/**
 * Which issue or volume a book club thought is about, as a yellow label so
 * it's seen before the thought is read. Links to the release page, unless
 * it sits inside another link (asLink={false}).
 */
export default function ThoughtReleaseTag({
  release,
  asLink = true,
  className = "",
}: {
  release: ThoughtRelease;
  asLink?: boolean;
  className?: string;
}) {
  const content = (
    <>
      <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="sr-only">About </span>
      <span dir="auto" className="truncate">
        {thoughtReleaseLabel(release)}
      </span>
    </>
  );

  if (!asLink) {
    return (
      <span title={release.title} className={`${tagClass} ${className}`}>
        {content}
      </span>
    );
  }
  return (
    <Link
      href={`/comics/${release.comicId}/releases/${release.id}`}
      title={release.title}
      className={`${tagClass} transition-transform hover:-rotate-2 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300 motion-reduce:transition-none ${className}`}
    >
      {content}
    </Link>
  );
}
