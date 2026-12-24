"use client";

import { useSaveReadingLink } from "@/hooks/comics/useReadingLinks";
import {
  READING_LINK_COLORS,
  READING_LINK_LANGUAGES,
  readingLinkSchema,
} from "@/lib/reading-links";
import type { ReadingLinkData } from "@/types/Comic";
import React, { useState } from "react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { Input } from "../ui/Input";
import { ComicSelect, display } from "@/components/ui/comic";

const colorOptions = Object.entries(READING_LINK_COLORS);
const languageOptions = Object.entries(READING_LINK_LANGUAGES);

interface Props {
  comicId: string;
  /** The link to edit. Leave it out to add a new one. */
  link?: ReadingLinkData;
  onSuccess: () => void;
  onCancel: () => void;
}

/** Adds a reading link to a comic, or edits an existing one. */
const ReadingLinkForm = ({ comicId, link, onSuccess, onCancel }: Props) => {
  const { mutate: save, isPending } = useSaveReadingLink(comicId, link?.id);

  const [formData, setFormData] = useState({
    url: link?.url ?? "",
    color: link?.color ?? "orange",
    language: link?.language ?? "ar",
    translatorName: link?.translatorName ?? "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const parsed = readingLinkSchema.safeParse(formData);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }

    save(parsed.data, {
      onSuccess: () => {
        toast.success(link ? "Reading link updated" : "Reading link added");
        onSuccess();
      },
      onError: (error) => toast.error(error.message),
    });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Input
        name="translatorName"
        label="Translator name"
        value={formData.translatorName}
        onChange={handleInputChange}
        placeholder="Who translated it?"
        required
      />

      <Input
        name="url"
        label="Reading link URL"
        value={formData.url}
        onChange={handleInputChange}
        placeholder="https://..."
        type="url"
        required
      />

      <ComicSelect
        name="language"
        label="Language"
        value={formData.language}
        onChange={handleSelectChange}
        required
      >
        {languageOptions.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </ComicSelect>

      {/* Colour of the link button on the comic page */}
      <fieldset>
        <legend className={`${display.className} mb-3 text-xl tracking-wide`}>
          Button colour <span className="text-orange-500" aria-hidden="true">*</span>
        </legend>
        <div className="grid grid-cols-5 gap-3">
          {colorOptions.map(([value, { label, fill }]) => {
            const selected = formData.color === value;
            return (
              <label
                key={value}
                className={`flex cursor-pointer flex-col items-center gap-2 border-2 p-2 transition-colors motion-reduce:transition-none has-[:focus-visible]:outline has-[:focus-visible]:outline-4 has-[:focus-visible]:outline-yellow-300 ${
                  selected
                    ? "border-black bg-yellow-300 text-black shadow-[3px_3px_0_0_#ea580c]"
                    : "border-zinc-700 text-zinc-300 hover:border-zinc-100"
                }`}
              >
                <input
                  type="radio"
                  name="color"
                  value={value}
                  checked={selected}
                  onChange={handleInputChange}
                  className="sr-only"
                />
                <span
                  className={`h-7 w-7 border-2 border-black ${fill}`}
                  aria-hidden="true"
                />
                <span className="text-sm font-semibold">{label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="flex gap-4 pt-2">
        <Button
          type="button"
          onClick={onCancel}
          variant="secondary"
          className="flex-1"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={
            !formData.url.trim() || !formData.translatorName.trim()
          }
          isLoading={isPending}
          className="flex-1"
        >
          {link ? "Save changes" : "Add link"}
        </Button>
      </div>
    </form>
  );
};

export default ReadingLinkForm;
