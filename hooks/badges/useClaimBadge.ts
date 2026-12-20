import { useMutation, useQueryClient } from "@tanstack/react-query";

const claimBadge = async (name: string) => {
  const response = await fetch(`/api/badges/${name}/claim`, { method: "POST" });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(body?.message ?? "Couldn't claim the badge. Try again.");
  }
};

export const useClaimBadge = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: claimBadge,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-badges"] }),
  });
};
