"use client";

import {
  RoadmapPreviewSkeleton,
  roadmapGrid,
} from "@/components/roadmap/RoadmapPreviewSkeleton";
import MyRoadmapsHeader from "@/components/roadmap/MyRoadmapsHeader";
import {
  CaptionBox,
  ComicButton,
  EmptyState,
  HalftoneSection,
  display,
} from "@/components/ui/comic";
import { RoadmapPreviewCard } from "@/components/roadmap/RoadmapPreview";
import { Map, FileText, Globe } from "lucide-react";
import { useGetRoadmapDrafts } from "@/hooks/roadmaps/useGetRoadmapDrafts";
import { useMemo } from "react";

const PostsPage: React.FC = () => {
  const { data: roadmaps, isLoading } = useGetRoadmapDrafts();

  // Classify roadmaps into posted and drafts
  const { postedRoadmaps, draftRoadmaps } = useMemo(() => {
    if (!roadmaps) return { postedRoadmaps: [], draftRoadmaps: [] };

    const posted = roadmaps.filter((roadmap) => roadmap.isPublic);
    const drafts = roadmaps.filter((roadmap) => !roadmap.isPublic);

    return { postedRoadmaps: posted, draftRoadmaps: drafts };
  }, [roadmaps]);

  return (
    <div className="min-h-screen bg-[#101014]">
      <MyRoadmapsHeader />

      <HalftoneSection variant="ink" width="6xl" className="py-12">
        {isLoading ? (
          <div className={roadmapGrid}>
            {[1, 2, 3, 4].map((post) => (
              <RoadmapPreviewSkeleton key={post} />
            ))}
          </div>
        ) : roadmaps?.length === 0 ? (
          <EmptyState
            icon={<Map />}
            title="No roadmaps yet"
            description="Create your first roadmap. It stays a draft until you post it."
            action={
              <ComicButton size="sm" href="/roadmaps/create">
                Create a roadmap
              </ComicButton>
            }
          />
        ) : (
          <div className="space-y-16">
            <RoadmapGroup
              Icon={FileText}
              title="Drafts"
              count={draftRoadmaps.length}
              emptyText="No drafts. New roadmaps stay here until you post them."
            >
              {draftRoadmaps.map((roadmap) => (
                <RoadmapPreviewCard key={roadmap.id} roadmap={roadmap} isDraft={true} />
              ))}
            </RoadmapGroup>

            <RoadmapGroup
              Icon={Globe}
              title="Posted"
              count={postedRoadmaps.length}
              emptyText="Nothing posted yet. Post a draft to share it with everyone."
            >
              {postedRoadmaps.map((roadmap) => (
                <RoadmapPreviewCard key={roadmap.id} roadmap={roadmap} isDraft={false} />
              ))}
            </RoadmapGroup>
          </div>
        )}
      </HalftoneSection>
    </div>
  );
};

const RoadmapGroup = ({
  Icon,
  title,
  count,
  emptyText,
  children,
}: {
  Icon: typeof Map;
  title: string;
  count: number;
  emptyText: string;
  children: React.ReactNode;
}) => (
  <section>
    <h2 className={`${display.className} mb-6 flex items-center gap-3 text-4xl tracking-wide text-zinc-100`}>
      <Icon className="h-7 w-7 text-orange-500" aria-hidden="true" />
      {title}
      <span className="border-2 border-black bg-yellow-300 px-2 text-2xl text-black">{count}</span>
    </h2>
    {count > 0 ? (
      <div className={roadmapGrid}>{children}</div>
    ) : (
      <CaptionBox tone="white" className="w-fit">
        {emptyText}
      </CaptionBox>
    )}
  </section>
);

export default PostsPage;
