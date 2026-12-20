import { ActiveBadge, RawBadge } from "@/types/badge-types";
import { TIER_LISTS } from "./tier-lists";
import { isAvatarFrame, type AvatarFrameName } from "./avatar-frames";

export function resolveActiveBadge(
  points: number,
  badges?: RawBadge[],
): ActiveBadge {
  const specialBadge = badges?.find(
    (b) => b.isApplied && !isAvatarFrame(b.badgeDefinition.name),
  );

  if (badges && specialBadge) {
    return {
      kind: "special",
      url: specialBadge.badgeDefinition.url,
      title: specialBadge.badgeDefinition.title,
    };
  }

  const tier = [...TIER_LISTS].reverse().find((t) => points >= t.minPoints)!;
  return { kind: "rank", tierId: tier.id };
}

/** The frame worn around the avatar, if any. Worn alongside the icon badge above. */
export function resolveAvatarFrame(
  badges?: RawBadge[],
): AvatarFrameName | null {
  for (const { isApplied, badgeDefinition } of badges ?? []) {
    if (isApplied && isAvatarFrame(badgeDefinition.name)) {
      return badgeDefinition.name;
    }
  }
  return null;
}
