import ComicContent from "@/components/comics/ComicContent";
import { prisma } from "@/lib/db";
import { Metadata } from "next";
import React from "react";
import ComicReviewForm from "@/components/reviews/ComicReviewForm";
import ComicReviewsList from "@/components/reviews/ComicReviewsList";
import { auth } from "@clerk/nextjs/server";
import ComicReleases from "@/components/release/ComicReleases";
import StatusScreen from "@/components/ui/StatusScreen";
import {
  ComicButton,
  HalftoneSection,
  SectionHeading,
} from "@/components/ui/comic";
import { BookX } from "lucide-react";

type Props = {
  params: Promise<{ id: string }>;
};

// Generate dynamic metadata for SEO
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;

  const comic = await prisma.comic.findFirst({
    where: { id },
  });

  if (!comic) {
    return {
      title: "Comic Not Found",
      description: "The requested Comic could not be found.",
    };
  }

  // Extract plain text from HTML content for description
  const plainTextContent = comic.description
    ? comic.description.replace(/<[^>]*>/g, "").slice(0, 160)
    : `See ${comic.name} at HatComics!`;

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://hat-comics.com";
  const comicUrl = `${baseUrl}/comics/${id}`;

  return {
    title: `${comic.name} | HatComics - Comic Reviews & Discussion`,
    description: plainTextContent,

    // Open Graph for social sharing
    openGraph: {
      title: comic.name,
      description: plainTextContent,
      url: comicUrl,
      siteName: "HatComics",
      type: "article",
      publishedTime: comic.createdAt.toISOString(),
      modifiedTime: comic.updatedAt?.toISOString(),
      authors: comic.authors,
      images: [
        {
          url: comic.image || `${baseUrl}/default-og-image.jpg`,
          width: 1200,
          height: 630,
          alt: comic.name,
        },
      ],
    },

    // Twitter Card
    twitter: {
      card: "summary_large_image",
      title: comic.name,
      description: plainTextContent,
      creator: comic.publisher,
      images: [comic.image || `${baseUrl}/default-og-image.jpg`],
    },

    // Additional SEO
    keywords: extractKeywords(comic.description || "", comic.name),
    alternates: {
      canonical: comicUrl,
    },

    // JSON-LD structured data
    other: {
      "article:publisher": comic.publisher,
      "article:published_time": comic.createdAt.toISOString(),
      "article:modified_time":
        comic.updatedAt?.toISOString() || comic.createdAt.toISOString(),
    },
  };
}

// Helper function to extract keywords
function extractKeywords(content: string, title: string): string {
  const text = `${title} ${content.replace(/<[^>]*>/g, "")}`;
  const words = text
    .toLowerCase()
    .split(/\W+/)
    .filter((word) => word.length > 3)
    .slice(0, 10);
  return [...new Set(words)].join(", ");
}

const page = async ({ params }: Props) => {
  const { id } = await params;

  const comic = await prisma.comic.findFirst({
    where: { id },
  });

  if (!comic) {
    return (
      <StatusScreen
        icon={<BookX />}
        sticker="404!"
        stickerTone="yellow"
        title="Comic not found"
        description="This comic doesn't exist, or it was removed from the collection."
        showSupport={false}
        actions={
          <ComicButton size="sm" href="/comics">
            Browse comics
          </ComicButton>
        }
      />
    );
  }

  const { userId } = await auth();
  const viewer = userId
    ? await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      })
    : null;
  const canManageReleases = viewer?.role == "admin" || viewer?.role == "owner";

  return (
    <>
      {/* @ts-expect-error: bla bla bla bla bla */}
      <ComicContent initialComic={comic} />

      <ComicReleases
        comicId={comic.id}
        canManage={canManageReleases}
        comicImage={comic.image}
      />

      <HalftoneSection variant="ink" width="5xl" className="py-14">
        <SectionHeading size="md" className="mb-8">
          Reviews
        </SectionHeading>
        <ComicReviewForm comicId={comic.id} />
        <div className="mt-10">
          <ComicReviewsList comicId={comic.id} />
        </div>
      </HalftoneSection>
    </>
  );
};

export default page;
