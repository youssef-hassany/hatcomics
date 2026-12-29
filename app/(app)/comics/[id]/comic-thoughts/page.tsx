"use client";

import React, { useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import CommentSkeleton from "@/components/comments/CommentSkeleton";
import { useGetComic } from "@/hooks/comics/useGetComic";
import { CaptionBox, HalftoneSection, SectionHeading } from "@/components/ui/comic";
import { useGetBookClubThoughts } from "@/hooks/book-club/useGetBookClubThoughts";
import { useParams, useSearchParams } from "next/navigation";
import ThoughtCard from "@/components/book-club/ThoughtCard";
import CreateThoughtForm from "@/components/book-club/CreateThoughtForm";
import { ArrowLeft } from "lucide-react";

const BookClub: React.FC = () => {
  const { id: comicId } = useParams();
  // Set by "Talk about it in the book club" on a release
  const releaseFromLink = useSearchParams().get("release") ?? undefined;

  const { data, isLoading, isFetchingNextPage, fetchNextPage, hasNextPage } =
    useGetBookClubThoughts(comicId as string);
  const { data: comic } = useGetComic(comicId as string);

  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  // Flatten all thoughts from all pages
  const allThoughts = data?.pages.flatMap((page) => page.data) || [];

  // Intersection Observer callback
  const handleObserver = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const [target] = entries;
      if (target.isIntersecting && hasNextPage && !isFetchingNextPage) {
        fetchNextPage();
      }
    },
    [fetchNextPage, hasNextPage, isFetchingNextPage]
  );

  // Set up intersection observer
  useEffect(() => {
    const element = loadMoreRef.current;
    if (!element) return;

    observerRef.current = new IntersectionObserver(handleObserver, {
      threshold: 0.1,
    });

    observerRef.current.observe(element);

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [handleObserver]);

  return (
    <div className="min-h-screen bg-[#101014]">
      <HalftoneSection variant="ink" width="4xl" className="pb-10 pt-16 md:pt-10">
        <Link
          href={`/comics/${comicId}`}
          className="mb-8 hidden items-center gap-1 text-base font-bold text-orange-500 md:inline-flex transition-colors hover:text-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300 motion-reduce:transition-none"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {comic?.name ? <span dir="auto">Back to {comic.name}</span> : "Back to the comic"}
        </Link>
        <SectionHeading
          as="h1"
          size="md"
          tilt
          subtitle="Share reactions and thoughts while you read. Mark spoilers so others can choose."
        >
          Comic thoughts{comic?.name ? ": " : ""}
          {comic?.name && <span dir="auto">{comic.name}</span>}
        </SectionHeading>
      </HalftoneSection>

      <HalftoneSection variant="ink" width="4xl" className="pb-16 pt-10">
        {typeof comicId === "string" && (
          <div className="mb-12">
            <CreateThoughtForm
              comicId={comicId}
              comicImage={comic?.image}
              initialReleaseId={releaseFromLink}
            />
          </div>
        )}

        {/* Initial loading skeleton */}
        {isLoading && (
          <div className="space-y-5">
            {[1, 2, 3].map((thought) => (
              <CommentSkeleton key={thought} />
            ))}
          </div>
        )}

        {/* Thoughts */}
        {!isLoading && allThoughts.length > 0 && (
          <div className="space-y-5">
            {allThoughts.map((thought) => (
              <ThoughtCard key={thought.id} thought={thought} />
            ))}
          </div>
        )}

        {/* Load more trigger */}
        {hasNextPage && (
          <div ref={loadMoreRef} className="flex justify-center pt-8">
            {isFetchingNextPage ? (
              <div className="w-full space-y-5">
                {[1, 2].map((skeleton) => (
                  <CommentSkeleton key={skeleton} />
                ))}
              </div>
            ) : (
              <p className="text-base font-semibold text-zinc-400">Scroll to load more…</p>
            )}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && allThoughts.length === 0 && (
          <CaptionBox tone="white" className="w-fit">
            No thoughts yet. Be the first to say what you think!
          </CaptionBox>
        )}
      </HalftoneSection>
    </div>
  );
};

export default BookClub;
