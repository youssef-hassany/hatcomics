"use client";

import { useGetComments } from "@/hooks/comments/useGetComments";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import { Comment as CommentType } from "@/types/Comment";
import Comment from "./Comment";
import CommentSkeleton from "./CommentSkeleton";
import { ContentType } from "@/types/Common";
import { CaptionBox, FormMessage } from "@/components/ui/comic";

interface CommentsListProps {
  referenceId: string;
  type: ContentType;
}

const CommentsList = ({ referenceId, type }: CommentsListProps) => {
  const {
    data: comments,
    isLoading,
    error,
  } = useGetComments(referenceId, type);
  const { data: loggedInUser } = useGetLoggedInUser();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <CommentSkeleton />
        <CommentSkeleton />
        <CommentSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <FormMessage tone="error">
        Couldn&apos;t load the comments. Refresh the page to try again.
      </FormMessage>
    );
  }

  if (!comments || comments.length === 0) {
    return (
      <CaptionBox tone="white" className="w-fit">
        No comments yet. Start the conversation about this {type}!
      </CaptionBox>
    );
  }

  return (
    <div className="space-y-5">
      {comments.map((comment: CommentType) => (
        <Comment
          key={comment.id}
          comment={comment}
          isOwner={loggedInUser?.id === comment.userId}
          referenceId={referenceId}
          type={type}
        />
      ))}
    </div>
  );
};

export default CommentsList;
