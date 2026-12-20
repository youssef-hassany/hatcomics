"use client";

import { useCreateComment } from "@/hooks/comments/useCreateComment";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import { Image as ImageIcon, Send, X } from "lucide-react";
import { useState, useRef } from "react";
import { Button } from "../ui/button";
import ComponentProtector from "../common/ComponentProtector";
import { ContentType } from "@/types/Common";
import Avatar from "../ui/avatar";
import { Textarea } from "../ui/Textarea";
import { CaptionBox } from "@/components/ui/comic";

interface AddCommentFormProps {
  referenceId: string;
  type: ContentType;
  commentId?: string;
  addReply?: boolean;
}

const AddCommentForm = ({
  referenceId,
  type,
  commentId = "",
  addReply = false,
}: AddCommentFormProps) => {
  const [content, setContent] = useState("");
  const [attachment, setAttachment] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: loggedInUser } = useGetLoggedInUser();
  const createCommentMutation = useCreateComment();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!content.trim()) return;

    const formData = new FormData();
    formData.append("content", content);
    if (attachment) {
      formData.append("attachment", attachment);
    }
    formData.append("contentType", type);

    try {
      await createCommentMutation.mutateAsync({
        contentId: referenceId,
        commentId,
        formData,
        type,
      });
      setContent("");
      setAttachment(null);
      setPreviewUrl(null);
    } catch (error) {
      console.error("Failed to create comment:", error);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAttachment(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const removeAttachment = () => {
    setAttachment(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  if (!loggedInUser) {
    return (
      <CaptionBox tone="white" size={addReply ? "sm" : "md"} className="w-fit">
        Sign in to {addReply ? "reply" : "join the conversation"}.
      </CaptionBox>
    );
  }

  return (
    <ComponentProtector>
      <form
        onSubmit={handleSubmit}
        className={
          addReply
            ? "space-y-3 border-l-4 border-orange-600 py-2 pl-4"
            : "space-y-4 border-4 border-zinc-100 bg-zinc-900 p-4 shadow-[6px_6px_0_0_#ea580c] sm:p-5"
        }
      >
        {/* Who is writing */}
        <div className="flex items-center gap-3">
          <Avatar
            url={loggedInUser.photo || "/placeholder-avatar.png"}
            username={loggedInUser.username}
            badges={loggedInUser.badges}
            className={addReply ? "h-8 w-8" : "h-10 w-10"}
          />
          <div className="min-w-0">
            <p className="truncate font-bold text-zinc-100">{loggedInUser.fullname}</p>
            <p className="truncate text-sm text-zinc-500">@{loggedInUser.username}</p>
          </div>
        </div>

        <Textarea
          aria-label={addReply ? "Your reply" : "Your comment"}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={addReply ? "Write a reply..." : "What do you think?"}
          disabled={createCommentMutation.isPending}
          minRows={addReply ? 2 : 3}
          className={addReply ? "min-h-[80px] text-base" : "min-h-[100px]"}
        />

        {/* Attachment preview */}
        {previewUrl && (
          <div className="relative w-fit">
            <img
              src={previewUrl}
              alt="Attachment preview"
              className={`h-auto w-auto border-[3px] border-black object-cover ${
                addReply ? "max-h-32" : "max-h-48"
              }`}
            />
            <button
              type="button"
              onClick={removeAttachment}
              aria-label="Remove image"
              className="absolute -right-3 -top-3 border-2 border-black bg-red-600 p-1 text-white shadow-[2px_2px_0_0_#000] focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300"
            >
              <X className="h-4 w-4" strokeWidth={3} />
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <Button
            type="button"
            variant="secondary"
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-0.5 text-base"
          >
            <ImageIcon className="h-4 w-4" aria-hidden="true" />
            <span className={addReply ? "hidden lg:inline" : "hidden sm:inline"}>
              Add image
            </span>
          </Button>

          <Button
            type="submit"
            disabled={!content.trim()}
            isLoading={createCommentMutation.isPending}
            shadow="light"
            className={addReply ? "px-3 py-0.5 text-base" : ""}
          >
            {!createCommentMutation.isPending && <Send className="h-4 w-4" aria-hidden="true" />}
            {addReply ? "Reply" : "Post comment"}
          </Button>
        </div>
      </form>
    </ComponentProtector>
  );
};

export default AddCommentForm;
