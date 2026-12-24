import type { LikeTarget } from "@/types/Common";
import type { User } from "@/types/User";
import { useQuery } from "@tanstack/react-query";

const getLikers = async (type: LikeTarget, id: string) => {
  const response = await fetch(`/api/like/${id}?type=${type}`);
  if (!response.ok) throw new Error("Couldn't load likes.");
  const { data } = await response.json();
  return data as User[];
};

/** People who liked something, newest first. Loads when `enabled`, and again each time it's reopened. */
export const useGetLikers = (type: LikeTarget, id: string, enabled: boolean) =>
  useQuery({
    queryKey: ["likers", type, id],
    queryFn: () => getLikers(type, id),
    enabled,
  });
