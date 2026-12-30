import { Review } from "@/types/Review";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { forgetHomeFeed } from "@/hooks/home/homeFeedCache";

interface Params {
  rating: number;
  description?: string;
  spoiler: boolean;
  comicId: string;
  releaseId?: string; // omit for a title-level review
}

const createReview = async (params: Params): Promise<Review> => {
  try {
    const response = await fetch(`/api/reviews`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(params),
    });

    const data = await response.json().catch(() => null);

    // Without this check a 409/400 resolved as "success" and the form showed the success toast
    if (!response.ok) {
      throw new Error(
        data?.message ?? `HTTP error! status: ${response.status}`,
      );
    }

    return data.data as Review;
  } catch (error) {
    console.error("Failed to create Review:", error);
    throw error;
  }
};

export const useCreateReview = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["create-review"],
    mutationFn: (params: Params) => createReview(params),
    onSettled: (_data, _error, variables) => {
      // prefix match: covers both the title list and every release list of this comic
      queryClient.invalidateQueries({
        queryKey: ["comic-reviews", variables.comicId],
      });
      queryClient.invalidateQueries({ queryKey: ["reviews"] });
      forgetHomeFeed(queryClient);
      queryClient.invalidateQueries({
        queryKey: ["release", variables.comicId],
      });
    },
  });
};
