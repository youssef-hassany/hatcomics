import React from "react";
import { PenLine } from "lucide-react";
import FormPageLayout, { FormActions } from "@/components/ui/FormPageLayout";
import { Input } from "@/components/ui/Input";

interface Props {
  heading: string;
  description: string;
  /** Header button, e.g. Drafts or Cancel. */
  headerAction?: React.ReactNode;
  title: string;
  onTitleChange: (title: string) => void;
  /** Label for the editor area. */
  contentLabel?: string;
  /** Extra controls between the label and the editor (e.g. Blog/Thread switch). */
  contentControls?: React.ReactNode;
  /** The editor itself. */
  children: React.ReactNode;
  /** Save/publish buttons. */
  actions: React.ReactNode;
}

/** Shared page frame for writing and editing a post. */
const PostFormLayout = ({
  heading,
  description,
  headerAction,
  title,
  onTitleChange,
  contentLabel = "Content",
  contentControls,
  children,
  actions,
}: Props) => (
  <FormPageLayout
    Icon={PenLine}
    title={heading}
    description={description}
    headerAction={headerAction}
  >
    <div className="space-y-8">
      <Input
        id="post-title"
        label="Title"
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
        placeholder="Give your post a headline"
        required
        className="text-xl font-bold"
      />

      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-bold uppercase tracking-wider text-zinc-100">
            {contentLabel}
          </p>
          {contentControls}
        </div>
        {children}
      </div>

      <FormActions>{actions}</FormActions>
    </div>
  </FormPageLayout>
);

export default PostFormLayout;
