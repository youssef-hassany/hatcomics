import { useQuery } from "@tanstack/react-query";
import type { FeedReader } from "@/types/Feed";

const getReaders = async (): Promise<FeedReader[]> => {
  const response = await fetch("/api/home/readers");
  if (!response.ok) throw new Error("Couldn't load readers");
  return (await response.json()).data;
};

/** Top readers you don't follow yet. Stays put while you follow some of them. */
export const useReadersToFollow = (enabled = true) =>
  useQuery({
    queryKey: ["home", "readers"],
    queryFn: getReaders,
    enabled,
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });
