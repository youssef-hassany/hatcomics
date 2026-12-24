"use client";

import React, { useState } from "react";
import { ExternalLink, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import ConfirmModal from "@/components/ui/ConfirmModal";
import IconButton from "@/components/ui/IconButton";
import { Modal } from "@/components/ui/modal";
import { display } from "@/components/ui/comic";
import { useDeleteReadingLink } from "@/hooks/comics/useReadingLinks";
import { READING_LINK_COLORS, isReadingLinkColor } from "@/lib/reading-links";
import type { ComicPreview, ReadingLinkData } from "@/types/Comic";
import PlainLinkForm from "./PlainLinkForm";
import ReadingLinkForm from "./ReadingLinkForm";

/** A full link, or one of the plain urls older comics keep instead. */
type Target = ReadingLinkData | string;

const nameOf = (target: Target) =>
  typeof target === "string" ? target : `${target.translatorName} (${target.language})`;

interface Props {
  comic: ComicPreview;
  /** Shows edit and delete next to each link. Admins and the owner only. */
  canManage: boolean;
}

/** Where to read a comic. Plain urls only show when it has no full links. */
const ReadingLinks = ({ comic, canManage }: Props) => {
  const [editing, setEditing] = useState<Target | null>(null);
  const [deleting, setDeleting] = useState<Target | null>(null);
  const { mutate: deleteLink, isPending: isDeleting } = useDeleteReadingLink(comic.id);

  const links = comic.readingLinksData ?? [];
  const plainLinks = links.length === 0 ? (comic.readingLinks ?? []) : [];

  const handleDelete = () => {
    if (!deleting) return;
    deleteLink(typeof deleting === "string" ? { url: deleting } : { id: deleting.id }, {
      onSuccess: () => toast.success("Reading link deleted"),
      onError: (error) => toast.error(error.message),
      onSettled: () => setDeleting(null),
    });
  };

  const controls = (target: Target) =>
    canManage && (
      <span className="flex shrink-0 text-zinc-100">
        <IconButton label={`Edit ${nameOf(target)}`} onClick={() => setEditing(target)}>
          <Pencil className="h-4 w-4" aria-hidden="true" />
        </IconButton>
        <IconButton label={`Delete ${nameOf(target)}`} onClick={() => setDeleting(target)}>
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </IconButton>
      </span>
    );

  const closeEdit = () => setEditing(null);

  return (
    <>
      {(links.length > 0 || plainLinks.length > 0) && (
        <div className="mt-8">
          <h3 className={`${display.className} mb-3 text-2xl tracking-wide text-zinc-100`}>
            Where to read
          </h3>

          {links.length > 0 ? (
            <ul className="flex flex-wrap gap-3">
              {links.map((link) => (
                <li key={link.id} className="flex items-center gap-1.5">
                  <a
                    target="_blank"
                    rel="noopener noreferrer"
                    href={link.url}
                    className={`inline-flex items-center gap-2 border-[3px] border-black px-3 py-1.5 text-base font-bold text-black shadow-[3px_3px_0_0_#f4f4f5] transition-transform hover:-translate-y-0.5 motion-reduce:transition-none focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300 ${
                      isReadingLinkColor(link.color) ? READING_LINK_COLORS[link.color].fill : "bg-zinc-300"
                    }`}
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    {nameOf(link)}
                  </a>
                  {controls(link)}
                </li>
              ))}
            </ul>
          ) : (
            <ul className="flex flex-col gap-3">
              {plainLinks.map((link, index) => (
                <li key={index} className="flex items-center gap-2">
                  <a
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-w-0 items-center gap-2 overflow-hidden break-all font-semibold text-orange-500 underline decoration-2 underline-offset-2 hover:text-yellow-300"
                    title={link}
                  >
                    <ExternalLink className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {link.length > 50 ? `${link.slice(0, 50)}...` : link}
                    </span>
                  </a>
                  {controls(link)}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {canManage && (
        <>
          <Modal isOpen={editing !== null} onClose={closeEdit} title="Edit reading link">
            {typeof editing === "string" ? (
              <PlainLinkForm
                key={editing}
                comicId={comic.id}
                link={editing}
                onSuccess={closeEdit}
                onCancel={closeEdit}
              />
            ) : (
              editing && (
                <ReadingLinkForm
                  key={editing.id}
                  comicId={comic.id}
                  link={editing}
                  onSuccess={closeEdit}
                  onCancel={closeEdit}
                />
              )
            )}
          </Modal>

          <ConfirmModal
            isOpen={deleting !== null}
            onClose={() => setDeleting(null)}
            onConfirm={handleDelete}
            title="Delete this link?"
            description={
              deleting && (
                <>
                  <span className="break-all font-bold text-zinc-100">{nameOf(deleting)}</span> will
                  be removed from {comic.name}. You can&apos;t undo this.
                </>
              )
            }
            confirmLabel="Delete link"
            pendingLabel="Deleting…"
            isPending={isDeleting}
          />
        </>
      )}
    </>
  );
};

export default ReadingLinks;
