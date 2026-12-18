"use client";

import React, { useEffect, useId, useMemo, useState } from "react";
import { Plus, Upload, X } from "lucide-react";
import { uploadComicCover } from "@/hooks/comics/uploadComicCover";
import { CreateComicData } from "@/app/actions/actions";
import RichTextEditor from "../ui/RichTextEditor";
import { Input } from "../ui/Input";
import { Button } from "../ui/button";
import Toggle from "../ui/toggle";
import IconButton from "../ui/IconButton";
import { FormActions } from "../ui/FormPageLayout";
import { toast } from "sonner";

export type ComicFormValues = {
  name: string;
  description: string;
  image: string;
  publisher: string;
  authors: string[];
  numberOfIssues: number;
  isBeginnerFriendly: boolean;
  characters: string[];
  isOnGoing: boolean;
  isIndie: boolean;
  isGraphicNovel: boolean;
};

export const emptyComicForm: ComicFormValues = {
  name: "",
  description: "",
  image: "",
  publisher: "",
  authors: [""],
  numberOfIssues: 0,
  isBeginnerFriendly: false,
  characters: [""],
  isOnGoing: false,
  isIndie: false,
  isGraphicNovel: false,
};

type ArrayField = "authors" | "characters";

interface Props {
  /** Starting values. Remount (change `key`) to load a different comic. */
  initialValues: ComicFormValues;
  /** Save the cleaned data. Return an error message to show, or nothing on success. */
  onSave: (data: CreateComicData) => Promise<string | void>;
  submitLabel: string;
  pendingLabel: string;
  onCancel?: () => void;
}

const flags: { key: "isOnGoing" | "isBeginnerFriendly" | "isIndie" | "isGraphicNovel"; label: string }[] = [
  { key: "isOnGoing", label: "Ongoing" },
  { key: "isBeginnerFriendly", label: "Beginner friendly" },
  { key: "isIndie", label: "Indie" },
  { key: "isGraphicNovel", label: "Graphic novel" },
];

