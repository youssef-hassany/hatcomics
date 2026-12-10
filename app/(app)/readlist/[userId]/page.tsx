"use client";

import { Library, RefreshCw } from "lucide-react";
import { useParams } from "next/navigation";
import ComicCard, { comicGrid } from "@/components/comics/ComicCard";
import ComicCardSkeleton from "@/components/comics/ComicCardSekelton";
import ReadlistHeader from "@/components/profile/ReadlistHeader";
import { useGetReadlist } from "@/hooks/readlist/useGetReadList";
import {
  ComicButton,
  EmptyState,
  FormMessage,
  HalftoneSection,
} from "@/components/ui/comic";

const ReadlistPage = () => {
  const params = useParams();
  const userId = params.userId as string;

  const {
    data: comicsList,
    isLoading,
    error,
    refetch,
    isRefetching,
  } = useGetReadlist(userId);

  return (
    <div className="min-h-screen bg-[#101014]">
      <ReadlistHeader count={isLoading || error ? undefined : comicsList?.length ?? 0} />

      <HalftoneSection variant="ink" width="7xl" className="py-12">
        {isLoading ? (
          <div className={comicGrid}>
            {Array.from({ length: 10 }).map((_, index) => (
              <ComicCardSkeleton key={index} />
            ))}
          </div>
        ) : error ? (
          <div className="flex flex-col items-start gap-5">
            <FormMessage tone="error">
              Couldn&apos;t load this readlist. Try again in a moment.
            </FormMessage>
            <ComicButton
              size="sm"
              onClick={() => refetch()}
              disabled={isRefetching}
              shadow="light"
              icon={<RefreshCw className={`h-5 w-5 ${isRefetching ? "animate-spin" : ""}`} />}
            >
              {isRefetching ? "Retrying…" : "Try again"}
            </ComicButton>
          </div>
        ) : comicsList?.length === 0 ? (
          <EmptyState
            icon={<Library />}
            title="Nothing here yet"
            description="Comics added to this readlist will show up here."
            action={
              <ComicButton size="sm" href="/comics">
                Browse comics
              </ComicButton>
            }
          />
        ) : (
          <div className={comicGrid}>
            {comicsList?.map((comic) => (
              <ComicCard comic={comic.comic} key={comic.id} />
            ))}
          </div>
        )}
      </HalftoneSection>
    </div>
  );
};

export default ReadlistPage;
