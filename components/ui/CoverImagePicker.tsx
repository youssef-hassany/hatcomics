import React, { useId } from "react";
import { ImageIcon, Upload, X } from "lucide-react";

interface Props {
  /** Preview URL (object URL or existing image), or null when empty. */
  preview: string | null;
  onSelect: (file: File) => void;
  onRemove: () => void;
  /** "portrait" for list covers (about 1:1.6), "wide" for roadmap banners (21:9). */
  shape?: "portrait" | "wide";
  label?: string;
}

/** Click-to-upload cover image with a preview and a remove button. */
const CoverImagePicker = ({
  preview,
  onSelect,
  onRemove,
  shape = "portrait",
  label = "Cover image",
}: Props) => {
  const id = useId();
  const frame =
    shape === "portrait"
      ? "aspect-[1/1.62] w-[220px] sm:w-[260px]"
      : "aspect-[21/9] w-full";

  return (
    <div>
      <p id={`${id}-label`} className="mb-2 text-sm font-bold uppercase tracking-wider text-zinc-100">
        {label}
      </p>

      {!preview ? (
        <label
          htmlFor={id}
          className={`${frame} flex cursor-pointer flex-col items-center justify-center border-4 border-dashed border-zinc-600 p-6 text-center transition-colors hover:border-yellow-300 focus-within:border-yellow-300 motion-reduce:transition-none`}
        >
          <Upload className="mb-3 h-10 w-10 text-zinc-400" aria-hidden="true" />
          <span className="font-bold text-zinc-100">Upload a cover</span>
          <span className="mt-1 text-sm text-zinc-400">
            Best at {shape === "portrait" ? "1:1.6 (portrait)" : "21:9 (wide)"}
          </span>
          <input
            id={id}
            type="file"
            accept="image/*"
            aria-labelledby={`${id}-label`}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onSelect(file);
              e.target.value = "";
            }}
            className="sr-only"
          />
        </label>
      ) : (
        <div className={`${frame} relative border-4 border-black bg-zinc-800 shadow-[5px_5px_0_0_#ea580c]`}>
          <img src={preview} alt="Cover preview" className="h-full w-full object-cover" />
          <button
            type="button"
            onClick={onRemove}
            aria-label="Remove cover image"
            className="absolute -right-3 -top-3 border-2 border-black bg-red-600 p-1 text-white shadow-[2px_2px_0_0_#000] focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300"
          >
            <X className="h-4 w-4" strokeWidth={3} />
          </button>
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 border-2 border-black bg-yellow-300 px-2 py-0.5 text-xs font-bold text-black">
            <ImageIcon className="h-3 w-3" aria-hidden="true" />
            Cover
          </span>
        </div>
      )}
    </div>
  );
};

export default CoverImagePicker;
