import ListPreviewSkeleton from "@/components/lists/ListPreviewSkeleton";
import ListsHeader, { listsGrid } from "@/components/lists/ListsHeader";
import { HalftoneSection, Skeleton } from "@/components/ui/comic";

const Loading = () => {
  return (
    <div className="min-h-screen bg-[#101014]">
      <ListsHeader />
      <HalftoneSection variant="ink" width="7xl" className="py-12">
        <Skeleton className="mb-10 h-12 w-full max-w-xl" />
        <div className={listsGrid}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((skeleton) => (
            <ListPreviewSkeleton key={skeleton} />
          ))}
        </div>
      </HalftoneSection>
    </div>
  );
};

export default Loading;
