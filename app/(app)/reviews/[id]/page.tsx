import { getReviewShare, notFoundMetadata, shareMetadata } from "@/lib/share";
import ReviewPageClient from "@/components/reviews/ReviewPageClient";
import { prisma } from "@/lib/db";
import { Review } from "@/types/Review";
import { Metadata } from "next";
import { notFound } from "next/navigation";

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

// Generate structured data for SEO
function generateStructuredData(review: any) {
  return {
    "@context": "https://schema.org",
    "@type": "Review",
    itemReviewed: {
      "@type": "Book",
      name: review.release
        ? `${review.comic.name} - ${review.release.title}`
        : review.comic.name,
      image: review.release?.coverImage ?? review.comic.image,
      // issues are not pages; only meaningful for the title-level review
      numberOfPages: review.release ? undefined : review.comic.numberOfIssues,
    },
    reviewRating: {
      "@type": "Rating",
      ratingValue: review.rating,
      bestRating: 5,
      worstRating: 1,
    },
    author: {
      "@type": "Person",
      name: review.user.username,
      image: review.user.photo,
    },
    reviewBody: review.description,
    datePublished: review.createdAt.toISOString(),
    dateModified: review.updatedAt.toISOString(),
    publisher: {
      "@type": "Organization",
      name: "HatComics", // Replace with your site name
    },
  };
}

export default async function ReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;
  console.log("Review ID:", resolvedParams.id); // Debug log

  const review = await getReviewData(resolvedParams.id);

  if (!review) {
    console.log("Review not found for ID:", resolvedParams.id); // Debug log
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
      {/* Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData),
        }}
      />

      {/* Client Component */}
      <ReviewPageClient initialReview={transformedReview} />
    </>
  );
}
