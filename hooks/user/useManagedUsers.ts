import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { BadgeRecipient } from "@/types/badge-types";
import type { Role } from "@/types/User";

/** Someone in the dashboard's Bans tab (GET /api/user/management). */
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
export const useSearchUsersToBan = (search: string) =>
  useQuery({
    queryKey: ["users-to-ban", search],
    queryFn: () => getUsers(`banned=include&search=${encodeURIComponent(search)}`),
    enabled: !!search,
    placeholderData: keepPreviousData,
  });
