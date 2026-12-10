import React from "react";
import ConfirmModal from "../ui/ConfirmModal";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useDeleteList } from "@/hooks/lists/useDeleteList";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  listId: string;
}

const DeleteListModal = ({ isOpen, onClose, listId }: Props) => {
  const router = useRouter();
  const { mutateAsync: deleteList, isPending: isDeleting } = useDeleteList();

  const handleDelete = async () => {
    try {
      await deleteList(listId);
      toast.success("List deleted");
      router.replace("/lists");
    } catch (error) {
      console.error(error);
      toast.error("Couldn't delete the list. Try again.");
    }
  };

  return (
    <ConfirmModal
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={handleDelete}
      title="Delete list?"
      description="This removes the list and everything in it for good."
      confirmLabel="Delete list"
      pendingLabel="Deleting…"
      isPending={isDeleting}
    />
  );
};

export default DeleteListModal;
