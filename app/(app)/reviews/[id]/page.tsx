import { getReviewShare, notFoundMetadata, shareMetadata } from "@/lib/share";
import ReviewPageClient from "@/components/reviews/ReviewPageClient";
import { prisma } from "@/lib/db";
import { Review } from "@/types/Review";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import JsonLd from "@/components/seo/JsonLd";
import { absoluteUrl, breadcrumbs, graph, publisherName, reviewNode } from "@/lib/jsonld";

// Server-side function to get review data
async function getReviewData(reviewId: string) {
  try {
    const review = await prisma.review.findFirst({
      where: {
        id: reviewId,
      },
      include: {
        comic: true,
        release: {
          select: {
            id: true,
            title: true,
            releaseType: true,
            issueNumber: true,
            volumeNumber: true,
            coverImage: true,
          },
        },
        user: {
          select: {
            id: true,
            fullname: true,
            username: true,
            photo: true,
            points: true,
            role: true,
            badges: {
              select: {
                isApplied: true,
                badgeDefinition: {
                  select: {
                    title: true,
                    url: true,
                  },
                },
              },
            },
          },
        },
      },
    });
    return review;
  } catch (error) {
    console.error("Error fetching review:", error);
    return null;
  }
}

// Generate metadata for the page
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const share = await getReviewShare(id);
  return share ? shareMetadata(share) : notFoundMetadata("Review");
}

type ReviewData = NonNullable<Awaited<ReturnType<typeof getReviewData>>>;

// Structured data: the review, what it reviews, and where it sits on the site.
// reviewNode leaves the text out of spoiler reviews.
function generateStructuredData(review: ReviewData) {
  const comicPath = `/comics/${review.comic.id}`;
  const itemReviewed = review.release
    ? {
        // Google shows review stars for Book, not ComicIssue
        "@type": "Book",
        name: review.release.title.toLowerCase().includes(review.comic.name.toLowerCase())
          ? review.release.title
          : `${review.comic.name} - ${review.release.title}`,
        url: absoluteUrl(`${comicPath}/releases/${review.release.id}`),
        image: review.release.coverImage ?? review.comic.image ?? undefined,
      }
    : {
        "@type": review.comic.isGraphicNovel ? "Book" : "ComicSeries",
        name: review.comic.name,
        url: absoluteUrl(comicPath),
        image: review.comic.image ?? undefined,
        author: review.comic.authors.map((name) => ({ "@type": "Person", name })),
        publisher: { "@type": "Organization", name: publisherName(review.comic.publisher) },
      };

  return graph(
    reviewNode(review, itemReviewed),
    breadcrumbs([
      { name: "HatComics", path: "/" },
      { name: "Browse", path: "/browse" },
      { name: review.comic.name, path: comicPath },
      { name: `Review by ${review.user.username}`, path: `/reviews/${review.id}` },
    ]),
  );
}

export default async function ReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;

  const review = await getReviewData(resolvedParams.id);

  if (!review) {
    notFound();
  }

  // Transform the data to match the Review type expectations.
  const transformedReview: Review = {
    ...review,
    scope: review.releaseId ? "release" : "comic",
    user: {
      ...review.user,
      photo: review.user.photo ?? undefined,
      badges: review.user.badges ?? [],
    },
    description: review.description ?? undefined,
    createdAt: review.createdAt.toISOString(),
    updatedAt: review.updatedAt.toISOString(),
    comic: {
      ...review.comic,
      image: review.comic.image ?? undefined,
      description: review.comic.description ?? undefined,
      createdAt: review.comic.createdAt.toISOString(),
      updatedAt: review.comic.updatedAt.toISOString(),
    },
    isLikedByCurrentUser: false,
    _count: {
      bookmarks: 0,
      likes: 0,
      comments: 0,
    },
  };

  const structuredData = generateStructuredData(review);

  return (
    <>
      <JsonLd data={structuredData} />

      {/* Client Component */}
      <ReviewPageClient initialReview={transformedReview} />
    </>
  );
}
