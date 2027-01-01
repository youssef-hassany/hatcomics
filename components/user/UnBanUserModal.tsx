"use client";

import React from "react";
import { useUnBanUser } from "@/hooks/user/useUnBanUser";
import { useBanUserStore } from "@/store/userBanStore";
import ConfirmModal from "../ui/ConfirmModal";
import { toast } from "sonner";

/** What removing a ban does, for the confirm dialogs. */
export const UNBAN_EFFECTS =
  "They'll be able to use HatComics again. What the ban deleted, and their old points, don't come back.";

export const UnBanUserModal: React.FC = () => {
  const { unbanUserId, setUnbanUserId } = useBanUserStore();
  const { mutateAsync, isPending: isLoading } = useUnBanUser();

  const handleClose = () => {
    if (!isLoading) {
      setUnbanUserId(null);
    }
  };

  const handleUnBanUser = async () => {
    if (!unbanUserId) return;

    try {
      await mutateAsync(unbanUserId);
      setUnbanUserId(null);
      toast.success("Ban removed");
    } catch (error) {
      console.error("Failed to remove ban from user:", error);
      toast.error(error instanceof Error ? error.message : "Couldn't remove the ban. Try again.");
    }
  };

  return (
    <ConfirmModal
      isOpen={!!unbanUserId}
      onClose={handleClose}
      onConfirm={handleUnBanUser}
      title="Remove the ban?"
      description={UNBAN_EFFECTS}
      confirmLabel="Remove ban"
      pendingLabel="Removing…"
      isPending={isLoading}
      tone="primary"
    />
  );
};
