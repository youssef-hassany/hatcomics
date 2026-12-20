import { Prisma } from "@prisma/client";

const badgeDefinition = { select: { name: true, title: true, url: true } };

/** The badges a user is wearing. Use it in any `user` select that feeds an Avatar or UserInfo. */
export const appliedBadges = {
  where: { isApplied: true },
  select: { isApplied: true, badgeDefinition },
} satisfies Prisma.User$badgesArgs;

/** One badge as its owner sees it in their inventory. */
export const inventoryBadgeSelect = {
  id: true,
  isApplied: true,
  addedAt: true,
  badgeDefinition,
} satisfies Prisma.BadgeSelect;
