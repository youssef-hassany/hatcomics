"use client";

import { Comment as CommentType } from "@/types/Comment";
import { useDeleteComment } from "@/hooks/comments/useDeleteComment";
import { useUpdateComment } from "@/hooks/comments/useUpdateComment";
import { useCommentLike } from "@/hooks/comments/useCommentLike";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Heart,
  MoreHorizontal,
  Pencil,
  Trash2,
  X,
  Check,
  MessageCircle,
  Reply,
  CircleAlert,
} from "lucide-react";
import { useState } from "react";
import Avatar from "../ui/avatar";
import ComponentProtector from "../common/ComponentProtector";
import RepliesSection from "./RepliesSection";
import AttachmentsDisplay from "../common/AttachmentsDisplay";
import { getTimeAgo } from "@/lib/date";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import { useBanUserStore } from "@/store/userBanStore";
import { useReportStore } from "@/store/reportStore";
import { ContentType } from "@/types/Common";
import { Textarea } from "../ui/Textarea";
import IconButton from "../ui/IconButton";
import ReactionButton from "../ui/ReactionButton";
import LikersButton from "../common/LikersButton";

interface CommentProps {
  comment: CommentType;
  onDelete?: (commentId: string) => void;
  isOwner?: boolean;
  referenceId?: string;
  type: ContentType;
  isReply?: boolean;
  parentComment?: CommentType; // Add parent comment data for replies
}

