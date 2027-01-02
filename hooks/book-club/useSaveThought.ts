import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { usePostChanged } from "@/hooks/posts/usePostChanged";

interface Params {
  formData: FormData;
  onUploadProgress?: (progress: number) => void;
}

/** Posts a thought on a comic, or saves the changes to one when given its id. */
export const useSaveThought = (comicId: string, thoughtId?: string) => {
  const queryClient = useQueryClient();
  const postChanged = usePostChanged();

  return useMutation({
    mutationFn: async ({ formData, onUploadProgress }: Params) => {
      const response = await axios.request({
        method: thoughtId ? "PATCH" : "POST",
        url: thoughtId ? `/api/comic-thoughts/${thoughtId}` : `/api/comics/${comicId}/comic-thoughts`,
        data: formData,
        onUploadProgress: ({ loaded, total }) => {
          if (total) onUploadProgress?.(Math.round((loaded * 100) / total));
        },
      });
      return response.data.data;
    },
    onSuccess: (saved) => {
      if (thoughtId) queryClient.setQueryData(["thought", thoughtId], saved);
      postChanged();
    },
  });
};
