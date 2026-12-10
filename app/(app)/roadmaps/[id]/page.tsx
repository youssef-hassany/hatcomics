import { prisma } from "@/lib/db";
import { Metadata } from "next";
import React from "react";
import RoadmapPageClient from "@/components/roadmap/RoadmapPageClient";
import StatusScreen from "@/components/ui/StatusScreen";
import { ComicButton } from "@/components/ui/comic";
import { ArrowLeft, SearchX } from "lucide-react";

type Props = {
  params: Promise<{ id: string }>;
};

// Generate dynamic metadata for SEO
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;

  const roadmap = await prisma.roadmap.findFirst({
    where: { id },
  });

  if (!roadmap) {
    return {
      title: "roadmap Not Found",
      description: "The requested roadmap could not be found.",
    };
  }

  // Extract plain text from HTML content for description
  const plainTextContent = roadmap.description
    ? roadmap.description.replace(/<[^>]*>/g, "").slice(0, 160)
    : `See '${roadmap.title}' Roadmap at HatComics!`;

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://hat-comics.com";
  const roadmapUrl = `${baseUrl}/roadmaps/${id}`;

  return {
    title: `${roadmap.title} | HatComics - Comic Reviews & Discussion`,
    description: plainTextContent,

    // Open Graph for social sharing
    openGraph: {
      title: roadmap.title,
      description: plainTextContent,
      url: roadmapUrl,
      siteName: "HatComics",
      type: "article",
      publishedTime: roadmap.createdAt.toISOString(),
      modifiedTime: roadmap.updatedAt?.toISOString(),
      images: [
        {
          url: roadmap.image || `${baseUrl}/default-og-image.jpg`,
          width: 1280,
          height: 720,
          alt: roadmap.title,
        },
      ],
    },

    // Twitter Card
    twitter: {
      card: "summary_large_image",
      title: roadmap.title,
      description: plainTextContent,
      images: [roadmap.image || `${baseUrl}/default-og-image.jpg`],
    },

    // Additional SEO
    keywords: extractKeywords(roadmap.description || "", roadmap.title),
    alternates: {
      canonical: roadmapUrl,
    },

    // JSON-LD structured data
    other: {
      "article:published_time": roadmap.createdAt.toISOString(),
      "article:modified_time":
        roadmap.updatedAt?.toISOString() || roadmap.createdAt.toISOString(),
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

  const roadmap = await prisma.roadmap.findFirst({
    where: { id },
  });

  if (!roadmap) {
    return (
      <StatusScreen
        icon={<SearchX />}
        sticker="404!"
        stickerTone="yellow"
        title="Roadmap not found"
        description="This roadmap doesn't exist, or its creator deleted it."
        showSupport={false}
        actions={
          <ComicButton size="sm" href="/roadmaps" icon={<ArrowLeft className="h-5 w-5" />}>
            All roadmaps
          </ComicButton>
        }
      />
    );
  }

  return (
    <>
      <RoadmapPageClient />
    </>
  );
};

export default page;
