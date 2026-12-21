import { useGetReadlist } from "@/hooks/readlist/useGetReadList";
import React from "react";
import ComicCard from "../comics/ComicCard";
import ComicCardSkeleton from "../comics/ComicCardSekelton";
import { ArrowRight, Library } from "lucide-react";
import { ComicButton, EmptyState } from "@/components/ui/comic";

interface Props {
  userId: string;
}

const PREVIEW_COUNT = 5;

/** First few comics of a user's readlist, with a link to the full list. */
const UserReadList = ({ userId }: Props) => {
  const { data, isPending } = useGetReadlist(userId);
  const comics = data?.slice(0, PREVIEW_COUNT);

  if (!isPending && !data?.length) {
    return (
      <EmptyState
        icon={<Library />}
        title="Readlist is empty"
        description="Comics added to the readlist will show up here."
      />
    );
  }

  return (
    <div>
      <div className="-mx-6 flex gap-4 overflow-x-auto px-6 pb-5 pt-1 scrollbar-orange sm:gap-6">
        {isPending
          ? [...Array(4)].map((_, i) => (
              <div key={i} className="w-[min(11rem,calc((100vw-4.5rem)/2.4))] shrink-0 sm:w-52">
                <ComicCardSkeleton />
              </div>
            ))
          : comics?.map((comic) => (
              <div key={comic.id} className="w-[min(11rem,calc((100vw-4.5rem)/2.4))] shrink-0 sm:w-52">
                <ComicCard comic={comic.comic} />
              </div>
            ))}
      </div>

      {data && data.length > PREVIEW_COUNT && (
        <div className="mt-6">
          <ComicButton
            href={`/readlist/${userId}`}
            size="sm"
            variant="yellow"
            shadow="orange"
            icon={<ArrowRight className="h-5 w-5" />}
          >
            See all {data.length} comics
          </ComicButton>
        </div>
      )}
    </div>
  );
};

export default UserReadList;
