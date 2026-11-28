import { ReleaseDetail } from "@/types/Release";
import { useQuery } from "@tanstack/react-query";

const getRelease = async (
  comicId: string,
  releaseId: string,
): Promise<ReleaseDetail> => {
  try {
    const response = await fetch(`/api/comics/${comicId}/release/${releaseId}`);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data.data as ReleaseDetail;
  } catch (error) {
    console.error("Failed to fetch release:", error);
    throw error;
  }
};

export const useGetRelease = (comicId: string, releaseId: string) => {
  return useQuery({
    // starts with ["release", comicId], so invalidating the list also refreshes this
    queryKey: ["release", comicId, releaseId],
    queryFn: () => getRelease(comicId, releaseId),
    enabled: !!comicId && !!releaseId,
  });
};