/** Shared fields + validation for adding and editing a library comic (admins). */
const ComicForm = ({ initialValues, onSave, submitLabel, pendingLabel, onCancel }: Props) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formFields, setFormFields] = useState<ComicFormValues>(initialValues);
  // A picked cover photo, uploaded on save. While one is picked the URL field
  // is hidden; removing the photo brings the URL (unchanged) back.
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputId = useId();

  // Preview the picked photo without uploading it yet
  const coverFileUrl = useMemo(() => (coverFile ? URL.createObjectURL(coverFile) : null), [coverFile]);
  useEffect(() => () => {
    if (coverFileUrl) URL.revokeObjectURL(coverFileUrl);
  }, [coverFileUrl]);
  const coverPreview = coverFileUrl ?? (formFields.image.trim() || null);

  const set = <K extends keyof ComicFormValues>(key: K, value: ComicFormValues[K]) =>
    setFormFields((prev) => ({ ...prev, [key]: value }));

  const setArrayItem = (field: ArrayField, index: number, value: string) =>
    set(field, formFields[field].map((item, i) => (i === index ? value : item)));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanedData: CreateComicData = {
      name: formFields.name,
      description: formFields.description || undefined,
      publisher: formFields.publisher,
      authors: formFields.authors.filter((author) => author.trim() !== ""),
      characters: formFields.characters.filter((char) => char.trim() !== ""),
      numberOfIssues: Number(formFields.numberOfIssues),
      image: formFields.image || undefined,
      isBeginnerFriendly: formFields.isBeginnerFriendly,
      isOnGoing: formFields.isOnGoing,
      isIndie: formFields.isIndie,
      isGraphicNovel: formFields.isGraphicNovel,
    };

    if (!cleanedData.name.trim() || !cleanedData.publisher.trim() || cleanedData.authors.length === 0) {
      toast.error("Fill in the name, publisher and at least one author.");
      return;
    }
    if (!(cleanedData.numberOfIssues > 0)) {
      toast.error("Number of issues must be at least 1.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (coverFile) {
        setIsUploading(true);
        try {
          cleanedData.image = await uploadComicCover(coverFile);
        } finally {
          setIsUploading(false);
        }
        // Keep the uploaded URL so a retry after a failed save doesn't upload again
        set("image", cleanedData.image);
        setCoverFile(null);
      }
      const error = await onSave(cleanedData);
      if (error) toast.error(error);
    } catch (err) {
      console.error("Error submitting comic:", err);
      toast.error((err as Error)?.message || "Something went wrong. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderArrayField = (field: ArrayField, label: string, placeholder: string, required: boolean) => (
    <fieldset>
      <legend className="mb-2 text-sm font-bold uppercase tracking-wider text-zinc-100">
        {label} {required && <span className="text-orange-500" aria-hidden="true">*</span>}
      </legend>
      <div className="space-y-2">
        {formFields[field].map((value, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className="flex-1">
              <Input
                aria-label={`${label} ${i + 1}`}
                value={value}
                onChange={(e) => setArrayItem(field, i, e.target.value)}
                placeholder={placeholder}
                disabled={isSubmitting}
              />
            </div>
            {formFields[field].length > 1 && (
              <IconButton
                label={`Remove ${label.toLowerCase()} ${i + 1}`}
                onClick={() => set(field, formFields[field].filter((_, j) => j !== i))}
                disabled={isSubmitting}
                className="text-red-400 hover:text-red-300"
              >
                <X className="h-5 w-5" />
              </IconButton>
            )}
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => set(field, [...formFields[field], ""])}
        disabled={isSubmitting}
        className="mt-2 inline-flex items-center gap-1 text-base font-bold text-orange-500 hover:text-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300 disabled:opacity-50"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Add {field === "authors" ? "author" : "character"}
      </button>
    </fieldset>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-7">
      <Input
        id="comic-name"
        label="Name"
        value={formFields.name}
        onChange={(e) => set("name", e.target.value)}
        required
        disabled={isSubmitting}
      />

      <div>
        <p className="mb-2 text-sm font-bold uppercase tracking-wider text-zinc-100">Description</p>
        <RichTextEditor value={formFields.description} onChange={(value) => set("description", value)} />
      </div>

      <fieldset disabled={isSubmitting}>
        <legend className="mb-2 text-sm font-bold uppercase tracking-wider text-zinc-100">Cover</legend>
        <div className="flex flex-col gap-4 sm:flex-row">
          {coverPreview ? (
            <img
              key={coverPreview}
              src={coverPreview}
              alt="Cover preview"
              className="aspect-[2/3] w-24 shrink-0 border-[3px] border-black bg-zinc-800 object-cover shadow-[4px_4px_0_0_#ea580c]"
              onError={(e) => {
                e.currentTarget.style.visibility = "hidden";
              }}
            />
          ) : (
            <label
              htmlFor={fileInputId}
              className="flex aspect-[2/3] w-24 shrink-0 cursor-pointer flex-col items-center justify-center border-4 border-dashed border-zinc-600 p-2 text-center text-xs font-bold text-zinc-300 transition-colors hover:border-yellow-300 motion-reduce:transition-none"
            >
              <Upload className="mb-1 h-6 w-6 text-zinc-400" aria-hidden="true" />
              No cover
            </label>
          )}

          <div className="min-w-0 flex-1 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <label
                htmlFor={fileInputId}
                className="inline-flex cursor-pointer items-center gap-2 border-[3px] border-black bg-white px-3 py-1 text-base font-bold text-black shadow-[3px_3px_0_0_#ea580c] hover:bg-yellow-300 focus-within:outline focus-within:outline-4 focus-within:outline-yellow-300"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                {coverFile ? "Choose another photo" : "Upload a photo"}
              </label>
              <input
                id={fileInputId}
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setCoverFile(file);
                  e.target.value = ""; // picking the same file again still fires
                }}
              />
              {coverFile && (
                <button
                  type="button"
                  onClick={() => setCoverFile(null)}
                  className="inline-flex items-center gap-1 text-base font-bold text-red-400 hover:text-red-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  Remove photo
                </button>
              )}
            </div>

            {coverFile ? (
              <p className="text-sm text-zinc-400">
                <span className="font-bold text-zinc-200">{coverFile.name}</span> will be uploaded
                when you save. Remove the photo to use an image URL instead.
              </p>
            ) : (
              <Input
                id="comic-image"
                label="Cover image URL"
                type="url"
                value={formFields.image}
                onChange={(e) => set("image", e.target.value)}
                placeholder="https://…"
              />
            )}
          </div>
        </div>
      </fieldset>

      <div className="grid gap-6 sm:grid-cols-2">
        <Input
          id="comic-publisher"
          label="Publisher"
          value={formFields.publisher}
          onChange={(e) => set("publisher", e.target.value)}
          required
          disabled={isSubmitting}
        />
        <Input
          id="comic-issues"
          label="Number of issues"
          type="number"
          min={1}
          value={formFields.numberOfIssues}
          onChange={(e) => set("numberOfIssues", Number(e.target.value))}
          required
          disabled={isSubmitting}
        />
      </div>

      {renderArrayField("authors", "Authors", "Author name", true)}

      <fieldset>
        <legend className="mb-3 text-sm font-bold uppercase tracking-wider text-zinc-100">Tags</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {flags.map(({ key, label }) => (
            <Toggle
              key={key}
              checked={formFields[key]}
              onChange={(checked) => set(key, checked)}
              label={label}
              disabled={isSubmitting}
            />
          ))}
        </div>
      </fieldset>

      {renderArrayField("characters", "Characters", "Character name", false)}

      <FormActions>
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" isLoading={isSubmitting} shadow="light">
          {isUploading ? "Uploading cover…" : isSubmitting ? pendingLabel : submitLabel}
        </Button>
      </FormActions>
    </form>
  );
};

export default ComicForm;
