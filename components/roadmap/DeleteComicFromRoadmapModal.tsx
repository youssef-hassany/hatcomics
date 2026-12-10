import React from "react";
import ConfirmModal from "../ui/ConfirmModal";
import { toast } from "sonner";
import { useDeleteComicFromRoadmap } from "@/hooks/roadmaps/useDeleteComicFromRoadmap";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  roadmapId: string;
  entryId: string | null;
}

const DeleteComicFromRoadmapModal = ({
  isOpen,
  onClose,
  roadmapId,
  entryId,
}: Props) => {
  const { mutateAsync: removeComic, isPending: isDeleting } =
    useDeleteComicFromRoadmap();

  if (!entryId) return;

  const handleDelete = async () => {
    try {
      await removeComic({ roadmapId, entryId });
      toast.success("Comic removed");
      onClose();
    } catch (error) {
      console.error(error);
      toast.error("Couldn't remove the comic. Try again.");
    }
  };

  return (
    <ConfirmModal
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={handleDelete}
      title="Remove this comic?"
      description="It'll be taken off the roadmap. You can add it again later."
      confirmLabel="Remove comic"
      pendingLabel="Deleting…"
      isPending={isDeleting}
    />
  );
};

export default DeleteComicFromRoadmapModal;
