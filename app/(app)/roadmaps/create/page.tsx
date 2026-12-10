"use client";

import { Button } from "@/components/ui/button";
import RichTextEditor from "@/components/ui/RichTextEditor";
import { useCreateRoadmap } from "@/hooks/roadmaps/useCreateRoadmap";
import React, { useState } from "react";
import { toast } from "sonner";
import { Map } from "lucide-react";
import { Input } from "@/components/ui/Input";
import CoverImagePicker from "@/components/ui/CoverImagePicker";
import FormPageLayout, { FormActions } from "@/components/ui/FormPageLayout";
import { useRouter } from "next/navigation";

const CreateRoadmapPage = () => {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [coverImage, setCoverImage] = useState<string | null>(null);

  const { mutateAsync: createRoadmap, isPending: isLoading } =
    useCreateRoadmap();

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const body = {
      title,
      description,
      image: image,
    };

    try {
      await createRoadmap(body);

      setTitle("");
      setDescription("");
      setCoverImage(null);
      toast.success("Roadmap created. Now add some comics.");
      router.push("/roadmaps/draft");
    } catch (error) {
      console.error("Error Creating Roadmap:", error);
      toast.error("Couldn't create the roadmap. Try again.");
    }
  };

  return (
    <FormPageLayout
      Icon={Map}
      title="Create a roadmap"
      description="Name your reading path and say what it's for. You'll add comics next."
    >
      <form onSubmit={handleSubmit} className="space-y-8">
        <Input
          id="roadmap-title"
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g., Starting with X-Men"
          required
          className="text-xl font-bold"
        />

        <div>
          <p className="mb-3 text-sm font-bold uppercase tracking-wider text-zinc-100">
            Description <span className="text-orange-500" aria-hidden="true">*</span>
          </p>
          <RichTextEditor
            value={description}
            onChange={setDescription}
            placeholder="Who is this roadmap for, and what will they get from it?"
          />
        </div>

        <CoverImagePicker
          preview={coverImage}
          onSelect={handleCoverImageUpload}
          onRemove={removeCoverImage}
          shape="wide"
        />

        <FormActions>
          <Button
            type="submit"
            disabled={isLoading || !title.trim() || !description.trim()}
            isLoading={isLoading}
            shadow="light"
          >
            Create roadmap
          </Button>
        </FormActions>
      </form>
    </FormPageLayout>
  );
};

export default CreateRoadmapPage;
