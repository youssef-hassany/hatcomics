"use client";

import React from "react";
import { useBanUser } from "@/hooks/user/useBanUser";
import { useBanUserStore } from "@/store/userBanStore";
import ConfirmModal from "../ui/ConfirmModal";
import { toast } from "sonner";

/** What a ban does, for the confirm dialogs. Keep in step with PATCH /api/user/management/[id]/ban. */
export const BAN_EFFECTS =
  "They won't be able to use HatComics until an admin removes the ban. Their posts, comic thoughts, reviews, roadmaps and comments are deleted for good and their points go back to 0.";

export const BanUserModal: React.FC = () => {
  const { banUserId, setBanUserId } = useBanUserStore();
  const { mutateAsync, isPending: isLoading } = useBanUser();

  const handleClose = () => {
    if (!isLoading) {
      setBanUserId(null);
    }
  };

  const handleBanUser = async () => {
    if (!banUserId) return;

    try {
      await mutateAsync(banUserId);
      setBanUserId(null);
      toast.success("User banned");
    } catch (error) {
      console.error("Failed to ban user:", error);
      toast.error(error instanceof Error ? error.message : "Couldn't ban this user. Try again.");
    }
  };

  return (
    <ConfirmModal
      isOpen={!!banUserId}
      onClose={handleClose}
      onConfirm={handleBanUser}
      title="Ban this user?"
      description={BAN_EFFECTS}
      confirmLabel="Ban user"
      pendingLabel="Banning…"
      isPending={isLoading}
    />
  );
};
