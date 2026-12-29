import { ThoughtPreview } from "@/types/Post";
import { useQuery } from "@tanstack/react-query";

const getThought = async (thoughtId: string) => {
  try {
    const response = await fetch(`/api/comic-thoughts/${thoughtId}`);
    const data = await response.json();
    return data.data as ThoughtPreview;
  } catch (error) {
    console.error(error);
    throw error;
  }
};

export const useGetThought = (thoughtId: string, initialData?: ThoughtPreview) => {
  return useQuery({
    initialData,
    queryKey: ["thought", thoughtId],
    queryFn: () => getThought(thoughtId),
  });
};
