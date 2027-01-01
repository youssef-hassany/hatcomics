import { useMutation, useQueryClient } from "@tanstack/react-query";

const unBanUser = async (userId: string) => {
  const response = await fetch(`/api/user/management/${userId}/un-ban`, { method: "PATCH" });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message ?? "Couldn't remove the ban. Try again.");
  }
};

export const useUnBanUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["unban-user"],
    mutationFn: unBanUser,
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });
};
