import React from "react";
import ConfirmModal from "../ui/ConfirmModal";
import { useDeleteRoadmap } from "@/hooks/roadmaps/useDeleteRoadmap";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  roadmapId: string;
}

const DeleteRoadmapModal = ({ isOpen, onClose, roadmapId }: Props) => {
  const router = useRouter();
  const { mutateAsync: deleteRoadmap, isPending: isDeleting } =
    useDeleteRoadmap();

  const handleDelete = async () => {
    try {
      await deleteRoadmap(roadmapId);
      toast.success("Roadmap deleted");
      router.replace("/lists?tab=roadmaps");
    } catch (error) {
      console.error(error);
      toast.error("Couldn't delete the roadmap. Try again.");
    }
  };

  return (
    <ConfirmModal
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={handleDelete}
      title="Delete roadmap?"
      description="This removes the roadmap for good, and you'll lose 10 points."
      confirmLabel="Delete roadmap"
      pendingLabel="Deleting…"
      isPending={isDeleting}
    />
  );
};

export default DeleteRoadmapModal;
