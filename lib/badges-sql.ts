import { Prisma } from "@prisma/client";

/** `appliedBadges` for raw queries: the badges worn by the "User" row named `u`. */
export const appliedBadgesSql = Prisma.sql`ARRAY(
  SELECT json_build_object(
    'isApplied', TRUE,
    'badgeDefinition', json_build_object('name', d.name, 'title', d.title, 'url', d.url)
  )
  FROM "Badge" b JOIN "BadgeDefinition" d ON d.id = b."badgeDefId"
  WHERE b."userId" = u.id AND b."isApplied"
)`;
