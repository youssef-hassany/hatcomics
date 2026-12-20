import type { InventoryBadge } from "@/types/badge-types";
import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";

const getMyBadges = async () => {
  const response = await fetch("/api/user/me/badges");
  if (!response.ok) throw new Error("Failed to load badges");
  const { data } = await response.json();
  return data as InventoryBadge[];
};

export const useGetMyBadges = () => {
  const { userId } = useAuth();
  return useQuery({ queryKey: ["my-badges"], queryFn: getMyBadges, enabled: !!userId });
};
