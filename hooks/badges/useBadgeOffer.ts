import { useGetMyBadges } from "@/hooks/badges/useGetMyBadges";
import { useTimeLeft } from "@/hooks/common/useTimeLeft";
import type { AvatarFrameName } from "@/lib/avatar-frames";
import { getBadgeClaim } from "@/lib/badge-claims";

/** Time left on a badge's claim, and whether the signed-in user can still claim it. */
export const useBadgeOffer = (name: AvatarFrameName) => {
  const msLeft = useTimeLeft(getBadgeClaim(name)?.endsAt.toISOString() ?? "");
  const { data: badges } = useGetMyBadges();

  const isOpen =
    !!msLeft && msLeft > 0 && !!badges && !badges.some((b) => b.badgeDefinition.name === name);
  return { msLeft, isOpen };
};
