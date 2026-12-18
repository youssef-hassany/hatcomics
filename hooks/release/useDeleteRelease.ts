import { useMutation, useQueryClient } from "@tanstack/react-query";

interface Params {
  comicId: string;
  releaseId: string;
}

const deleteRelease = async ({ comicId, releaseId }: Params) => {
  const response = await fetch(`/api/comics/${comicId}/release/${releaseId}`, {
    method: "DELETE",
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message ?? `HTTP error! status: ${response.status}`);
  }
  return data.data as { id: string };
};

export const useDeleteRelease = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["delete-release"],
    mutationFn: deleteRelease,
    onSuccess: (_data, v) => {
      // Drop the deleted release's own query so nothing refetches a 404
      queryClient.removeQueries({ queryKey: ["release", v.comicId, v.releaseId] });
      queryClient.invalidateQueries({ queryKey: ["release", v.comicId] });
      // Thoughts that pointed at it lose their label
      queryClient.invalidateQueries({ queryKey: ["book-club", v.comicId] });
    },
  });
};
