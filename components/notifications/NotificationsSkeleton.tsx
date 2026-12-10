import { HalftoneSection, Skeleton } from "@/components/ui/comic";
import NotificationHeader from "./NotificationHeader";

export default function NotificationsSkeleton() {
  return (
    <div className="min-h-screen bg-[#101014]">
      <NotificationHeader />
      <HalftoneSection variant="ink" width="4xl" className="pb-16 pt-4">
        <div className="mb-8 flex flex-wrap gap-2">
          <Skeleton className="h-9 w-20" />
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-9 w-28" />
        </div>
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex gap-4 border-[3px] border-zinc-800 p-4">
              <Skeleton className="h-11 w-11 shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/4" />
              </div>
            </div>
          ))}
        </div>
      </HalftoneSection>
    </div>
  );
}
