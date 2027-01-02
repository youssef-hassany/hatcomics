"use client";

import { useRef } from "react";
import { ImagePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/comic";

interface ImageFieldProps {
  /** Addresses of the images in the form, in order. */
  urls: string[];
  max: number;
  onAdd: (files: File[]) => void;
  onRemove: (url: string) => void;
  disabled?: boolean;
  /** Smaller pictures, for replies. */
  compact?: boolean;
  /** Goes across from the "Add images" button, e.g. the submit button. */
  children?: React.ReactNode;
}

/** The images of a thought or comment being written: previews, and a button to add more. */
export default function ImageField({ urls, max, onAdd, onRemove, disabled, compact, children }: ImageFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div>
      {urls.length > 0 && (
        <ul className={cn("mb-4 flex flex-wrap", compact ? "gap-3" : "gap-4")}>
          {urls.map((url, index) => (
            <li key={url} className="relative">
              <img
                src={url}
                alt={`Image ${index + 1}`}
                className={cn("border-[3px] border-black object-cover", compact ? "h-16 w-16" : "h-24 w-24")}
              />
              <button
                type="button"
                onClick={() => onRemove(url)}
                disabled={disabled}
                aria-label={`Remove image ${index + 1}`}
                className="absolute -right-2.5 -top-2.5 border-2 border-black bg-red-600 p-1 text-white shadow-[2px_2px_0_0_#000] focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300 disabled:opacity-50"
              >
                <X className="h-3.5 w-3.5" strokeWidth={3} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="secondary"
            onClick={() => inputRef.current?.click()}
            disabled={disabled || urls.length >= max}
            className="px-3 py-0.5 text-base"
          >
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            <span className={compact ? "sr-only lg:not-sr-only" : undefined}>Add images</span>
          </Button>
          <span className="text-sm font-medium text-zinc-400" aria-label={`${urls.length} of ${max} images`}>
            {urls.length}/{max}
          </span>
        </div>
        {children}
      </div>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/*"
        onChange={(e) => {
          onAdd(Array.from(e.target.files ?? []));
          e.target.value = ""; // so the same file can be picked again
        }}
        className="hidden"
        disabled={disabled}
      />
    </div>
  );
}
