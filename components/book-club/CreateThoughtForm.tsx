"use client";

import React, { useState, useRef } from "react";
import { X, ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { useCreateThought } from "@/hooks/book-club/useCreateThought";
import { Button } from "../ui/button";
import { Textarea } from "../ui/Textarea";
import Toggle from "../ui/toggle";
import { display } from "@/components/ui/comic";
import { useGetComicReleases } from "@/hooks/release/useGetComicReleases";
import ReleasePicker from "./ReleasePicker";

interface CreateThoughtFormProps {
  comicId: string;
  /** Cover for releases that have none of their own. */
  comicImage?: string | null;
  /** Release to start with, e.g. from a release's "Talk about it" button. */
  initialReleaseId?: string;
}

const CreateThoughtForm: React.FC<CreateThoughtFormProps> = ({
  comicId,
  comicImage,
  initialReleaseId,
}) => {
  const [content, setContent] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [hasSpoiler, setHasSpoiler] = useState(false);
  // Optional: the issue/volume this thought is about ("" = the comic in general)
  const [releaseId, setReleaseId] = useState(initialReleaseId ?? "");
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    const remainingSlots = 4 - images.length;
    const newImages = files.slice(0, remainingSlots);
    setImages((prev) => [...prev, ...newImages]);
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const { mutateAsync: createThought, isPending } = useCreateThought(comicId);
  const { data: releases } = useGetComicReleases(comicId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadProgress(0);

    try {
      const formData = new FormData();
      formData.append("content", content);
      formData.append("hasSpoiler", hasSpoiler.toString());
      if (releaseId && releases?.some((r) => r.id === releaseId)) {
        formData.append("releaseId", releaseId);
      }

      images.forEach((file) => {
        formData.append("images", file);
      });

      await createThought({
        comicId,
        formData,
        onUploadProgress: (progress) => {
          setUploadProgress(progress);
        },
      });

      // Reset form
      setContent("");
      setImages([]);
      setHasSpoiler(false);
      setReleaseId("");
      setUploadProgress(0);

      toast.success("Thought posted");
    } catch (error) {
      console.error(error);
      setUploadProgress(0);
      toast.error("Couldn't post your thought. Try again.");
    }
  };

  const canAddMoreImages = images.length < 4;

  return (
    <form
      id="share-thought"
      onSubmit={handleSubmit}
      className="scroll-mt-24 space-y-5 border-4 border-zinc-100 bg-zinc-900 p-4 shadow-[6px_6px_0_0_#ea580c] sm:p-5"
    >
      <h2 className={`${display.className} text-3xl tracking-wide text-yellow-300`}>
        Share a thought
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

      {/* Images */}
      <div>
        {images.length > 0 && (
          <div className="mb-4 grid grid-cols-2 gap-4">
            {images.map((image, index) => (
              <div key={index} className="relative">
                <img
                  src={URL.createObjectURL(image)}
                  alt={`Upload ${index + 1}`}
                  className="h-24 w-full border-[3px] border-black object-cover lg:h-48"
                />
                <button
                  type="button"
                  onClick={() => removeImage(index)}
                  disabled={isPending}
                  aria-label={`Remove image ${index + 1}`}
                  className="absolute -right-3 -top-3 border-2 border-black bg-red-600 p-1 text-white shadow-[2px_2px_0_0_#000] focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300 disabled:opacity-50"
                >
                  <X className="h-4 w-4" strokeWidth={3} />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4">
          {canAddMoreImages && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => fileInputRef.current?.click()}
              disabled={isPending}
              className="px-3 py-0.5 text-base"
            >
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              Add images
            </Button>
          )}
          <span className="text-sm font-medium text-zinc-400">
            {images.length}/4 images
          </span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
          disabled={isPending}
        />
      </div>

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
        <Button
          type="submit"
          disabled={!content.trim()}
          isLoading={isPending}
          shadow="light"
        >
          {isPending ? "Posting…" : "Post thought"}
        </Button>
      </div>
    </form>
  );
};

export default CreateThoughtForm;
