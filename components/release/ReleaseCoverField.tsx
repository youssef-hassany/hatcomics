"use client";

import { useEffect, useId, useMemo } from "react";
import { BookImage, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/Input";
import { display } from "@/components/ui/comic";

/** A picked file (uploaded on save) or an image URL; both empty = no cover. */
export type CoverValue = { file: File | null; url: string };

export const emptyCover: CoverValue = { file: null, url: "" };

type Props = {
  value: CoverValue;
  onChange: (value: CoverValue) => void;
  /** The comic's cover, for the "Use the comic's cover" button. */
  comicImage?: string | null;
  disabled?: boolean;
};

/**
 * Cover for the add/edit release forms: upload a photo, reuse the comic's
 * cover, or paste a URL. The photo is uploaded when the form is saved.
 */
export default function ReleaseCoverField({ value, onChange, comicImage, disabled }: Props) {
  const id = useId();

  // Preview the picked file without uploading it yet
  const fileUrl = useMemo(() => (value.file ? URL.createObjectURL(value.file) : null), [value.file]);
  useEffect(() => () => {
    if (fileUrl) URL.revokeObjectURL(fileUrl);
  }, [fileUrl]);

  const preview = fileUrl ?? (value.url.trim() || null);
  const usingComic = !value.file && !!comicImage && value.url.trim() === comicImage;

  return (
    <fieldset className="space-y-3" disabled={disabled}>
      <legend className={`${display.className} mb-2 text-xl tracking-wide`}>Cover</legend>

      <div className="flex flex-col gap-4 sm:flex-row">
        {/* Preview, or a click-to-upload box */}
        {preview ? (
          <div className="relative aspect-[2/3] w-32 shrink-0 border-4 border-black bg-zinc-800 shadow-[4px_4px_0_0_#ea580c]">
            <img src={preview} alt="Cover preview" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(emptyCover)}
              aria-label="Remove cover"
              className="absolute -right-3 -top-3 border-2 border-black bg-red-600 p-1 text-white shadow-[2px_2px_0_0_#000] focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300"
            >
              <X className="h-4 w-4" strokeWidth={3} />
            </button>
            {usingComic && (
              <span className="absolute bottom-1 left-1 border-2 border-black bg-yellow-300 px-1 text-xs font-bold text-black">
                Comic&apos;s cover
              </span>
            )}
          </div>
        ) : (
          <label
            htmlFor={`${id}-file`}
            className="flex aspect-[2/3] w-32 shrink-0 cursor-pointer flex-col items-center justify-center border-4 border-dashed border-zinc-600 p-3 text-center transition-colors hover:border-yellow-300 focus-within:border-yellow-300 motion-reduce:transition-none"
          >
            <Upload className="mb-2 h-7 w-7 text-zinc-400" aria-hidden="true" />
            <span className="text-sm font-bold text-zinc-100">Upload a photo</span>
          </label>
        )}

        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap gap-3">
            <label
              htmlFor={`${id}-file`}
              className="inline-flex cursor-pointer items-center gap-2 border-[3px] border-black bg-white px-3 py-1 text-base font-bold text-black shadow-[3px_3px_0_0_#ea580c] hover:bg-yellow-300 focus-within:outline focus-within:outline-4 focus-within:outline-yellow-300"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              {value.file ? "Choose another photo" : "Upload a photo"}
            </label>
            <input
              id={`${id}-file`}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onChange({ file, url: "" });
                e.target.value = ""; // picking the same file again still fires
              }}
            />
            {comicImage && (
              <Button
                type="button"
                variant="secondary"
                disabled={usingComic}
                onClick={() => onChange({ file: null, url: comicImage })}
                className="px-3 py-0.5 text-base"
              >
                <BookImage className="h-4 w-4" aria-hidden="true" />
                {usingComic ? "Using the comic's cover" : "Use the comic's cover"}
              </Button>
            )}
          </div>

          {value.file ? (
            <p className="text-sm text-zinc-400">
              <span className="font-bold text-zinc-200">{value.file.name}</span> will be uploaded
              when you save.
            </p>
          ) : (
            <Input
              label="Or paste an image URL"
              type="url"
              placeholder="https://..."
              value={value.url}
              onChange={(e) => onChange({ file: null, url: e.target.value })}
            />
          )}

          <p className="text-sm text-zinc-400">
            No cover? The comic&apos;s cover is shown instead, marked with the issue or volume
            number.
          </p>
        </div>
      </div>
    </fieldset>
  );
}
