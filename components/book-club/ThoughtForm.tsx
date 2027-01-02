"use client";

import React, { useState } from "react";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { MAX_THOUGHT_IMAGES } from "@/constants/media";
import { useSaveThought } from "@/hooks/book-club/useSaveThought";
import { useImagePicker } from "@/hooks/common/useImagePicker";
import ImageField from "../common/ImageField";
import { Button } from "../ui/button";
import { Textarea } from "../ui/Textarea";
import Toggle from "../ui/toggle";
import { display } from "@/components/ui/comic";
import { useGetComicReleases } from "@/hooks/release/useGetComicReleases";
import type { ThoughtPreview } from "@/types/Post";
import ReleasePicker from "./ReleasePicker";

interface ThoughtFormProps {
  comicId: string;
  /** Cover for releases that have none of their own. */
  comicImage?: string | null;
  /** Release to start with, e.g. from a release's "Talk about it" button. */
  initialReleaseId?: string;
  /** The thought to edit; without it, the form posts a new one. */
  thought?: ThoughtPreview;
  /** Closes the form when editing, after saving or on cancel. */
  onClose?: () => void;
}

/** Writes a comic thought, or edits one. */
const ThoughtForm: React.FC<ThoughtFormProps> = ({
  comicId,
  comicImage,
  initialReleaseId,
  thought,
  onClose,
}) => {
  const [content, setContent] = useState(thought?.content ?? "");
  // Images the thought already has; new ones go after them
  const [kept, setKept] = useState(thought?.attachments ?? []);
  const picker = useImagePicker(MAX_THOUGHT_IMAGES - kept.length);
  const [hasSpoiler, setHasSpoiler] = useState(thought?.hasSpoiler ?? false);
  // Optional: the issue/volume this thought is about ("" = the comic in general)
  const [releaseId, setReleaseId] = useState(thought?.release?.id ?? initialReleaseId ?? "");
  const [uploadProgress, setUploadProgress] = useState(0);

  const { mutateAsync: saveThought, isPending } = useSaveThought(comicId, thought?.id);
  const { data: releases } = useGetComicReleases(comicId);

  const removeImage = (url: string) =>
    kept.includes(url) ? setKept(kept.filter((image) => image !== url)) : picker.remove(url);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadProgress(0);

    const formData = new FormData();
    formData.append("content", content);
    formData.append("hasSpoiler", hasSpoiler.toString());
    // The thought's own release is sent even if the list of releases didn't load
    if (releaseId && (releaseId === thought?.release?.id || releases?.some((r) => r.id === releaseId))) {
      formData.append("releaseId", releaseId);
    }
    kept.forEach((url) => formData.append("keep", url));
    picker.images.forEach(({ file }) => formData.append("images", file));

    try {
      await saveThought({ formData, onUploadProgress: setUploadProgress });
      toast.success(thought ? "Thought updated" : "Thought posted");

      setContent("");
      picker.clear();
      setHasSpoiler(false);
      setReleaseId("");
      onClose?.();
    } catch (error) {
      console.error(error);
      const reason = isAxiosError(error) && error.response?.status === 400 && error.response.data?.message;
      toast.error(
        reason || (thought ? "Couldn't save your changes. Try again." : "Couldn't post your thought. Try again."),
      );
    } finally {
      setUploadProgress(0);
    }
  };

  return (
    <form
      id="share-thought"
      onSubmit={handleSubmit}
      className="scroll-mt-24 space-y-5 border-4 border-zinc-100 bg-zinc-900 p-4 shadow-[6px_6px_0_0_#ea580c] sm:p-5"
    >
      <h2 className={`${display.className} text-3xl tracking-wide text-yellow-300`}>
        {thought ? "Edit your thought" : "Share a thought"}
      </h2>

      <Textarea
        aria-label="Your thought"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="What's on your mind? React to what you just read..."
        minRows={4}
        disabled={isPending}
        helperText={
          content.length > 1000
            ? `${content.length} characters. Long posts are great for detailed discussions!`
            : `${content.length} characters`
        }
      />

      {/* Which release (optional); only when the comic has releases */}
      {releases && releases.length > 0 && (
        <ReleasePicker
          releases={releases}
          value={releases.some((r) => r.id === releaseId) ? releaseId : ""}
          onChange={setReleaseId}
          fallbackCover={comicImage}
          disabled={isPending}
        />
      )}

      <ImageField
        urls={[...kept, ...picker.images.map(({ url }) => url)]}
        max={MAX_THOUGHT_IMAGES}
        onAdd={picker.add}
        onRemove={removeImage}
        disabled={isPending}
      />

      {/* Upload progress */}
      {isPending && uploadProgress > 0 && (
        <div>
          <div className="mb-2 flex items-center justify-between text-sm font-bold">
            <span className="text-zinc-300">Uploading…</span>
            <span className="text-yellow-300">{uploadProgress}%</span>
          </div>
          <div
            className="h-4 w-full overflow-hidden border-2 border-black bg-zinc-800"
            role="progressbar"
            aria-label="Upload progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={uploadProgress}
          >
            <div
              className="h-full bg-orange-500 transition-[width] duration-300 ease-out motion-reduce:transition-none"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Spoiler + submit */}
      <div className="flex flex-col gap-4 border-t-2 border-dashed border-zinc-700 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Toggle
            checked={hasSpoiler}
            onChange={setHasSpoiler}
            label="Contains spoilers"
            disabled={isPending}
          />
          {hasSpoiler && (
            <p className="mt-1 text-sm text-zinc-400">
              Readers will see a spoiler warning first.
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {onClose && (
            <Button type="button" variant="secondary" onClick={onClose} disabled={isPending}>
              Cancel
            </Button>
          )}
          <Button
            type="submit"
            disabled={!content.trim()}
            isLoading={isPending}
            shadow="light"
          >
            {thought
              ? isPending ? "Saving…" : "Save changes"
              : isPending ? "Posting…" : "Post thought"}
          </Button>
        </div>
      </div>
    </form>
  );
};

export default ThoughtForm;
