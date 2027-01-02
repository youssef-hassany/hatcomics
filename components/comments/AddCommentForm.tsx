"use client";

import { useCreateComment } from "@/hooks/comments/useCreateComment";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import { Send } from "lucide-react";
import { useState } from "react";
import { MAX_COMMENT_IMAGES } from "@/constants/media";
import { useImagePicker } from "@/hooks/common/useImagePicker";
import ImageField from "../common/ImageField";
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
  const picker = useImagePicker(MAX_COMMENT_IMAGES);

  const { data: loggedInUser } = useGetLoggedInUser();
  const createCommentMutation = useCreateComment();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!content.trim()) return;

    const formData = new FormData();
    formData.append("content", content);
    picker.images.forEach(({ file }) => formData.append("attachments", file));
    formData.append("contentType", type);

    try {
      await createCommentMutation.mutateAsync({
        contentId: referenceId,
        commentId,
        formData,
        type,
      });
      setContent("");
      picker.clear();
    } catch (error) {
      console.error("Failed to create comment:", error);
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

        <ImageField
          urls={picker.images.map(({ url }) => url)}
          max={MAX_COMMENT_IMAGES}
          onAdd={picker.add}
          onRemove={picker.remove}
          disabled={createCommentMutation.isPending}
          compact={addReply}
        >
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
        </ImageField>
      </form>
    </ComponentProtector>
  );
};

export default AddCommentForm;
