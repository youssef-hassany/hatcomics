"use client";

import React, { useState } from "react";
import { ComicIssue } from "@/types/comic-vine";
import { createComic } from "@/app/actions/actions";
import { toast } from "sonner";
import ComicForm, { emptyComicForm } from "./ComicForm";

interface Props {
  selectedComic: ComicIssue | null;
  onSuccess: () => void;
}

/** Add a Comic Vine result to the HatComics library (admins). */
const AddComicForm = ({ selectedComic, onSuccess }: Props) => {
  // Bumped after a save so the form remounts empty.
  const [resetKey, setResetKey] = useState(0);

  const initialValues = selectedComic
    ? {
        ...emptyComicForm,
        name: selectedComic.name || "",
        image: selectedComic.image?.original_url || "",
        numberOfIssues: Number(selectedComic.issue_number) || 0,
        description: selectedComic.description || "",
      }
    : emptyComicForm;

  return (
    <ComicForm
      key={`${selectedComic?.id ?? "new"}-${resetKey}`}
      initialValues={initialValues}
      submitLabel="Add to library"
      pendingLabel="Adding…"
      onSave={async (data) => {
        const result = await createComic(data);
        if (!result.success) return result.error || "Couldn't add the comic. Try again.";
        toast.success("Comic added to the library");
        setResetKey((k) => k + 1);
        onSuccess();
      }}
    />
  );
};

export default AddComicForm;
