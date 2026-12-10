import React from "react";
import { ImportedComic } from "@/types/Roadmap";
import { Input } from "../ui/Input";
import RichTextEditor from "../ui/RichTextEditor";
import ComicImportButtons from "./ComicImportButtons";

interface Props {
  title: string;
  image: string;
  onTitleChange: (title: string) => void;
  onImport: (comic: ImportedComic) => void;
  titleLabel: string;
  importLabel?: string;
  /** Pass both to show the rich-text description field (roadmaps). */
  description?: string;
  onDescriptionChange?: (value: string) => void;
}

/** Import buttons, cover preview, name and (optionally) description for a roadmap/list item. */
const ImportedItemFields = ({
  title,
  image,
  onTitleChange,
  onImport,
  titleLabel,
  importLabel,
  description,
  onDescriptionChange,
}: Props) => (
  <div className="space-y-8">
    <ComicImportButtons onSelect={onImport} label={importLabel} />

    <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
      {image && (
        <img
          src={image}
          alt={title ? `${title} cover` : "Selected cover"}
          className="w-36 shrink-0 -rotate-2 border-4 border-black shadow-[5px_5px_0_0_#ea580c] sm:w-44"
        />
      )}
      <div className="flex-1">
        <Input
          id="item-title"
          name="title"
          label={titleLabel}
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="Type a name, or import one above"
          required
        />
      </div>
    </div>

    {onDescriptionChange && (
      <div>
        <p className="mb-3 text-sm font-bold uppercase tracking-wider text-zinc-100">
          Description
        </p>
        <RichTextEditor value={description ?? ""} onChange={onDescriptionChange} />
      </div>
    )}
  </div>
);

export default ImportedItemFields;
