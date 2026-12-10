"use client";

import React, { useState } from "react";
import { Modal } from "../ui/modal";
import { Button } from "../ui/button";
import { Input } from "../ui/Input";
import { toast } from "sonner";
import { useReportStore } from "@/store/reportStore";
import { useCreateReport } from "@/hooks/reports/reports";

export const CreateReportModal: React.FC = () => {
  const { referenceUrl, setReferenceUrl } = useReportStore();
  const { mutateAsync, isPending: isLoading } = useCreateReport();
  const [description, setDescription] = useState("");

  const handleClose = () => {
    if (!isLoading) {
      setReferenceUrl(null);
    }
  };

  const handleCreateReport = async () => {
    if (!referenceUrl) return;

    try {
      await mutateAsync({ referenceUrl, description });
      setReferenceUrl(null);
      setDescription("");
      toast.success("Report sent. Thanks for flagging it.");
    } catch (error) {
      console.error("Failed to send report:", error);
      toast.error("Couldn't send the report. Try again.");
    }
  };

  return (
    <Modal isOpen={!!referenceUrl} onClose={handleClose} title="Report this">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleCreateReport();
        }}
        className="space-y-6"
      >
        <p className="text-base text-zinc-300">
          Tell the moderators what&apos;s wrong. They&apos;ll take a look.
        </p>
        <Input
          id="report-description"
          label="What's the problem? (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={isLoading}
          placeholder="e.g., spoilers without a warning, spam, abuse"
        />
        <div className="flex flex-col-reverse gap-4 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={handleClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" isLoading={isLoading}>
            Send report
          </Button>
        </div>
      </form>
    </Modal>
  );
};
