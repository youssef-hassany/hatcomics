"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink, Flag, Trash2 } from "lucide-react";
import {
  useReports,
  useDeleteReport,
  useDeleteAllReports,
} from "@/hooks/reports/reports";
import PageHeader from "@/components/ui/PageHeader";
import ConfirmModal from "@/components/ui/ConfirmModal";
import IconButton from "@/components/ui/IconButton";
import { Button } from "@/components/ui/button";
import { getTimeAgo } from "@/lib/date";
import { EmptyState, HalftoneSection, Skeleton } from "@/components/ui/comic";

export default function ReportsList() {
  const { data: reports, isLoading } = useReports();
  const deleteReport = useDeleteReport();
  const deleteAllReports = useDeleteAllReports();

  // null = closed, "all" = delete everything, otherwise a report id.
  const [confirming, setConfirming] = useState<string | null>(null);

  const handleConfirm = () => {
    const onSettled = () => setConfirming(null);
    if (confirming === "all") deleteAllReports.mutate(undefined, { onSettled });
    else if (confirming) deleteReport.mutate(confirming, { onSettled });
  };

  return (
    <div className="min-h-screen bg-[#101014]">
      <PageHeader
        Icon={Flag}
        title="Reports"
        description="Content people have flagged. Open it, deal with it, then clear the report."
        width="4xl"
        action={
          reports && reports.length > 0 ? (
            <Button type="button" variant="danger" onClick={() => setConfirming("all")}>
              Clear all ({reports.length})
            </Button>
          ) : undefined
        }
      />

      <HalftoneSection variant="ink" width="4xl" className="pb-16 pt-6">
        {isLoading && (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        )}

        {!isLoading && (!reports || reports.length === 0) && (
          <EmptyState
            icon={<Flag />}
            title="No reports"
            description="Nothing has been flagged. Nice."
          />
        )}

        {!isLoading && reports && reports.length > 0 && (
          <ul className="space-y-4">
            {reports.map((report) => (
              <li
                key={report.id}
                className="flex items-start gap-4 border-[3px] border-zinc-100 bg-zinc-900 p-4 shadow-[4px_4px_0_0_#ea580c]"
              >
                <Flag className="mt-1 h-5 w-5 shrink-0 text-orange-500" aria-hidden="true" />
                <div className="min-w-0 flex-1 space-y-1">
                  <Link
                    href={report.referenceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex max-w-full items-center gap-1 font-bold text-orange-500 underline decoration-2 underline-offset-2 hover:text-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300"
                  >
                    <span className="truncate">{report.referenceUrl}</span>
                    <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="sr-only">(opens in a new tab)</span>
                  </Link>
                  <p dir="auto" className="text-base text-zinc-200">
                    {report.description || (
                      <span className="italic text-zinc-500">No reason given.</span>
                    )}
                  </p>
                  <p className="text-sm text-zinc-500">{getTimeAgo(report.createdAt)}</p>
                </div>
                <IconButton
                  label="Clear this report"
                  onClick={() => setConfirming(report.id)}
                  className="text-red-400 hover:text-red-300"
                >
                  <Trash2 className="h-5 w-5" />
                </IconButton>
              </li>
            ))}
          </ul>
        )}
      </HalftoneSection>

      <ConfirmModal
        isOpen={confirming !== null}
        onClose={() => setConfirming(null)}
        onConfirm={handleConfirm}
        title={confirming === "all" ? "Clear all reports?" : "Clear this report?"}
        description={
          confirming === "all"
            ? "Every report will be removed. The reported content stays up."
            : "The report will be removed. The reported content stays up."
        }
        confirmLabel={confirming === "all" ? "Clear all" : "Clear report"}
        pendingLabel="Clearing…"
        isPending={deleteReport.isPending || deleteAllReports.isPending}
      />
    </div>
  );
}
