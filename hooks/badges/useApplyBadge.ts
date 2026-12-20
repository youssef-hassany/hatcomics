import { useMutation, useQueryClient } from "@tanstack/react-query";

const applyBadge = async ({ id, isApplied }: { id: string; isApplied: boolean }) => {
  const response = await fetch(`/api/user/me/badges/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ isApplied }),
  });
  if (!response.ok) throw new Error("Failed to update badge");
};

export const useApplyBadge = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: applyBadge,
    // Badges are part of every query that shows an author, so refresh them all.
    onSuccess: () => queryClient.invalidateQueries(),
  });
};
