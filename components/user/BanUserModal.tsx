"use client";

import React from "react";
import { useBanUser } from "@/hooks/user/useBanUser";
import { useBanUserStore } from "@/store/userBanStore";
import ConfirmModal from "../ui/ConfirmModal";
import { toast } from "sonner";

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
      toast.error("Couldn't ban this user. Try again.");
    }
  };

  return (
    <ConfirmModal
      isOpen={!!banUserId}
      onClose={handleClose}
      onConfirm={handleBanUser}
      title="Ban this user?"
      description="They won't be able to use HatComics until an admin removes the ban."
      confirmLabel="Ban user"
      pendingLabel="Banning…"
      isPending={isLoading}
    />
  );
};
