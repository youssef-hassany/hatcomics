"use client";

import ComicReview from "@/components/reviews/ComicReview";
import ComicReviewSkeleton from "@/components/reviews/ComicReviewSkeleton";
import { useGetReview } from "@/hooks/reviews/useGetReview";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import { Review } from "@/types/Review";
import { ArrowLeft, SearchX } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CommentsSection } from "../comments";
import StatusScreen from "../ui/StatusScreen";
import {
  ComicButton,
  HalftoneSection,
  SectionHeading,
} from "@/components/ui/comic";

interface ReviewPageClientProps {
  initialReview?: Review;
}

export const BackToReviews = () => (
  <Link
    href="/reviews"
    className="mb-8 hidden items-center gap-1 text-base font-bold text-orange-500 md:inline-flex transition-colors hover:text-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300 motion-reduce:transition-none"
  >
    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
    All reviews
  </Link>
);

const ReviewPageClient = ({ initialReview }: ReviewPageClientProps) => {
  const router = useRouter();
  const { data: loggedInUser, isLoading: userLoading } = useGetLoggedInUser();
  const { data: loadedReview, isLoading: reviewLoading } = useGetReview(
    initialReview?.id as string
  );

  if (!initialReview) {
    return (
      <StatusScreen
        icon={<SearchX />}
        sticker="404!"
        stickerTone="yellow"
        title="Review not found"
        description="This review doesn't exist, or its author removed it."
        showSupport={false}
        actions={
          <ComicButton size="sm" href="/reviews" icon={<ArrowLeft className="h-5 w-5" />}>
            All reviews
          </ComicButton>
        }
      />
    );
  }

  const isLoading = userLoading || reviewLoading;

  return (
    <div className="min-h-screen bg-[#101014]">
      <HalftoneSection variant="ink" width="4xl" className="pb-14 pt-16 md:pt-10">
        <BackToReviews />

        <SectionHeading
          as="h1"
          size="md"
          tilt
          subtitle={`Full review by ${initialReview.user.fullname}`}
          className="mb-10"
        >
          <span dir="auto">{initialReview.comic.name}</span> review
        </SectionHeading>

        {isLoading ? (
          <ComicReviewSkeleton />
        ) : (
          <>
            <ComicReview
              review={loadedReview ? loadedReview : initialReview}
              isOwner={loggedInUser?.id === initialReview.user.id}
              showFullContent={true}
              onDeleteSuccess={() => router.push("/reviews")}
            />

            <div className="mt-16">
              <CommentsSection referenceId={initialReview.id} type="review" />
            </div>
          </>
        )}
      </HalftoneSection>
    </div>
  );
};

export default ReviewPageClient;
