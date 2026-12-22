"use client";

import { Button } from "@/components/ui/button";
import RichTextEditor from "@/components/ui/RichTextEditor";
import { useUpdatePost } from "@/hooks/posts/useUpdatePost";
import { Post } from "@/types/Post";
import React, { useState } from "react";
import { toast } from "sonner";
import PostFormLayout from "./PostFormLayout";

interface EditPostFormProps {
  post: Post;
  onCancel: () => void;
}

const EditPostForm = ({ post, onCancel }: EditPostFormProps) => {
  const [title, setTitle] = useState(post.title);
  const [content, setContent] = useState(post.content);
  const [savingDraft, setSavingDraft] = useState(false);

  const { mutateAsync: updatePost, isPending: isLoading } = useUpdatePost(
    post.id
  );

  const handleImageUpload = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("/api/upload/posts", {
      method: "POST",
      body: formData,
    });

    const { fileUrl } = await response.json();
    return fileUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const body = {
      title,
      content,
      isDraft: false,
    };

    try {
      await updatePost(body);
      toast.success(
        post.isDraft ? "Post published. You earned 5 points!" : "Post updated"
      );
      onCancel();
    } catch (error) {
      console.error("Error updating post:", error);
      toast.error(
        post.isDraft
          ? "Couldn't publish your post. Try again."
          : "Couldn't update your post. Try again."
      );
    }
  };

  const handleSaveAsDraft = async () => {
    setSavingDraft(true);

    const body = {
      title,
      content,
      isDraft: true,
    };

    try {
      await updatePost(body);
      toast.success(
        post.isDraft ? "Draft saved" : "Moved to your drafts. You lost 5 points."
      );
      onCancel();
    } catch (error) {
      console.error("Error saving draft:", error);
      toast.error("Couldn't save your draft. Try again.");
    } finally {
      setSavingDraft(false);
    }
  };

  const cannotSave = isLoading || !title.trim() || !content.trim();

  return (
    <PostFormLayout
      heading={post.isDraft ? "Edit draft" : "Edit post"}
      description={
        post.isDraft
          ? "Only you can see this until you publish it. Publishing earns you 5 points."
          : "Changes go live as soon as you update."
      }
      headerAction={
        <Button type="button" variant="secondary" shadow="orange" onClick={onCancel}>
          Cancel
        </Button>
      }
      title={title}
      onTitleChange={setTitle}
      actions={
        <>
          <Button
            variant="secondary"
            type="button"
            onClick={handleSaveAsDraft}
            disabled={cannotSave}
          >
            {isLoading && savingDraft
              ? "Saving…"
              : post.isDraft
                ? "Save draft"
                : "Move to drafts"}
          </Button>

          <Button type="button" onClick={handleSubmit} disabled={cannotSave} shadow="light">
            {isLoading && !savingDraft
              ? post.isDraft
                ? "Publishing…"
                : "Updating…"
              : post.isDraft
                ? "Publish"
                : "Update post"}
          </Button>
        </>
      }
    >
      <RichTextEditor
        onImageUpload={handleImageUpload}
        value={content}
        onChange={setContent}
        placeholder="Start writing your post..."
      />
    </PostFormLayout>
  );
};

export default EditPostForm;
