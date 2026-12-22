import { useMutation } from "@tanstack/react-query";
import { usePostChanged } from "./usePostChanged";

interface Params {
  title: string;
  content: string;
  isDraft: boolean;
}

/** The form says how it went: the same call edits, publishes and moves to drafts. */
export const useUpdatePost = (postId: string) => {
  const postChanged = usePostChanged();

  return useMutation({
    mutationKey: [postId],
    mutationFn: async (params: Params) => {
      const response = await fetch(`/api/posts/${postId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(params),
      });

      if (!response.ok) {
        throw new Error("Failed to update post");
      }

      return response.json();
    },
    onSuccess: () => postChanged(postId),
  });
};
