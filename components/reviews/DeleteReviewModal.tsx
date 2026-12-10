"use client";

import ConfirmModal from "@/components/ui/ConfirmModal";
import { useDeleteReview } from "@/hooks/reviews/useDeleteReview";

interface DeleteReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  reviewId: string;
  onSuccess?: () => void;
}

const DeleteReviewModal = ({
  isOpen,
  onClose,
  reviewId,
  onSuccess,
}: DeleteReviewModalProps) => {
  const { mutateAsync: deleteReview, isPending: isDeleting } =
    useDeleteReview();

  const handleDelete = async () => {
    try {
      await deleteReview(reviewId);
      onClose();
      onSuccess?.();
    } catch (error) {
      console.error("Error deleting review:", error);
    }
  };

  return (
    <ConfirmModal
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={handleDelete}
      title="Delete review?"
      description="This removes the review for good, and you'll lose 2 points."
      confirmLabel="Delete review"
      pendingLabel="Deleting…"
      isPending={isDeleting}
    />
  );
};

export default DeleteReviewModal;
