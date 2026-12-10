import React from "react";
import ConfirmModal from "../ui/ConfirmModal";
import { toast } from "sonner";
import { useDeleteItemFromList } from "@/hooks/lists/useDeleteItemFromList";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  listId: string;
  entryId: string | null;
}

const DeleteItemFromListModal = ({
  isOpen,
  onClose,
  listId,
  entryId,
}: Props) => {
  const { mutateAsync: removeComic, isPending: isDeleting } =
    useDeleteItemFromList();

  if (!entryId) return;

  const handleDelete = async () => {
    try {
      await removeComic({ listId, entryId });
      toast.success("Item removed");
      onClose();
    } catch (error) {
      console.error(error);
      toast.error("Couldn't remove the item. Try again.");
    }
  };

  return (
    <ConfirmModal
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={handleDelete}
      title="Remove this item?"
      description="It'll be taken off the list. You can add it again later."
      confirmLabel="Remove item"
      pendingLabel="Deleting…"
      isPending={isDeleting}
    />
  );
};

export default DeleteItemFromListModal;
