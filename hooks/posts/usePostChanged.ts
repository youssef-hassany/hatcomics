import { useQueryClient } from "@tanstack/react-query";
import { forgetHomeFeed } from "@/hooks/home/homeFeedCache";

/** Lists that show posts or comic thoughts. */
const LISTS = ["posts", "recent-posts", "username-posts", "drafts", "book-club", "book-club-posts", "recent-book-club"];

/** Refreshes everything a post or thought shows up in, after it's written, moved or deleted. */
export const usePostChanged = () => {
  const queryClient = useQueryClient();
  return (postId?: string) => {
    for (const key of [...LISTS, postId]) if (key) queryClient.invalidateQueries({ queryKey: [key] });
    forgetHomeFeed(queryClient);
  };
};
