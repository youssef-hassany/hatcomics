"use client";

import React, { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/Textarea";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { ComicSelect, FormMessage } from "@/components/ui/comic";
import { useUpdateRelease } from "@/hooks/release/useUpdateRelease";
import { useDeleteRelease } from "@/hooks/release/useDeleteRelease";
import { RELEASE_TYPES, VOLUME_TYPES } from "@/lib/release";
import { uploadReleaseCover } from "@/hooks/release/uploadReleaseCover";
import ReleaseCoverField, { type CoverValue } from "./ReleaseCoverField";

/** The fields the edit form needs; dates may be ISO strings or null. */
export type EditableRelease = {
  id: string;
  releaseType: string;
  title: string;
  issueNumber: string | null;
  volumeNumber: string | null;
  releaseDate: string | null;
  coverImage: string | null;
  pageCount: number | null;
  description?: string | null;
  totalReviews: number;
};

interface Props {
  comicId: string;
  release: EditableRelease;
  /** After a successful edit (e.g. refresh a server-rendered page). */
  onSaved?: () => void;
  /** After a successful delete (e.g. close the panel or leave the page). */
  onDeleted?: () => void;
  /** Button shadow; "light" on dark panels. */
  shadow?: "light" | "orange";
  /** The comic's cover, for "Use the comic's cover". */
  comicImage?: string | null;
}

const toForm = (r: EditableRelease) => ({
  releaseType: r.releaseType,
  title: r.title,
  number: r.issueNumber ?? r.volumeNumber ?? "",
  releaseDate: r.releaseDate ? r.releaseDate.slice(0, 10) : "",
  pageCount: r.pageCount ? String(r.pageCount) : "",
  cover: { file: null, url: r.coverImage ?? "" } as CoverValue,
  description: r.description ?? "",
});

/** Edit and Delete for one release. Show it only to admins and owners. */
export default function ReleaseManageActions({
  comicId,
  release,
  onSaved,
  onDeleted,
  shadow = "light",
  comicImage,
}: Props) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [form, setForm] = useState(() => toForm(release));
  const update = useUpdateRelease();
  const remove = useDeleteRelease();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const isVolume = VOLUME_TYPES.includes(form.releaseType);

  const openEdit = () => {
    setForm(toForm(release)); // start from the latest saved values
    update.reset();
    setUploadError(null);
    setEditing(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);

    // A picked photo is uploaded first; its URL is saved with the release
    let coverImage = form.cover.url.trim() || undefined;
    if (form.cover.file) {
      setUploading(true);
      try {
        coverImage = await uploadReleaseCover(comicId, form.cover.file);
      } catch (error) {
        setUploadError((error as Error).message);
        return;
      } finally {
        setUploading(false);
      }
    }

    update.mutate(
      {
        comicId,
        releaseId: release.id,
        releaseType: form.releaseType,
        releaseTitle: form.title,
        issueNumber: !isVolume ? form.number.trim() || undefined : undefined,
        volumeNumber: isVolume ? form.number.trim() || undefined : undefined,
        releaseDate: form.releaseDate || undefined,
        pageCount: form.pageCount ? Number(form.pageCount) : undefined,
        coverImage,
        description: form.description.trim() || undefined,
      },
      {
        onSuccess: () => {
          setEditing(false);
          toast.success("Release updated");
          onSaved?.();
        },
      },
    );
  };

  const confirmDelete = () => {
    remove.mutate(
      { comicId, releaseId: release.id },
      {
        onSuccess: () => {
          setConfirming(false);
          toast.success("Release deleted");
          onDeleted?.();
        },
        onError: (error) => toast.error(error.message || "Couldn't delete the release."),
      },
    );
  };

  const reviews = release.totalReviews;

  return (
    <>
      <div className="flex flex-wrap gap-3">
        <Button type="button" variant="outline" shadow={shadow} onClick={openEdit} className="px-3 py-0.5 text-base">
          <Pencil className="h-4 w-4" aria-hidden="true" />
          Edit
        </Button>
        <Button
          type="button"
          variant="danger"
          shadow={shadow}
          onClick={() => setConfirming(true)}
          className="px-3 py-0.5 text-base"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Delete
        </Button>
      </div>

      {/* Rendered only when open to avoid a portal hydration mismatch */}
      {editing && (
        <Modal isOpen={editing} onClose={() => setEditing(false)} title="Edit release">
          <form onSubmit={save} className="space-y-5">
            <ComicSelect
              label="Type"
              value={form.releaseType}
              onChange={(e) => setForm({ ...form, releaseType: e.target.value })}
            >
              {RELEASE_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </ComicSelect>

            <Input
              label="Title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />

            <Input
              label={isVolume ? "Volume number" : "Issue number"}
              required={form.releaseType === "issue"}
              placeholder="e.g. 300, 1.1, 1A, Annual"
              value={form.number}
              onChange={(e) => setForm({ ...form, number: e.target.value })}
            />

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Release date"
                type="date"
                value={form.releaseDate}
                onChange={(e) => setForm({ ...form, releaseDate: e.target.value })}
              />
              <Input
                label="Page count"
                type="number"
                min={1}
                value={form.pageCount}
                onChange={(e) => setForm({ ...form, pageCount: e.target.value })}
              />
            </div>

            <ReleaseCoverField
              value={form.cover}
              onChange={(cover) => setForm({ ...form, cover })}
              comicImage={comicImage}
              disabled={uploading || update.isPending}
            />

            <Textarea
              label="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />

            {uploadError && <FormMessage tone="error">{uploadError}</FormMessage>}
            {update.error && <FormMessage tone="error">{update.error.message}</FormMessage>}

            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="secondary" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button type="submit" isLoading={uploading || update.isPending}>
                {uploading ? "Uploading cover…" : "Save changes"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {confirming && (
        <ConfirmModal
          isOpen={confirming}
          onClose={() => setConfirming(false)}
          onConfirm={confirmDelete}
          title="Delete this release?"
          description={
            <>
              <span dir="auto" className="font-bold">
                {release.title}
              </span>{" "}
              will be removed
              {reviews > 0
                ? ` with its ${reviews} review${reviews === 1 ? "" : "s"}`
                : ""}
              . Book club thoughts about it stay, without the release label. This can&apos;t be
              undone.
            </>
          }
          confirmLabel="Delete release"
          pendingLabel="Deleting…"
          isPending={remove.isPending}
        />
      )}
    </>
  );
}
