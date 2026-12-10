"use client";

import { useState } from "react";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import { Comment as CommentType } from "@/types/Comment";
import { ChevronDown } from "lucide-react";
import Comment from "./Comment";
import { ContentType } from "@/types/Common";

interface RepliesListProps {
  referenceId: string;
  type: ContentType;
  replies: CommentType[];
  parentComment?: CommentType; // Add parent comment for context
}

const RepliesList = ({
  referenceId,
  type,
  replies,
  parentComment,
}: RepliesListProps) => {
  const { data: loggedInUser } = useGetLoggedInUser();

  const [visibleCount, setVisibleCount] = useState(5);

  const handleShowMore = () => {
    setVisibleCount((prev: number) => Math.min(prev + 5, replies?.length || 0));
  };

  const visibleReplies = replies?.slice(0, visibleCount) || null;
  const remainingCount = replies?.length - visibleCount || 0;

  return (
    <div className="space-y-2">
      {visibleReplies?.map((reply: CommentType) => (
        <Comment
          key={reply.id}
          comment={reply}
          isOwner={loggedInUser?.id === reply.userId}
          referenceId={referenceId}
          isReply
          parentComment={parentComment}
          type={type}
        />
      ))}

      {remainingCount > 0 && (
        <button
          type="button"
          onClick={handleShowMore}
          className="ml-4 mt-2 flex items-center gap-2 px-2 py-1 text-base font-bold text-orange-500 transition-colors hover:text-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300 motion-reduce:transition-none sm:ml-8"
        >
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
          Show more replies ({remainingCount})
        </button>
      )}
    </div>
  );
};

export default RepliesList;
