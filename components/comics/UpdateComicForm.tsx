"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { updateComic } from "@/app/actions/actions";
import { toast } from "sonner";
import { ComicPreview } from "@/types/Comic";
import ComicForm from "./ComicForm";

interface Props {
  comic: ComicPreview;
  onSuccess: () => void;
  onCancel?: () => void;
}

/** Edit a library comic (admins). */
const UpdateComicForm = ({ comic, onSuccess, onCancel }: Props) => {
  const queryClient = useQueryClient();
  const router = useRouter();

  return (
    <ComicForm
      key={comic.id}
      initialValues={{
        name: comic.name || "",
        description: comic.description || "",
        image: comic.image || "",
        publisher: comic.publisher || "",
        authors: comic.authors.length > 0 ? comic.authors : [""],
        numberOfIssues: comic.numberOfIssues || 0,
        isBeginnerFriendly: comic.isBeginnerFriendly || false,
        characters: comic.characters.length > 0 ? comic.characters : [""],
        isOnGoing: comic.ongoing || false,
        isIndie: comic.isIndie || false,
        isGraphicNovel: comic.isGraphicNovel || false,
      }}
      submitLabel="Save changes"
      pendingLabel="Saving…"
      onCancel={onCancel}
      onSave={async (data) => {
        const result = await updateComic({ ...data, id: comic.id });
        if (!result.success)
          return result.error || "Couldn't save the comic. Try again.";
        toast.success("Comic saved");
        // The comic page shows useGetComic's cached copy (key [comicId]) over
        // the server props, so refetch it, and refresh the server-rendered parts.
        await queryClient.invalidateQueries({ queryKey: [comic.id] });
        router.refresh();
        onSuccess();
      }}
    />
  );
};

export default UpdateComicForm;
