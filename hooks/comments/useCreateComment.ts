import { ContentType } from "@/types/Common";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface CreateCommentArgs {
  type: ContentType;
  commentId?: string;
  formData: FormData;
  contentId: string;
}

const createComment = async ({
  commentId,
  formData,
  contentId,
}: CreateCommentArgs) => {
  try {
    let endpoint = `/api/comment/${contentId}`;

    if (commentId) {
      endpoint = `${endpoint}/reply/${commentId}`;
    }

    const response = await fetch(endpoint, {
      method: "POST",
      body: formData,
    });
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

    toast.success(`${commentId ? "Reply" : "Comment"} added successfully`);
  } catch (error) {
    console.error(error);
    toast.error(`Couldn't add your ${commentId ? "reply" : "comment"}. Try again.`);
    throw error;
  }
};

export const useCreateComment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["create-comment"],
    mutationFn: createComment,
    onSettled: (_, __, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["comments", variables.contentId],
      });
    },
  });
};
