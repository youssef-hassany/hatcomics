"use client";

import { ContentType } from "@/types/Common";
import { CreateReportModal } from "../reports/CreateReportModal";
import { BanUserModal } from "../user/BanUserModal";
import AddCommentForm from "./AddCommentForm";
import CommentsList from "./CommentsList";
import { display } from "@/components/ui/comic";

interface CommentsSectionProps {
  referenceId: string;
  type: ContentType;
}

const CommentsSection = ({ referenceId, type }: CommentsSectionProps) => {
  return (
    <section className="space-y-8" aria-labelledby="comments-heading">
      <h2
        id="comments-heading"
        className={`${display.className} text-4xl tracking-wide text-zinc-100`}
      >
        Comments
      </h2>

      <AddCommentForm referenceId={referenceId} type={type} />

      <CommentsList referenceId={referenceId} type={type} />

      <BanUserModal />
      <CreateReportModal />
    </section>
  );
};

export default CommentsSection;
