import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { BadgeRecipient } from "@/types/badge-types";
import type { Role } from "@/types/User";

/** Someone in the dashboard's Roles or Bans tab (GET /api/user/management). */
export type ManagedUser = BadgeRecipient & { role: Role; isBanned: boolean };

const getUsers = async (query: string) => {
  const response = await fetch(`/api/user/management?${query}`);
  if (!response.ok) throw new Error("Failed to load");
  const { data } = await response.json();
  return data as ManagedUser[];
};

/** Everyone who is banned. */
export const useGetBannedUsers = () =>
  useQuery({ queryKey: ["banned-users"], queryFn: () => getUsers("banned=only") });

/** People whose name or username contains `search`, banned or not. */
export const useSearchManagedUsers = (search: string) =>
  useQuery({
    queryKey: ["managed-users", search],
    queryFn: () => getUsers(`banned=include&search=${encodeURIComponent(search)}`),
    enabled: !!search,
    placeholderData: keepPreviousData,
  });

/** Everyone whose role is something other than "user". */
export const useGetUsersWithRole = () =>
  useQuery({ queryKey: ["users-with-role"], queryFn: () => getUsers("role=any") });

const changeRole = async ({ userId, role }: { userId: string; role: Role }) => {
  const response = await fetch(`/api/user/management/${userId}/role`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message ?? "Couldn't change the role. Try again.");
  }
};

export const useChangeRole = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: changeRole,
    // Roles are part of many queries that show a person, so refresh them all.
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });
};
