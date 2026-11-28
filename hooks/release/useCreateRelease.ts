import { Release } from "@/types/Release";
import { useMutation, useQueryClient } from "@tanstack/react-query";

interface Params {
  comicId: string;
  releaseType: string; // narrow to your ReleaseType enum values
  releaseTitle: string;
  issueNumber?: string;
  volumeNumber?: string;
  releaseDate?: string; // ISO string
  coverImage?: string;
  description?: string;
  pageCount?: number;
}

const createRelease = async ({
  comicId,
  ...body
}: Params): Promise<Release> => {
  try {
    const response = await fetch(`/api/comics/${comicId}/release`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      // surface the server's message (e.g. "Forbidden", "Invalid data")
      throw new Error(
        data?.message ?? `HTTP error! status: ${response.status}`,
      );
    }

    return data.data as Release;
  } catch (error) {
    console.error("Failed to create release:", error);
    throw error;
  }
};

export const useCreateRelease = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["create-release"],
    mutationFn: (params: Params) => createRelease(params),
    onSettled: (_data, _error, variables) =>
      queryClient.invalidateQueries({
        queryKey: ["release", variables.comicId],
      }),
  });
};
