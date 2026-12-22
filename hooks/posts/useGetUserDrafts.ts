import { Post } from "@/types/Post";
import { useQuery } from "@tanstack/react-query";

const getDrafts = async () => {
  const response = await fetch("/api/posts/drafts");
  if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
  const data = await response.json();
  return data.data as Post[];
};

export const useGetUserDrafts = () => {
  return useQuery({
    queryKey: ["drafts"],
    queryFn: getDrafts,
  });
};
