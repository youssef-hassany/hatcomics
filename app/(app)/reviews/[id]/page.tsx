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
  const resolvedParams = await params;
  const review = await getReviewData(resolvedParams.id);

  if (!review) {
    return {
      title: "Review Not Found",
      description: "The review you are looking for does not exist.",
    };
  }

  // Release reviews are about a specific issue/volume, not the whole title
  const targetName = review.release
    ? `${review.comic.name} - ${review.release.title}`
    : review.comic.name;
  const targetImage = review.release?.coverImage ?? review.comic.image;

  const title = `${review.user.username}'s Review of ${targetName}`;
  const description = review.description
    ? `${review.description.slice(0, 155)}${
        review.description.length > 155 ? "..." : ""
      }`
    : `A ${review.rating}/5 star review of ${targetName} by ${review.user.username}`;

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://hat-comics.com";
  const reviewUrl = `${baseUrl}/reviews/${review.id}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      url: reviewUrl,
      siteName: "HatComics",
      publishedTime: review.createdAt.toISOString(),
      modifiedTime: review.updatedAt.toISOString(),
      authors: [review.user.username],
      images: [
        {
          url: targetImage || `${baseUrl}/default-og-image.jpg`,
          width: 1200,
          height: 630,
          alt: `${targetName} cover`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [targetImage || `${baseUrl}/default-og-image.jpg`],
    },
    alternates: {
      canonical: reviewUrl,
    },
    other: {
      "article:author": review.user.username,
      "article:published_time": review.createdAt.toISOString(),
      "article:modified_time": review.updatedAt.toISOString(),
    },
  };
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
