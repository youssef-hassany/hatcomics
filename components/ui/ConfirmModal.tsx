"use client";

import React from "react";
import { Modal } from "./modal";
import { Button } from "./button";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  /** Say what happens and what is lost, e.g. "You will lose 2 points." */
  description: React.ReactNode;
  confirmLabel: string;
  isPending?: boolean;
  /** Shown on the confirm button while pending, e.g. "Deleting…". */
  pendingLabel?: string;
  /** "danger" for destructive actions (red), "primary" otherwise. */
  tone?: "danger" | "primary";
}

/** Yes/no confirmation dialog on the comic Modal, e.g. delete or ban. */
const ConfirmModal = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  isPending = false,
  pendingLabel,
  tone = "danger",
}: Props) => (
  <Modal isOpen={isOpen} onClose={onClose} title={title}>
    <div className="space-y-8">
      <div className="text-lg font-medium leading-snug text-zinc-200">{description}</div>
      <div className="flex flex-col-reverse gap-4 sm:flex-row sm:justify-end">
        <Button type="button" variant="secondary" onClick={onClose} disabled={isPending}>
          Cancel
        </Button>
        <Button
          type="button"
          variant={tone}
          onClick={onConfirm}
          isLoading={isPending}
          shadow="light"
        >
          {isPending && pendingLabel ? pendingLabel : confirmLabel}
        </Button>
      </div>
    </div>
  </Modal>
);

export default ConfirmModal;
