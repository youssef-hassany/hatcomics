import { Release } from "@/types/Release";
import { useQuery } from "@tanstack/react-query";

const getComicReleases = async (comicId: string): Promise<Release[]> => {
  try {
    const response = await fetch(`/api/comics/${comicId}/release`);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const releases = await response.json();
    return releases.data as Release[];
  } catch (error) {
    console.error("Failed to fetch releases:", error);
    throw error; // rethrow so react-query sets `error` instead of returning undefined
  }
};

export const useGetComicReleases = (comicId: string, initialData?: Release[]) => {
  return useQuery({
    initialData,
    queryKey: ["release", comicId],
    queryFn: () => getComicReleases(comicId),
    enabled: !!comicId,
  });
};
