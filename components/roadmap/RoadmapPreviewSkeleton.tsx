import { Skeleton } from "@/components/ui/comic";

/** Grid for roadmap preview cards (pages + skeletons). */
export const roadmapGrid = "grid gap-8 md:grid-cols-2";

/** Loading placeholder shaped like RoadmapPreviewCard. */
export function RoadmapPreviewSkeleton() {
  return (
    <div className="border-4 border-zinc-700 bg-zinc-900 shadow-[6px_6px_0_0_#3f3f46]">
      <Skeleton className="aspect-[21/9] w-full" />
      <div className="space-y-3 p-5">
        <Skeleton className="h-7 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <div className="flex items-center gap-2 pt-3">
          <Skeleton className="h-8 w-8 rounded-full" />
          <Skeleton className="h-4 w-28" />
        </div>
      </div>
    </div>
  );
}
