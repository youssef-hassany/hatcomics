import { Review } from "@/types/Review";
import { useQuery } from "@tanstack/react-query";

const getComicReviews = async (
  comicId: string,
  releaseId?: string,
): Promise<Review[]> => {
  try {
    const query = releaseId
      ? `?releaseId=${encodeURIComponent(releaseId)}`
      : "";
    const response = await fetch(`/api/reviews/comic/${comicId}${query}`);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data.data as Review[];
  } catch (error) {
    console.error(error);
    throw error;
  }
};

// No releaseId -> title-level reviews. With releaseId -> that release's reviews.
export const useGetComicReviews = (comicId: string, releaseId?: string) => {
  return useQuery({
    // the old key ["comic-reviews"] was shared by every comic
    queryKey: ["comic-reviews", comicId, releaseId ?? "title"],
    queryFn: () => getComicReviews(comicId, releaseId),
  });
};
