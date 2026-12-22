import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { usePostChanged } from "./usePostChanged";

interface Params {
  postId: string;
  /** Drafts never earned points, so deleting one costs none. */
  isDraft?: boolean;
}

const deletePost = async ({ postId }: Params) => {
  const response = await fetch(`/api/posts/${postId}`, {
    method: "DELETE",
  });

  if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
};

export const useDeletePost = () => {
  const postChanged = usePostChanged();

  return useMutation({
    mutationKey: ["posts"],
    mutationFn: deletePost,
    onSuccess: (_result, { isDraft }) => {
      toast.success(isDraft ? "Draft deleted" : "Post deleted. You lost 5 points.");
      postChanged();
    },
    onError: (error) => {
      console.error(error);
      toast.error("Couldn't delete it. Try again.");
    },
  });
};
