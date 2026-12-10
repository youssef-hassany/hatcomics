"use client";

import { BanUserModal } from "@/components/user/BanUserModal";
import ComicReview from "@/components/reviews/ComicReview";
import ComicReviewSkeleton from "@/components/reviews/ComicReviewSkeleton";
import PageHeader from "@/components/ui/PageHeader";
import { ComicButton, EmptyState, HalftoneSection } from "@/components/ui/comic";
import { useGetAllReviews } from "@/hooks/reviews/useGetAllReview";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import { Star } from "lucide-react";
import React, { useEffect, useRef, useCallback } from "react";
import { CreateReportModal } from "@/components/reports/CreateReportModal";

const Page = () => {
  const { data, isLoading, isFetchingNextPage, fetchNextPage, hasNextPage } =
    useGetAllReviews();

  const { data: loggedInUser } = useGetLoggedInUser();

  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  // Flatten all reviews from all pages
  const allReviews = data?.pages.flatMap((page) => page.data) || [];

  // Intersection Observer callback
  const handleObserver = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const [target] = entries;
      if (target.isIntersecting && hasNextPage && !isFetchingNextPage) {
        fetchNextPage();
      }
    },
    [fetchNextPage, hasNextPage, isFetchingNextPage]
  );

  // Set up intersection observer
  useEffect(() => {
    if (!allReviews) return;

    const element = loadMoreRef.current;
    if (!element) return;

    observerRef.current = new IntersectionObserver(handleObserver, {
      threshold: 0.1,
    });

    observerRef.current.observe(element);

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [handleObserver]);

  return (
    <div className="min-h-screen bg-[#101014]">
      <PageHeader
        Icon={Star}
        title="Reviews"
        description="What the community thinks of the comics they've read, newest first."
      />

      <HalftoneSection variant="ink" width="4xl" className="py-12">
        {/* Initial loading skeleton */}
        {isLoading && (
          <div className="space-y-8">
            {[1, 2, 3].map((el) => (
              <ComicReviewSkeleton key={el} />
            ))}
          </div>
        )}

        {/* Reviews list */}
        {!isLoading && (
          <div className="space-y-8">
            {allReviews?.map((review) => (
              <ComicReview
                review={review}
                isOwner={loggedInUser?.id === review.user.id}
                key={review.id}
              />
            ))}
          </div>
        )}

        {/* Load more trigger */}
        {allReviews && hasNextPage && (
          <div ref={loadMoreRef} className="flex justify-center py-8">
            {isFetchingNextPage ? (
              <div className="w-full space-y-8">
                {[1, 2].map((skeleton) => (
                  <ComicReviewSkeleton key={skeleton} />
                ))}
              </div>
            ) : (
              <p className="text-base font-semibold text-zinc-400">
                Scroll to load more…
              </p>
            )}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && allReviews.length === 0 && (
          <EmptyState
            icon={<Star />}
            title="No reviews yet"
            description="Nobody has reviewed a comic yet. Open one you've read and be the first."
            action={
              <ComicButton size="sm" href="/comics">
                Browse comics
              </ComicButton>
            }
          />
        )}
      </HalftoneSection>

      <BanUserModal />
      <CreateReportModal />
    </div>
  );
};

export default Page;
