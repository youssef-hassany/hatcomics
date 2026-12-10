"use client";

import { CircleAlert, MoreHorizontal, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import DeleteReviewModal from "./DeleteReviewModal";
import { useState } from "react";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import { useBanUserStore } from "@/store/userBanStore";
import { useReportStore } from "@/store/reportStore";
import ComponentProtector from "../common/ComponentProtector";
import IconButton from "@/components/ui/IconButton";

interface ReviewActionsProps {
  reviewId: string;
  isOwner: boolean;
  onSuccess?: () => void;
  reviewOwnerId: string;
}

const ReviewActions = ({
  reviewId,
  isOwner,
  onSuccess,
  reviewOwnerId,
}: ReviewActionsProps) => {
  const { data: loggedInUser } = useGetLoggedInUser();
  const { setBanUserId } = useBanUserStore();
  const { setReferenceUrl } = useReportStore();

  const [showDeleteModal, setShowDeleteModal] = useState(false);

  return (
    <ComponentProtector>
      <div className="flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <IconButton label="Review actions" onClick={(e) => e.stopPropagation()}>
              <MoreHorizontal className="h-5 w-5" />
            </IconButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {isOwner && (
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  setShowDeleteModal(true);
                }}
                className="text-red-600"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </DropdownMenuItem>
            )}

            {(loggedInUser?.role === "owner" ||
              loggedInUser?.role === "admin") && (
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  setBanUserId(reviewOwnerId);
                }}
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
                  setReferenceUrl(`/reviews/${reviewId}`);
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

      <DeleteReviewModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        reviewId={reviewId}
        onSuccess={onSuccess}
      />
    </ComponentProtector>
  );
};

export default ReviewActions;
