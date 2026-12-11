import { getRoadmapShare, notFoundMetadata, shareMetadata } from "@/lib/share";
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
  const share = await getRoadmapShare(id);
  return share ? shareMetadata(share) : notFoundMetadata("Roadmap");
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
