import { useQuery } from "@tanstack/react-query";
import { Review } from "@/types/Review";
import { PostPreview } from "@/types/Post";
import { ThoughtPreviewResponse } from "@/types/BookClub";

export interface ForYouFeed {
  /** How many mutuals (people you follow who follow you back) you have. */
  mutualCount: number;
  reviews: Review[];
  posts: PostPreview[];
  thoughts: ThoughtPreviewResponse[];
}

const getForYouFeed = async (): Promise<ForYouFeed> => {
  const response = await fetch("/api/home/for-you");
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.message ?? `HTTP error! status: ${response.status}`);
  return data.data as ForYouFeed;
};

/** The home page's "For you" tab: what your mutuals reviewed, posted and said. */
export const useGetForYouFeed = () =>
  useQuery({ queryKey: ["home", "for-you"], queryFn: getForYouFeed });
