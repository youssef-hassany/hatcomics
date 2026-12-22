import { useQueryClient } from "@tanstack/react-query";

/** Refreshes everything a post shows up in, after it's written, moved or deleted. */
export const usePostChanged = () => {
  const queryClient = useQueryClient();
  return (postId?: string) => {
    const keys = ["posts", "recent-posts", "top-posts", "username-posts", "drafts", postId];
    for (const key of keys) if (key) queryClient.invalidateQueries({ queryKey: [key] });
  };
};
