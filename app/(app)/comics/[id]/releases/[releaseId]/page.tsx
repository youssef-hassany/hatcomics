import { prisma } from "@/lib/db";
import { auth } from "@clerk/nextjs/server";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import React, { cache } from "react";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import ComicReviewForm from "@/components/reviews/ComicReviewForm";
import ComicReviewsList from "@/components/reviews/ComicReviewsList";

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

const formatType = (type: string) =>
  type.charAt(0) + type.slice(1).toLowerCase();

const releaseLabel = (r: {
  releaseType: string;
  issueNumber: string | null;
  volumeNumber: string | null;
}) => {
  if (r.issueNumber) return `Issue #${r.issueNumber}`;
  if (r.volumeNumber) return `Volume ${r.volumeNumber}`;
  return formatType(r.releaseType);
};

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

  const navSelect = {
    id: true,
    releaseType: true,
    issueNumber: true,
    volumeNumber: true,
  } as const;

  // Prev/next stay within the same type (issues with issues, volumes with volumes)
  const [prev, next, existingReview] = await Promise.all([
    prisma.release.findFirst({
      where: {
        comicId: id,
        releaseType: release.releaseType,
      },
      orderBy: { createdAt: "asc" },
      select: navSelect,
    }),
    prisma.release.findFirst({
      where: {
        comicId: id,
        releaseType: release.releaseType,
      },
      select: navSelect,
    }),
    userId
      ? prisma.review.findFirst({
          where: { userId, comicId: id, releaseId },
          select: { id: true },
        })
      : null,
  ]);

  const releaseDate = release.releaseDate?.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });

  return (
    <>
      {/* Header */}
      <section className="bg-zinc-900 p-4 lg:p-8">
        <Link
          href={`/comics/${id}`}
          className="inline-flex items-center gap-1 text-sm text-zinc-400 hover:text-orange-400 transition-colors mb-6"
        >
          <ChevronLeft className="w-4 h-4" />
          {release.comic.name}
        </Link>

        <div className="flex flex-col sm:flex-row gap-6">
          <div className="w-40 sm:w-56 shrink-0 aspect-[2/3] rounded-xl overflow-hidden bg-zinc-800 border border-zinc-700">
            {release.coverImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={release.coverImage}
                alt={release.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-sm text-zinc-600">
                No cover
              </div>
            )}
          </div>

          <div className="flex-1 space-y-4">
            <div>
              <span className="inline-block px-2 py-1 mb-2 rounded-md bg-orange-600/20 text-orange-400 text-xs font-medium">
                {formatType(release.releaseType)}
              </span>
              <h1 className="text-3xl font-bold text-zinc-100">
                {release.title}
              </h1>
              <p className="text-zinc-400">
                {releaseLabel(release)} · {release.comic.publisher}
              </p>
            </div>

            {/* Rating */}
            <div className="flex items-center gap-2">
              <Star className="w-6 h-6 text-orange-400 fill-current" />
              {release.averageRating ? (
                <>
                  <span className="text-2xl font-bold text-zinc-100">
                    {release.averageRating.toFixed(1)}
                  </span>
                  <span className="text-sm text-zinc-400">
                    / 5 · {release.totalReviews} review
                    {release.totalReviews === 1 ? "" : "s"}
                  </span>
                </>
              ) : (
                <span className="text-zinc-400">No ratings yet</span>
              )}
            </div>

            {/* Meta */}
            {(releaseDate || release.pageCount) && (
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-zinc-400">
                {releaseDate && <span>Released {releaseDate}</span>}
                {release.pageCount && <span>{release.pageCount} pages</span>}
              </div>
            )}

            {release.description && (
              <p className="text-zinc-300 whitespace-pre-line">
                {release.description}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Prev / next release */}
      {(prev || next) && (
        <nav className="bg-zinc-900 border-t border-zinc-800 px-4 py-3 flex items-center justify-between text-sm">
          {prev ? (
            <Link
              href={`/comics/${id}/releases/${prev.id}`}
              className="inline-flex items-center gap-1 text-zinc-400 hover:text-orange-400 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              {releaseLabel(prev)}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link
              href={`/comics/${id}/releases/${next.id}`}
              className="inline-flex items-center gap-1 text-zinc-400 hover:text-orange-400 transition-colors"
            >
              {releaseLabel(next)}
              <ChevronRight className="w-4 h-4" />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}

      <ComicReviewForm
        comicId={id}
        releaseId={release.id}
        initialReviewed={!!existingReview}
      />

      <div className="bg-zinc-900 p-4">
        <h3 className="mb-4 font-bold text-2xl">Reviews of {release.title}:</h3>
        <ComicReviewsList comicId={id} releaseId={release.id} />
      </div>
    </>
  );
};

export default page;
