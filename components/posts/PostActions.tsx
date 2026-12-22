"use client";

import { MoreHorizontal, Edit, Trash2, CircleAlert } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import ConfirmModal from "@/components/ui/ConfirmModal";
import IconButton from "@/components/ui/IconButton";
import { useDeletePost } from "@/hooks/posts/useDeletePost";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import { useBanUserStore } from "@/store/userBanStore";
import { useReportStore } from "@/store/reportStore";
import ComponentProtector from "../common/ComponentProtector";

interface PostActionsProps {
  postId: string;
  onEdit: () => void;
  isOwner: boolean;
  showEdit?: boolean;
  postOwnerId: string;
  isDraft?: boolean;
}

const PostActions = ({
  postId,
  onEdit,
  isOwner,
  showEdit = true,
  postOwnerId,
  isDraft = false,
}: PostActionsProps) => {
  const { data: loggedInUser } = useGetLoggedInUser();
  const { setBanUserId } = useBanUserStore();
  const { setReferenceUrl } = useReportStore();

  const { mutateAsync: deletePost, isPending: isDeleting } = useDeletePost();
  const router = useRouter();
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const handleDelete = async () => {
    try {
      await deletePost({ postId, isDraft });
      setShowDeleteModal(false);
      router.push("/posts");
    } catch (error) {
      console.error("Error deleting post:", error);
    }
  };

  return (
    <ComponentProtector>
      <div className="flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <IconButton label="Post actions">
              <MoreHorizontal className="h-5 w-5" />
            </IconButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {showEdit && (
              <DropdownMenuItem onClick={onEdit}>
                <Edit className="h-4 w-4" />
                Edit
              </DropdownMenuItem>
            )}
            {isOwner && (
              <DropdownMenuItem
                onClick={() => setShowDeleteModal(true)}
                className="text-red-600"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </DropdownMenuItem>
            )}

            {(loggedInUser?.role === "owner" ||
              loggedInUser?.role === "admin") && (
              <DropdownMenuItem
                onClick={() => setBanUserId(postOwnerId)}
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
                  setReferenceUrl(`/posts/${postId}`);
                }}
                className="cursor-pointer"
              >
                <CircleAlert className="h-4 w-4" />
                Report
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <ConfirmModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
        title={isDraft ? "Delete draft?" : "Delete post?"}
        description={
          isDraft
            ? "This removes the draft for good."
            : "This removes the post for good, and you'll lose 5 points."
        }
        confirmLabel={isDraft ? "Delete draft" : "Delete post"}
        pendingLabel="Deleting…"
        isPending={isDeleting}
      />
    </ComponentProtector>
  );
};

export default PostActions;
