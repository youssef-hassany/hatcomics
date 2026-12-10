"use client";

import { useAddReadingLink } from "@/hooks/comics/useAddReadingLink";
import React, { useState } from "react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { Input } from "../ui/Input";
import { ComicSelect, display } from "@/components/ui/comic";

const colorOptions = [
  { value: "orange", label: "Orange", bgColor: "bg-orange-500" },
  { value: "yellow", label: "Yellow", bgColor: "bg-yellow-300" },
  { value: "rose", label: "Rose", bgColor: "bg-rose-400" },
  { value: "cyan", label: "Cyan", bgColor: "bg-cyan-300" },
  { value: "blue", label: "Blue", bgColor: "bg-blue-400" },
  { value: "white", label: "White", bgColor: "bg-white" },
  { value: "green", label: "Green", bgColor: "bg-green-400" },
  { value: "purple", label: "Purple", bgColor: "bg-purple-400" },
  { value: "red", label: "Red", bgColor: "bg-red-500" },
  { value: "lime", label: "Lime", bgColor: "bg-lime-300" },
];

const languageOptions = [
  { value: "en", label: "English" },
  { value: "ar", label: "Arabic" },
];

const AddReadingLinkForm = ({
  comicId,
  onSuccess,
  onCancel,
}: {
  comicId: string;
  onSuccess: () => void;
  onCancel: () => void;
}) => {
  const { mutateAsync: addLink, isPending } = useAddReadingLink(comicId);

  const [formData, setFormData] = useState({
    readingLink: "",
    color: "orange",
    language: "ar",
    translatorName: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.readingLink.trim() || !formData.translatorName.trim()) {
      toast.error("Add the translator name and the link before saving.");
      return;
    }

    try {
      await addLink({
        comicId,
        url: formData.readingLink,
        translatorName: formData.translatorName,
        language: formData.language,
        color: formData.color,
      });
      toast.success("Reading link added");
      onSuccess();
    } catch (error) {
      toast.error("Couldn't add the link. Try again.");
      console.error(error);
    }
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
        name="readingLink"
        label="Reading link URL"
        value={formData.readingLink}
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
        {languageOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </ComicSelect>

      {/* Colour of the link button on the comic page */}
      <fieldset>
        <legend className={`${display.className} mb-3 text-xl tracking-wide`}>
          Button colour <span className="text-orange-500" aria-hidden="true">*</span>
        </legend>
        <div className="grid grid-cols-5 gap-3">
          {colorOptions.map((option) => {
            const selected = formData.color === option.value;
            return (
              <label
                key={option.value}
                className={`flex cursor-pointer flex-col items-center gap-2 border-2 p-2 transition-colors motion-reduce:transition-none has-[:focus-visible]:outline has-[:focus-visible]:outline-4 has-[:focus-visible]:outline-yellow-300 ${
                  selected
                    ? "border-black bg-yellow-300 text-black shadow-[3px_3px_0_0_#ea580c]"
                    : "border-zinc-700 text-zinc-300 hover:border-zinc-100"
                }`}
              >
                <input
                  type="radio"
                  name="color"
                  value={option.value}
                  checked={selected}
                  onChange={handleInputChange}
                  className="sr-only"
                />
                <span
                  className={`h-7 w-7 border-2 border-black ${option.bgColor}`}
                  aria-hidden="true"
                />
                <span className="text-sm font-semibold">{option.label}</span>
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
            !formData.readingLink.trim() || !formData.translatorName.trim()
          }
          isLoading={isPending}
          className="flex-1"
        >
          Add link
        </Button>
      </div>
    </form>
  );
};

export default AddReadingLinkForm;
