"use client";

import React, { useState } from "react";
import { List } from "lucide-react";
import { Button } from "../ui/button";
import { ImportedComic } from "@/types/Roadmap";
import FormPageLayout, { FormActions } from "../ui/FormPageLayout";
import ImportedItemFields from "../roadmap/ImportedItemFields";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAddItemToList } from "@/hooks/lists/useAddItemToList";
import { ListEntryMutation } from "@/types/List";

const AddItemToListForm: React.FC = () => {
  const router = useRouter();
  const { id: listId } = useParams();

  const [formFields, setFormFields] = useState({
    title: "",
    image: "",
  });

  const onSelect = (item: ImportedComic) => {
    setFormFields({
      image: item.image,
      title: item.name,
    });
  };

  const { mutateAsync: addItemToList, isPending } = useAddItemToList();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      const entry: ListEntryMutation = {
        title: formFields.title,
        listId: listId as string,
        image: formFields.image,
      };

      await addItemToList({ listId: listId as string, entry });

      setFormFields({
        title: "",
        image: "",
      });
      toast.success("Item added");
      router.replace(`/lists/${listId}/manage`);
    } catch (error) {
      console.error(error);
      toast.error("Couldn't add the item. Try again.");
    }
  };

  return (
    <FormPageLayout
      Icon={List}
      title="Add an item"
      description="Import a comic or character, or just type a name."
      headerAction={
        <Button
          type="button"
          variant="secondary"
          shadow="orange"
          onClick={() => router.push(`/lists/${listId}/manage`)}
        >
          Back
        </Button>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-8">
        <ImportedItemFields
          title={formFields.title}
          image={formFields.image}
          onTitleChange={(title) => setFormFields((prev) => ({ ...prev, title }))}
          onImport={onSelect}
          titleLabel="Item name"
          importLabel="Import a comic or character"
        />
        <FormActions>
          <Button isLoading={isPending} type="submit" shadow="light">
            Add item
          </Button>
        </FormActions>
      </form>
    </FormPageLayout>
  );
};

export default AddItemToListForm;
