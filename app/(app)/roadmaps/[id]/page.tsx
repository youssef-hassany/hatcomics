import { getRoadmapShare, notFoundMetadata, shareMetadata } from "@/lib/share";
import { Metadata } from "next";
import React from "react";
import RoadmapPageClient from "@/components/roadmap/RoadmapPageClient";
import StatusScreen from "@/components/ui/StatusScreen";
import { ComicButton } from "@/components/ui/comic";
import { ArrowLeft, SearchX } from "lucide-react";
import { auth } from "@clerk/nextjs/server";
import { getRoadmapDetails } from "@/lib/roadmap-details";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbs, collectionPage, graph } from "@/lib/jsonld";
import type { RoadmapType } from "@/types/Roadmap";

type Props = {
  params: Promise<{ id: string }>;
};

// Generate dynamic metadata for SEO
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const share = await getRoadmapShare(id);
  return share ? shareMetadata(share) : notFoundMetadata("Roadmap");
}

const page = async ({ params }: Props) => {
  const { id } = await params;

  const { userId } = await auth();
  const roadmap = await getRoadmapDetails(id, userId);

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
          <ComicButton size="sm" href="/lists?tab=roadmaps" icon={<ArrowLeft className="h-5 w-5" />}>
            All roadmaps
          </ComicButton>
        }
      />
    );
  }

  const path = `/roadmaps/${roadmap.id}`;
  const structuredData = graph(
    collectionPage({
      path,
      name: roadmap.title,
      description: roadmap.description,
      image: roadmap.image,
      author: roadmap.creator,
      datePublished: roadmap.createdAt,
      dateModified: roadmap.updatedAt,
      ordered: true,
      entries: roadmap.entries.map((e) => ({ ...e, image: e.image ?? e.comic?.image })),
    }),
    breadcrumbs([
      { name: "HatComics", path: "/" },
      { name: "Roadmaps", path: "/lists?tab=roadmaps" },
      { name: roadmap.title, path },
    ]),
  );

  return (
    <>
      {/* Drafts stay out of search (shareMetadata marks them noindex) */}
      {roadmap.isPublic && <JsonLd data={structuredData} />}
      <RoadmapPageClient
        initialRoadmap={JSON.parse(JSON.stringify(roadmap)) as RoadmapType}
      />
    </>
  );
};

export default page;
