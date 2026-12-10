import {
  RoadmapPreviewSkeleton,
  roadmapGrid,
} from "@/components/roadmap/RoadmapPreviewSkeleton";
import MyRoadmapsHeader from "@/components/roadmap/MyRoadmapsHeader";
import { HalftoneSection } from "@/components/ui/comic";

const Loading = () => {
  return (
    <div className="min-h-screen bg-[#101014]">
      <MyRoadmapsHeader />
      <HalftoneSection variant="ink" width="6xl" className="py-12">
        <div className={roadmapGrid}>
          {[1, 2, 3, 4].map((post) => (
            <RoadmapPreviewSkeleton key={post} />
          ))}
        </div>
      </HalftoneSection>
    </div>
  );
};

export default Loading;
