"use client";

import { Button } from "@/components/ui/button";
import React, { useState } from "react";
import { toast } from "sonner";
import { List } from "lucide-react";
import { Input } from "../ui/Input";
import CoverImagePicker from "../ui/CoverImagePicker";
import FormPageLayout, { FormActions } from "../ui/FormPageLayout";
import { useRouter } from "next/navigation";
import { useCreateList } from "@/hooks/lists/useCreateList";
import Toggle from "../ui/toggle";

/** initialType: "numbered" when opened from "Create a tier list". */
const CreateListForm = ({ initialType = "flat" }: { initialType?: "flat" | "numbered" }) => {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [type, setType] = useState<"flat" | "numbered">(initialType);
  const [image, setImage] = useState<File | null>(null);
  const [coverImage, setCoverImage] = useState<string | null>(null);

  const { mutateAsync: createList, isPending: isLoading } = useCreateList();

  const handleCoverImageUpload = (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("That file isn't an image. Pick a JPG, PNG or WebP.");
      return;
    }
    setImage(file);
    // Create a URL from the file for preview
    const imageUrl = URL.createObjectURL(file);
    setCoverImage(imageUrl);
  };

  const removeCoverImage = () => {
    setCoverImage(null);
    setImage(null);
  };

  const toggleType = () => {
    const isNumbered = type === "numbered";

    if (isNumbered) {
      setType("flat");
    } else {
      setType("numbered");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const body = {
      title,
      image: image,
      type,
    };

    try {
      const createdList = await createList(body);

      setTitle("");
      setCoverImage(null);
      toast.success("List created. Now add some items.");
      router.push(`/lists/${createdList.id}/manage`);
    } catch (error) {
      console.error("Error Creating List:", error);
      toast.error("Couldn't create the list. Try again.");
    }
  };

  return (
    <FormPageLayout
      Icon={List}
      title="Create a list"
      description="Collect comics around an idea: favourites, a ranking, a reading guide."
    >
      <form onSubmit={handleSubmit} className="space-y-8">
        <Input
          id="list-title"
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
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

        <FormActions>
          <Button type="submit" disabled={!title.trim()} isLoading={isLoading} shadow="light">
            Create list
          </Button>
        </FormActions>
      </form>
    </FormPageLayout>
  );
};

export default CreateListForm;
