import ComicCardSkeleton from "@/components/comics/ComicCardSekelton";
import { comicGrid } from "@/components/comics/ComicCard";
import ReadlistHeader from "@/components/profile/ReadlistHeader";
import { HalftoneSection } from "@/components/ui/comic";

const ReadlistPageLoading = () => {
  return (
    <div className="min-h-screen bg-[#101014]">
      <ReadlistHeader />
      <HalftoneSection variant="ink" width="7xl" className="py-12">
        <div className={comicGrid}>
          {Array.from({ length: 10 }).map((_, index) => (
            <ComicCardSkeleton key={index} />
          ))}
        </div>
      </HalftoneSection>
    </div>
  );
};

export default ReadlistPageLoading;
