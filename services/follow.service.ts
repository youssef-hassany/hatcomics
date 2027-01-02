import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { appliedBadgesSql } from "@/lib/badges-sql";
import { ServiceError } from "@/lib/errors";
import type { FollowKind, FollowListUser } from "@/types/User";

const PAGE_SIZE = 20;

/** For each list: the column that holds its owner, and the one that holds the people in it. */
const COLUMNS = {
  followers: { owner: Prisma.sql`f."followingId"`, person: Prisma.sql`f."followerId"` },
  following: { owner: Prisma.sql`f."followerId"`, person: Prisma.sql`f."followingId"` },
};

/** A page continues after its last follow: when it happened, and its id to settle ties. */
function afterCursor(cursor: string) {
  const [, at, id] = cursor.match(/^(\d{4}-\d\d-\d\dT[\d:.]+Z)_(\w+)$/) ?? [];
  if (!id || Number.isNaN(Date.parse(at))) throw new ServiceError(400, "Bad cursor");
  return Prisma.sql`AND (f."createdAt", f.id) < (${at}::timestamp, ${id})`; // the column holds UTC
}

type Row = Omit<FollowListUser, "followedAt"> & { followedAt: Date; followId?: string };

/**
 * One page of the people who follow someone, or whom they follow, newest first.
 * A single query also brings their badges and whether the viewer follows them;
 * asking that per person would take as many trips to the database as people.
 */
export async function listFollows(
  kind: FollowKind,
  username: string,
  viewerId: string | null,
  cursor: string | null,
) {
  const { owner, person } = COLUMNS[kind];

  // One more than a page, to know if there is a next one
  const rows = await prisma.$queryRaw<Row[]>`
    SELECT u.id, u.username, u.fullname, u.photo, u.points,
      u.role::text, -- as an enum, Prisma would first look its type up in the database
      f.id AS "followId", f."createdAt" AS "followedAt",
      u.id IS NOT DISTINCT FROM ${viewerId}::text AS "isOwnProfile",
      EXISTS (
        SELECT 1 FROM "Follow" mine WHERE mine."followerId" = ${viewerId}::text AND mine."followingId" = u.id
      ) AS "isFollowed",
      ${appliedBadgesSql} AS badges
    FROM "Follow" f
    JOIN "User" u ON u.id = ${person}
    WHERE ${owner} = (SELECT id FROM "User" WHERE username = ${username})
      ${cursor ? afterCursor(cursor) : Prisma.empty}
    ORDER BY f."createdAt" DESC, f.id DESC
    LIMIT ${PAGE_SIZE + 1}`;

  // An empty list and an unknown username look the same above
  if (rows.length === 0 && !(await prisma.user.findUnique({ where: { username }, select: { id: true } })))
    throw new ServiceError(404, "User not found");

  const page = rows.slice(0, PAGE_SIZE);
  const last = page.at(-1);
  const nextCursor =
    rows.length > PAGE_SIZE && last ? `${last.followedAt.toISOString()}_${last.followId}` : null;
  for (const row of page) delete row.followId;
  return { users: page, nextCursor };
}
