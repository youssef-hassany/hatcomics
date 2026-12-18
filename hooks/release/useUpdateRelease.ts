import { Release } from "@/types/Release";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export interface UpdateReleaseParams {
  comicId: string;
  releaseId: string;
  releaseType: string;
  releaseTitle: string;
  issueNumber?: string;
  volumeNumber?: string;
  releaseDate?: string; // yyyy-mm-dd
  coverImage?: string;
  description?: string;
  pageCount?: number;
}

const updateRelease = async ({ comicId, releaseId, ...body }: UpdateReleaseParams): Promise<Release> => {
  const response = await fetch(`/api/comics/${comicId}/release/${releaseId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message ?? `HTTP error! status: ${response.status}`);
  }
  return data.data as Release;
};

export const useUpdateRelease = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["update-release"],
    mutationFn: updateRelease,
    // ["release", comicId] covers the list and every single-release query
    onSettled: (_data, _error, v) =>
      queryClient.invalidateQueries({ queryKey: ["release", v.comicId] }),
  });
};
