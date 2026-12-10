import { prisma } from "@/lib/db";
import { auth } from "@clerk/nextjs/server";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import React, { cache } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ComicReviewForm from "@/components/reviews/ComicReviewForm";
import ComicReviewsList from "@/components/reviews/ComicReviewsList";
import { formatReleaseType, releaseLabel, sortReleases } from "@/lib/release";
import {
  ComicBadge,
  HalftoneSection,
  SectionHeading,
  StarRating,
  display,
} from "@/components/ui/comic";

type Props = {
  params: Promise<{ id: string; releaseId: string }>;
};

// Shared by generateMetadata and the page so the query runs once per request.
// Filtering by comicId also guarantees the release belongs to this comic.
const getRelease = cache(async (comicId: string, releaseId: string) =>
  prisma.release.findFirst({
    where: { id: releaseId, comicId },
    include: {
      comic: {
        select: { id: true, name: true, image: true, publisher: true },
      },
    },
  }),
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, releaseId } = await params;
  const release = await getRelease(id, releaseId);

  if (!release) {
    return {
      title: "Release Not Found",
      description: "The requested release could not be found.",
    };
  }

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://hat-comics.com";
  const url = `${baseUrl}/comics/${id}/releases/${releaseId}`;
  const name = `${release.comic.name} - ${release.title}`;
  const description = release.description
    ? release.description.replace(/<[^>]*>/g, "").slice(0, 160)
    : `Read and write reviews for ${name} at HatComics!`;
  const image =
    release.coverImage ||
    release.comic.image ||
    `${baseUrl}/default-og-image.jpg`;

  return {
    title: `${name} | HatComics - Reviews & Discussion`,
    description,
    openGraph: {
      title: name,
      description,
      url,
      siteName: "HatComics",
      type: "article",
      images: [{ url: image, alt: name }],
    },
    twitter: {
      card: "summary_large_image",
      title: name,
      description,
      images: [image],
    },
    alternates: { canonical: url },
  };
}

const page = async ({ params }: Props) => {
  const { id, releaseId } = await params;

  const release = await getRelease(id, releaseId);
  if (!release) notFound();

  const { userId } = await auth();

  // Prev/next stay within the same type (issues with issues, volumes with volumes),
  // in the same natural order the comic page uses (1, 2, ... 10, Annual).
  const [siblings, existingReview] = await Promise.all([
    prisma.release.findMany({
      where: { comicId: id, releaseType: release.releaseType },
      select: {
        id: true,
        title: true,
        releaseType: true,
        issueNumber: true,
        volumeNumber: true,
      },
    }),
    userId
      ? prisma.review.findFirst({
          where: { userId, comicId: id, releaseId },
          select: { id: true },
        })
      : null,
  ]);

  const ordered = sortReleases(siblings);
  const index = ordered.findIndex((r) => r.id === release.id);
  const prev = index > 0 ? ordered[index - 1] : null;
  const next =
    index >= 0 && index < ordered.length - 1 ? ordered[index + 1] : null;

  const releaseDate = release.releaseDate?.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });

  const navLink = `${display.className} inline-flex items-center gap-1 border-2 border-zinc-600 px-3 py-0.5 text-xl tracking-wide text-zinc-200 transition-colors hover:border-zinc-100 hover:text-white focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300 motion-reduce:transition-none`;

  return (
    <>
      {/* Header */}
      <HalftoneSection variant="ink" width="6xl" className="pb-14 pt-16 md:pt-10">
        <Link
          href={`/comics/${id}`}
          className="mb-8 inline-flex items-center gap-1 text-base font-bold text-orange-500 transition-colors hover:text-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span dir="auto">{release.comic.name}</span>
        </Link>

        <div className="flex flex-col gap-8 sm:flex-row">
          <div className="aspect-[2/3] w-44 shrink-0 overflow-hidden border-4 border-zinc-100 bg-zinc-800 shadow-[9px_9px_0_0_#ea580c] sm:w-60">
            {release.coverImage ? (
              <img
                src={release.coverImage}
                alt={release.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm text-zinc-500">
                No cover
              </div>
            )}
          </div>

          <div className="flex-1 space-y-5">
            <div>
              <ComicBadge tone="orange" className="mb-4">
                {formatReleaseType(release.releaseType)}
              </ComicBadge>
              <SectionHeading as="h1" size="lg" tilt>
                <span dir="auto">{release.title}</span>
              </SectionHeading>
              <p className="mt-3 text-lg font-semibold text-zinc-400">
                {releaseLabel(release)} · {release.comic.publisher}
              </p>
            </div>

            {/* Rating */}
            <div className="flex flex-wrap items-center gap-2">
              {release.averageRating ? (
                <>
                  <StarRating value={release.averageRating} size={24} />
                  <span className={`${display.className} text-3xl leading-none tracking-wide text-yellow-300`}>
                    {release.averageRating.toFixed(1)}
                  </span>
                  <span className="text-sm font-medium text-zinc-400">
                    / 5 · {release.totalReviews} review
                    {release.totalReviews === 1 ? "" : "s"}
                  </span>
                </>
              ) : (
                <span className="italic text-zinc-400">
                  No ratings yet. Be the first to review it below.
                </span>
              )}
            </div>

            {/* Meta */}
            {(releaseDate || release.pageCount) && (
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-base font-semibold text-zinc-400">
                {releaseDate && <span>Released {releaseDate}</span>}
                {release.pageCount && <span>{release.pageCount} pages</span>}
              </div>
            )}

            {release.description && (
              <p dir="auto" className="max-w-2xl whitespace-pre-line text-lg text-zinc-200">
                {release.description}
              </p>
            )}
          </div>
        </div>

        {/* Prev / next release */}
        {(prev || next) && (
          <nav
            aria-label="Other releases"
            className="mt-12 flex items-center justify-between gap-4 border-t-4 border-zinc-800 pt-6"
          >
            {prev ? (
              <Link href={`/comics/${id}/releases/${prev.id}`} className={navLink}>
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                {releaseLabel(prev)}
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link href={`/comics/${id}/releases/${next.id}`} className={navLink}>
                {releaseLabel(next)}
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </HalftoneSection>

      <HalftoneSection variant="ink" width="5xl" className="py-14">
        <SectionHeading size="md" className="mb-8">
          Reviews of <span dir="auto">{release.title}</span>
        </SectionHeading>
        <ComicReviewForm
          comicId={id}
          releaseId={release.id}
          initialReviewed={!!existingReview}
        />
        <div className="mt-10">
          <ComicReviewsList comicId={id} releaseId={release.id} />
        </div>
      </HalftoneSection>
    </>
  );
};

export default page;
