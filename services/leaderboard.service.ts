import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { appliedBadgesSql } from "@/lib/badges-sql";
import { ServiceError } from "@/lib/errors";
import type { RankedUser } from "@/types/User";

const PAGE_SIZE = 20;

/** A page continues after its last person: their points, and their id to settle ties. */
function afterCursor(cursor: string) {
  const [, points, id] = cursor.match(/^(-?\d{1,9})_(\w+)$/) ?? [];
  if (!id) throw new ServiceError(400, "Bad cursor");
  return Prisma.sql`WHERE m.points < ${Number(points)} OR (m.points = ${Number(points)} AND m.id > ${id})`;
}

/**
 * One page of everyone but the owner, most points first. `search` keeps people
 * whose name or username contains it, each with their place on the whole board.
 * `total` counts everyone that matches, on all pages.
 */
export async function listTopUsers(search: string, cursor: string | null) {
  const text = search.trim().replace(/^@/, "");
  const matching = text
    ? Prisma.sql`WHERE strpos(lower(username), lower(${text})) > 0 OR strpos(lower(fullname), lower(${text})) > 0`
    : Prisma.empty;

  // One more than a page, to know if there is a next one
  const rows = await prisma.$queryRaw<(RankedUser & { total?: number })[]>`
    WITH board AS (
      SELECT id, username, fullname, points, row_number() OVER (ORDER BY points DESC, id)::int AS rank
      FROM "User"
      WHERE role <> 'owner'
    ),
    matches AS MATERIALIZED (SELECT id, points, rank FROM board ${matching})
    SELECT u.id, u.username, u.fullname, u.photo, u.points, m.rank,
      u.role::text, -- as an enum, Prisma would first look its type up in the database
      ${appliedBadgesSql} AS badges,
      (SELECT count(*)::int FROM matches) AS total
    FROM matches m
    JOIN "User" u ON u.id = m.id
    ${cursor ? afterCursor(cursor) : Prisma.empty}
    ORDER BY m.rank
    LIMIT ${PAGE_SIZE + 1}`;

  const total = rows[0]?.total ?? 0;
  const page = rows.slice(0, PAGE_SIZE);
  const last = page.at(-1);
  for (const row of page) delete row.total;
  return {
    users: page,
    total,
    nextCursor: rows.length > PAGE_SIZE && last ? `${last.points}_${last.id}` : null,
  };
}
