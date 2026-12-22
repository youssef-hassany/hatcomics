"use client";

import DraftsModal from "@/components/posts/DarftsModal";
import { Button } from "@/components/ui/button";
import RichTextEditor from "@/components/ui/RichTextEditor";
import ThreadBuilder from "@/components/posts/ThreadBuilder";
import { useCreatePost } from "@/hooks/posts/useCreatePost";
import React, { useState } from "react";
import { toast } from "sonner";
import { FileText, FolderOpen, MessageSquare } from "lucide-react";
import PostFormLayout from "@/components/posts/PostFormLayout";
import { ComicChip } from "@/components/ui/comic";

type EditorMode = "blog" | "thread";

const CreatePostsPage = () => {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isDraft, setIsDraft] = useState(false);
  const [postId, setPostId] = useState<string | undefined>();
  const [isDraftModalOpen, setIsDraftModalOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<EditorMode>("blog");

  const { mutateAsync: createPost, isPending: isLoading } = useCreatePost();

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
      postId,
    };

    try {
      await createPost(body);

      setTitle("");
      setContent("");
      setPostId(undefined); // the next post is a new one, not this draft
      toast.success("Post published. You earned 5 points!");
    } catch (error) {
      console.error("Error publishing post:", error);
      toast.error("Couldn't publish your post. Try again.");
    }
  };

  const handleSaveAsDraft = async () => {
    setIsDraft(true);

    const body = {
      title,
      content,
      isDraft: true,
      postId,
    };

    try {
      const draft = await createPost(body);
      setPostId(draft.id); // saving again updates this draft instead of adding another

      toast.success("Draft saved");
    } catch (error) {
      console.error("Error saving draft:", error);
      toast.error("Couldn't save your draft. Try again.");
    } finally {
      setIsDraft(false);
    }
  };

  const handleSelectDraft = (
    title: string,
    content: string,
    postId: string
  ) => {
    setTitle(title);
    setContent(content);
    setIsDraftModalOpen(false);
    setPostId(postId);
    // Only this editor can open saved text; the thread builder starts empty
    setEditorMode("blog");
  };

  const handleEditorModeChange = (mode: EditorMode) => {
    if (content && editorMode !== mode) {
      // Warn user about potential content loss when switching modes
      if (
        confirm(
          "Switching editor modes may affect your content formatting. Continue?"
        )
      ) {
        setEditorMode(mode);
        // Reset content when switching modes to avoid formatting conflicts
        setContent("");
      }
    } else {
      setEditorMode(mode);
    }
  };

  const handleThreadContentChange = (htmlContent: string) => {
    setContent(htmlContent);
  };

  const cannotSave = isLoading || !title.trim() || !content.trim();

  return (
    <>
      <PostFormLayout
        heading="Write a post"
        description="Share a review, a hot take or a reading guide. Publishing earns you 5 points."
        headerAction={
          <Button
            type="button"
            variant="outline"
            shadow="orange"
            onClick={() => setIsDraftModalOpen(true)}
          >
            <FolderOpen className="h-5 w-5" aria-hidden="true" />
            Drafts
          </Button>
        }
        title={title}
        onTitleChange={setTitle}
        contentLabel="Format"
        contentControls={
          <div className="flex gap-3" role="group" aria-label="Post format">
            <ComicChip
              active={editorMode === "blog"}
              onClick={() => handleEditorModeChange("blog")}
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              Blog
            </ComicChip>
            <ComicChip
              active={editorMode === "thread"}
              onClick={() => handleEditorModeChange("thread")}
            >
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
              Thread
            </ComicChip>
          </div>
        }
        actions={
          <>
            <Button
              variant="secondary"
              type="button"
              onClick={handleSaveAsDraft}
              disabled={cannotSave}
            >
              {isLoading && isDraft === true ? "Saving…" : "Save draft"}
            </Button>

            <Button
              type="button"
              onClick={handleSubmit}
              disabled={cannotSave}
              shadow="light"
            >
              {isLoading && isDraft === false ? "Publishing…" : "Publish"}
            </Button>
          </>
        }
      >
        {editorMode === "blog" ? (
          <RichTextEditor
            onImageUpload={handleImageUpload}
            value={content}
            onChange={setContent}
            placeholder="Start writing your post..."
          />
        ) : (
          <ThreadBuilder onContentChange={handleThreadContentChange} />
        )}
      </PostFormLayout>

      <DraftsModal
        isOpen={isDraftModalOpen}
        onClose={() => setIsDraftModalOpen(false)}
        onSelectDraft={handleSelectDraft}
        // What's in the editor stays, and is saved as a new draft from now on
        onDeleted={(id) => id === postId && setPostId(undefined)}
      />
    </>
  );
};

export default CreatePostsPage;
