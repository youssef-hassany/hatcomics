import type { BadgeOption, BadgeRecipient } from "@/types/badge-types";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

const getData = async <T>(url: string) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Failed to load");
  const { data } = await response.json();
  return data as T;
};

/** Every badge an admin can give. */
export const useGetBadges = () =>
  useQuery({ queryKey: ["badges"], queryFn: () => getData<BadgeOption[]>("/api/badges") });

/** People whose name or username contains `search`, with the badges they have. */
export const useSearchRecipients = (search: string) =>
  useQuery({
    queryKey: ["badge-recipients", search],
    queryFn: () =>
      getData<BadgeRecipient[]>(`/api/user/management?search=${encodeURIComponent(search)}`),
    enabled: !!search,
    placeholderData: keepPreviousData,
  });

interface Change {
  userId: string;
  badge: string;
  /** True to give the badge, false to take it back. */
  give: boolean;
}

const changeBadge = async ({ userId, badge, give }: Change) => {
  const response = await fetch(`/api/user/management/${userId}/badges/${badge}`, {
    method: give ? "PUT" : "DELETE",
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message ?? "Couldn't update the badge. Try again.");
  }
};

export const useChangeBadge = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: changeBadge,
    // Badges are part of every query that shows an author, so refresh them all.
    onSuccess: () => queryClient.invalidateQueries(),
  });
};
