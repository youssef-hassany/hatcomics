"use client";

import React from "react";
import { useUnBanUser } from "@/hooks/user/useUnBanUser";
import { useBanUserStore } from "@/store/userBanStore";
import ConfirmModal from "../ui/ConfirmModal";
import { toast } from "sonner";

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
      toast.error("Couldn't remove the ban. Try again.");
    }
  };

  return (
    <ConfirmModal
      isOpen={!!unbanUserId}
      onClose={handleClose}
      onConfirm={handleUnBanUser}
      title="Remove the ban?"
      description="They'll get full access to HatComics again."
      confirmLabel="Remove ban"
      pendingLabel="Removing…"
      isPending={isLoading}
      tone="primary"
    />
  );
};
