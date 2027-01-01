import { HalftoneSection, Skeleton } from "@/components/ui/comic";

const Loading = () => (
  <HalftoneSection variant="ink" width="5xl" className="min-h-screen pb-16 pt-16 md:pt-12">
    <Skeleton className="mb-10 h-20 w-72" />
    <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
      {[1, 2, 3, 4].map((i) => (
        <Skeleton key={i} className="h-28" />
      ))}
    </div>
    <div className="mt-10 grid gap-8 lg:grid-cols-2">
      <Skeleton className="h-80" />
      <Skeleton className="h-64" />
    </div>
  </HalftoneSection>
);

export default Loading;
