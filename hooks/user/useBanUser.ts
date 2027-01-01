import { useMutation, useQueryClient } from "@tanstack/react-query";

const banUser = async (userId: string) => {
  const response = await fetch(`/api/user/management/${userId}/ban`, { method: "PATCH" });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message ?? "Couldn't ban this user. Try again.");
  }
};

export const useBanUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["ban-user"],
    mutationFn: banUser,
    // A ban deletes their content everywhere, and one that failed halfway may have deleted some of it.
    onSettled: () => {
      queryClient.invalidateQueries();
    },
  });
};
