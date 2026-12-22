import React from "react";
import { Modal } from "../ui/modal";
import { useGetUserDrafts } from "@/hooks/posts/useGetUserDrafts";
import Draft from "./Draft";
import DraftSkeleton from "./DraftSkeleton";
import { FormMessage } from "@/components/ui/comic";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSelectDraft: (title: string, content: string, postId: string) => void;
  onDeleted: (postId: string) => void;
}

const DraftsModal = ({ isOpen, onClose, onSelectDraft, onDeleted }: Props) => {
  const { data: drafts, isLoading, error } = useGetUserDrafts();

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Your drafts">
      <div className="flex max-h-[60vh] flex-col">
        {!isLoading && !error && (
          <p className="mb-4 text-base font-medium text-zinc-400">
            {drafts?.length
              ? `${drafts.length} draft${drafts.length > 1 ? "s" : ""}. Pick one to keep writing.`
              : "Nothing saved yet."}
          </p>
        )}

        <div className="-mx-1 flex-1 overflow-y-auto px-1 pb-2 scrollbar-orange">
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <DraftSkeleton key={i} />
              ))}
            </div>
          ) : error ? (
            <FormMessage tone="error">
              Couldn&apos;t load your drafts. Close this and try again.
            </FormMessage>
          ) : !drafts?.length ? (
            <p className="border-2 border-dashed border-zinc-700 p-6 text-center text-base text-zinc-400">
              Use <strong className="text-zinc-100">Save draft</strong> while
              writing and your drafts will show up here.
            </p>
          ) : (
            <ul className="space-y-4">
              {drafts.map((draft) => (
                <li key={draft.id}>
                  <Draft
                    content={draft.content}
                    updatedAt={draft.updatedAt}
                    title={draft.title}
                    onSelectDraft={onSelectDraft}
                    onDeleted={onDeleted}
                    id={draft.id}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default DraftsModal;
