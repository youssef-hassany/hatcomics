"use client";

import { Button } from "@/components/ui/button";
import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import { ArrowUpDown, List, Plus } from "lucide-react";
import { Input } from "../ui/Input";
import CoverImagePicker from "../ui/CoverImagePicker";
import FormPageLayout, { FormActions } from "../ui/FormPageLayout";
import { ComicBadge, ComicButton } from "@/components/ui/comic";
import { useRouter } from "next/navigation";
import { useUpdateList } from "@/hooks/lists/useUpdateList";
import { useGetList } from "@/hooks/lists/useGetList";
import PageLoadingSpinner from "../ui/PageLoadingSpinner";
import ListItemsReorderComponent from "./ListItemsReorderComponent";
import Toggle from "../ui/toggle";
import DeleteListModal from "./DeleteListModal";

interface UpdateListFormProps {
  listId: string;
}

const UpdateListForm = ({ listId }: UpdateListFormProps) => {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [type, setType] = useState<"flat" | "numbered">("flat");
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [hasChanges, setHasChanges] = useState(false);
  const [isReordering, setIsReordering] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const { data: listData, isLoading: isLoadingList } = useGetList(listId);
  const { mutateAsync: updateList, isPending: isUpdating } = useUpdateList();

  // Load existing list data
  useEffect(() => {
    if (listData) {
      setTitle(listData.title || "");
      setCoverImage(listData.image || null);
      setType(listData.type);
    }
  }, [listData]);

  const handleCoverImageUpload = (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("That file isn't an image. Pick a JPG, PNG or WebP.");
      return;
    }
    setImage(file);
    // Create a URL from the file for preview
    const imageUrl = URL.createObjectURL(file);
    setCoverImage(imageUrl);
    setHasChanges(true);
  };

  const removeCoverImage = () => {
    setCoverImage(null);
    setImage(null);
    setHasChanges(true);
  };

  const toggleType = () => {
    const isNumbered = type === "numbered";

    if (isNumbered) {
      setType("flat");
      setHasChanges(listData?.type === "numbered");
    } else {
      setType("numbered");
      setHasChanges(listData?.type === "flat");
    }
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTitle(e.target.value);
    setHasChanges(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!hasChanges) {
      toast.info("No changes to save");
      return;
    }

    const body = {
      listId,
      title,
      image: image,
      type,
    };

    try {
      await updateList(body);
      setHasChanges(false);
      toast.success("List saved");
      router.push(`/lists/${listId}`);
    } catch (error) {
      console.error("Error Updating List:", error);
      toast.error("Couldn't save the list. Try again.");
    }
  };

  const handleCancel = () => {
    router.back();
  };

  const handleCancelReorder = () => {
    setIsReordering(false);
  };

  if (isLoadingList) {
    return <PageLoadingSpinner />;
  }

  // Reordering view
  if (isReordering && listData?.entries) {
    return (
      <FormPageLayout
        Icon={ArrowUpDown}
        title="Arrange items"
        description="Drag items into order, remove the ones you don't want, then save."
      >
        <ListItemsReorderComponent
          items={listData.entries.map((entry) => ({
            ...entry,
            order: entry.order || 0,
          }))}
          onCancel={handleCancelReorder}
          listId={listData.id}
        />
      </FormPageLayout>
    );
  }

  // Edit view
  return (
    <FormPageLayout
      Icon={List}
      title="Manage list"
      description="Change the title, cover and type, or manage the items."
      headerAction={
        hasChanges ? <ComicBadge tone="yellow">Unsaved changes</ComicBadge> : undefined
      }
    >
      <form onSubmit={handleSubmit} className="space-y-8">
        <Input
          id="list-title"
          label="Title"
          value={title}
          onChange={handleTitleChange}
          placeholder="e.g., Best Batman stories"
          required
          className="text-xl font-bold"
        />

        <CoverImagePicker
          preview={coverImage}
          onSelect={handleCoverImageUpload}
          onRemove={removeCoverImage}
        />

        <Toggle
          checked={type === "numbered"}
          onChange={toggleType}
          label="Numbered list (a ranking)"
        />

        {/* Items */}
        <div className="border-[3px] border-zinc-700 p-5">
          <p className="mb-4 text-base font-semibold text-zinc-300">
            {listData?.entries?.length
              ? `This list has ${listData.entries.length} item${listData.entries.length === 1 ? "" : "s"}.`
              : "This list is empty."}
          </p>
          {listData?.entries && listData.entries.length > 1 ? (
            <Button type="button" variant="outline" onClick={() => setIsReordering(true)}>
              <ArrowUpDown className="h-5 w-5" aria-hidden="true" />
              Arrange & remove items
            </Button>
          ) : (
            <ComicButton
              href={`/lists/${listId}/add-item`}
              size="sm"
              variant="yellow"
              icon={<Plus className="h-5 w-5" />}
            >
              Add item
            </ComicButton>
          )}
        </div>

        <FormActions className="sm:justify-between">
          <Button type="button" variant="danger" onClick={() => setIsDeleteOpen(true)}>
            Delete list
          </Button>
          <div className="flex flex-col-reverse gap-4 sm:flex-row">
            <Button type="button" onClick={handleCancel} variant="secondary" disabled={isUpdating}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!title.trim() || !hasChanges}
              isLoading={isUpdating}
              shadow="light"
            >
              Save changes
            </Button>
          </div>
        </FormActions>
      </form>

      <DeleteListModal
        isOpen={isDeleteOpen}
        listId={listId}
        onClose={() => setIsDeleteOpen(false)}
      />
    </FormPageLayout>
  );
};

export default UpdateListForm;
