import ComicReviewSkeleton from "@/components/reviews/ComicReviewSkeleton";
import PageHeader from "@/components/ui/PageHeader";
import { HalftoneSection } from "@/components/ui/comic";
import { Star } from "lucide-react";
import React from "react";

const Loading = () => {
  return (
    <div className="min-h-screen bg-[#101014]">
      <PageHeader
        Icon={Star}
        title="Reviews"
        description="What the community thinks of the comics they've read, newest first."
      />
      <HalftoneSection variant="ink" width="4xl" className="py-12">
        <div className="space-y-8">
          {[1, 2, 3].map((el) => (
            <ComicReviewSkeleton key={el} />
          ))}
        </div>
      </HalftoneSection>
    </div>
  );
};

export default Loading;