const Comment = ({
  comment,
  onDelete,
  isOwner,
  referenceId,
  type,
  isReply = false,
  parentComment,
}: CommentProps) => {
  const { data: loggedInUser } = useGetLoggedInUser();
  const { setBanUserId } = useBanUserStore();
  const { setReferenceUrl } = useReportStore();

  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const [showReplyForm, setShowReplyForm] = useState(false);
  const deleteCommentMutation = useDeleteComment();
  const updateCommentMutation = useUpdateComment();
  const likeCommentMutation = useCommentLike();

  // Local state for optimistic updates
  const [isLiked, setIsLiked] = useState(comment.isLikedByCurrentUser || false);
  const [optimisticLikeCount, setOptimisticLikeCount] = useState(
    comment.likes?.length || 0
  );

  const handleLike = async () => {
    // Optimistic updates
    const wasLiked = isLiked;
    setIsLiked(!wasLiked);
    setOptimisticLikeCount((prev) => (wasLiked ? prev - 1 : prev + 1));

    try {
      await likeCommentMutation.mutateAsync({
        commentId: comment.id,
        isLiked: wasLiked, // Pass the original state
      });
    } catch (error) {
      // Revert optimistic updates on error
      setIsLiked(wasLiked);
      setOptimisticLikeCount((prev) => (wasLiked ? prev + 1 : prev - 1));
      console.error("Failed to toggle like:", error);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteCommentMutation.mutateAsync(comment.id);
      if (onDelete) {
        onDelete(comment.id);
      }
    } catch (error) {
      console.error("Failed to delete comment:", error);
    }
  };

  const handleEdit = () => {
    setIsEditing(true);
    setEditContent(comment.content);
  };

  const handleSave = async () => {
    if (!editContent.trim()) return;

    try {
      await updateCommentMutation.mutateAsync({
        commentId: comment.id,
        content: editContent.trim(),
      });
      setIsEditing(false);
    } catch (error) {
      console.error("Failed to update comment:", error);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditContent(comment.content);
  };

  const handleReplyClick = () => {
    setShowReplyForm(!showReplyForm);
  };

  const images = comment.attachments?.length
    ? comment.attachments
    : comment.attachment
      ? [comment.attachment]
      : [];

  const isStaff = loggedInUser?.role === "owner" || loggedInUser?.role === "admin";

  return (
    <div
      className={
        isReply
          ? "ml-4 border-l-4 border-orange-600 py-3 pl-4 sm:ml-8"
          : "border-[3px] border-zinc-700 bg-zinc-900 p-4 sm:p-5"
      }
    >
      {/* Reply context */}
      {isReply && parentComment && (
        <p className="mb-2 flex items-center gap-1.5 text-sm font-medium text-zinc-400">
          <Reply className="h-3.5 w-3.5 text-orange-500" aria-hidden="true" />
          Replying to
          <span className="font-bold text-orange-500">
            @{parentComment.user?.username || "user"}
          </span>
        </p>
      )}

      <div className="flex gap-3 sm:gap-4">
        <Avatar
          url={comment.user?.photo || "/placeholder-avatar.png"}
          username={comment.user?.username || "User"}
          badges={comment.user?.badges}
          className={isReply ? "h-8 w-8" : "h-10 w-10"}
        />

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
              <span className="font-bold text-zinc-100">
                {comment.user?.fullname || "Anonymous"}
              </span>
              <span className="text-sm text-zinc-500">
                @{comment.user?.username || "user"}
              </span>
              <span className="text-sm text-zinc-500">
                · {getTimeAgo(comment.createdAt)}
              </span>
            </div>

            {/* Actions menu */}
            <ComponentProtector>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <IconButton label="Comment actions" className="-mr-1.5 -mt-1 h-8 min-w-8 text-zinc-300">
                    <MoreHorizontal className="h-4 w-4" />
                  </IconButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {isOwner && !isEditing && (
                    <DropdownMenuItem onClick={handleEdit} className="cursor-pointer">
                      <Pencil className="h-4 w-4" />
                      Edit
                    </DropdownMenuItem>
                  )}

                  {isOwner && (
                    <DropdownMenuItem onClick={handleDelete} className="cursor-pointer text-red-600">
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </DropdownMenuItem>
                  )}

                  {isStaff && (
                    <DropdownMenuItem
                      onClick={() => setBanUserId(comment.userId)}
                      className="cursor-pointer text-red-600"
                    >
                      <CircleAlert className="h-4 w-4" />
                      Ban user
                    </DropdownMenuItem>
                  )}

                  {!isOwner && (
                    <DropdownMenuItem
                      onClick={(e) => {
                        e.stopPropagation();
                        setReferenceUrl(`/${type}/${referenceId}`);
                      }}
                      className="cursor-pointer"
                    >
                      <CircleAlert className="h-4 w-4" />
                      Report
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </ComponentProtector>
          </div>

          {/* Text, or the edit form */}
          {isEditing ? (
            <div className="space-y-3">
              <Textarea
                aria-label="Edit your comment"
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                placeholder="Edit your comment..."
                disabled={updateCommentMutation.isPending}
                minRows={2}
                className="min-h-[80px] text-base"
              />
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  onClick={handleSave}
                  disabled={!editContent.trim()}
                  isLoading={updateCommentMutation.isPending}
                  shadow="light"
                  className="px-3 py-0.5 text-base"
                >
                  {!updateCommentMutation.isPending && <Check className="h-4 w-4" aria-hidden="true" />}
                  {updateCommentMutation.isPending ? "Saving…" : "Save"}
                </Button>
                <Button
                  type="button"
                  onClick={handleCancel}
                  disabled={updateCommentMutation.isPending}
                  variant="secondary"
                  className="px-3 py-0.5 text-base"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <>
              <p
                dir="auto"
                className={`whitespace-pre-wrap leading-relaxed text-zinc-100 ${
                  isReply ? "text-base" : "text-lg"
                }`}
              >
                {comment.content}
              </p>

              <AttachmentsDisplay attachments={images} />
            </>
          )}

          {/* Like / reply */}
          <ComponentProtector>
            <div className="-ml-2 flex items-center gap-1 pt-1 text-zinc-300">
              <ReactionButton
                Icon={Heart}
                active={isLiked}
                count={optimisticLikeCount}
                label="Like comment"
                onClick={handleLike}
              />
              <LikersButton
                contentType="comment"
                contentId={comment.id}
                count={optimisticLikeCount}
              />

              {!isReply && (
                <button
                  type="button"
                  onClick={handleReplyClick}
                  aria-expanded={showReplyForm}
                  className="inline-flex cursor-pointer items-center gap-1.5 px-2 py-0.5 text-sm font-bold opacity-70 transition-colors hover:text-orange-500 hover:opacity-100 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300 motion-reduce:transition-none"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  {showReplyForm ? "Cancel reply" : "Reply"}
                  {comment?.replies?.length ? ` (${comment.replies.length})` : ""}
                </button>
              )}
            </div>
          </ComponentProtector>
        </div>
      </div>

      {referenceId && !isReply && (
        <RepliesSection
          commentId={comment.id}
          referenceId={referenceId}
          replies={comment.replies}
          showReplyForm={showReplyForm}
          type={type}
        />
      )}
    </div>
  );
};

export default Comment;
