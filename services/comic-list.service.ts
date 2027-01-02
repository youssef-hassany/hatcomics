import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { CHARACTER_RANK, anyMatches, searchRank } from "@/lib/comic-search";
import type { ComicCardData } from "@/types/Comic";

const PAGE_SIZE = 20;

const LENGTHS = {
  short: Prisma.sql`c."numberOfIssues" BETWEEN 1 AND 12`,
  medium: Prisma.sql`c."numberOfIssues" BETWEEN 13 AND 30`,
  long: Prisma.sql`c."numberOfIssues" > 30`,
};

const SORTS = {
  "A-Z": Prisma.sql`c.name ASC`,
  "Z-A": Prisma.sql`c.name DESC`,
  rating: Prisma.sql`c."averageRating" DESC NULLS LAST, c."totalReviews" DESC`,
};

export type ComicListQuery = {
  page: number;
  /** Searches titles and characters. */
  name?: string;
  character?: string;
  author?: string;
  publisher?: string;
  /** Only comics with a reading link in this language. */
  language?: string;
  isBeginnerFriendly?: boolean;
  isIndie?: boolean;
  longevity?: string;
  /** Anything but a known sort means newest first, or best match in a search. */
  sortBy?: string;
};

const pick = (options: Record<string, Prisma.Sql>, key?: string) =>
  key && Object.hasOwn(options, key) ? options[key] : undefined;

/**
 * One page of comics. Postgres filters, sorts, counts and cuts the page in a
 * single query, so only the comics on that page leave the database. A page past
 * the end gives the last one.
 */
export async function listComics(query: ComicListQuery) {
  const name = query.name?.trim();
  const character = query.character?.trim();
  const author = query.author?.trim();
  const publisher = query.publisher?.trim();

  const where = [Prisma.sql`TRUE`];
  if (character) where.push(anyMatches(Prisma.sql`c.characters`, character));
  if (author) where.push(anyMatches(Prisma.sql`c.authors`, author));
  if (publisher) where.push(Prisma.sql`strpos(lower(c.publisher), lower(${publisher})) > 0`);
  if (query.isBeginnerFriendly !== undefined)
    where.push(Prisma.sql`c."isBeginnerFriendly" = ${query.isBeginnerFriendly}`);
  if (query.isIndie !== undefined) where.push(Prisma.sql`c."isIndie" = ${query.isIndie}`);
  if (query.language)
    where.push(Prisma.sql`c.id IN (SELECT "comicId" FROM "ReadingLink" WHERE language = ${query.language})`);
  const length = pick(LENGTHS, query.longevity);
  if (length) where.push(length);

  const sort = pick(SORTS, query.sortBy);
  const rank = name ? searchRank(Prisma.sql`c.name`, Prisma.sql`c.characters`, name) : Prisma.sql`0`;
  // With a chosen sort a search only keeps title matches before character matches
  const group = sort ? Prisma.sql`(rank = ${CHARACTER_RANK})` : Prisma.sql`rank`;

  const rows = await prisma.$queryRaw<(ComicCardData & { total?: number; currentPage?: number })[]>`
    WITH matches AS (
      SELECT c.id,
        -- The id settles ties, so no comic shows up on two pages
        row_number() OVER (ORDER BY ${group}, ${sort ?? Prisma.sql`c."createdAt" DESC`}, c.id) AS position
      FROM "Comic" c
      CROSS JOIN LATERAL (SELECT ${rank} AS rank OFFSET 0) AS search
      WHERE rank IS NOT NULL AND ${Prisma.join(where, " AND ")}
    ),
    page AS (
      SELECT count(*)::int AS total, LEAST(${query.page}, ceil(count(*) / ${PAGE_SIZE}::numeric))::int AS number
      FROM matches
    )
    SELECT c.id, c.name, c.description, c.publisher, c.image, c."numberOfIssues", c."isBeginnerFriendly",
      c."isGraphicNovel", c.ongoing, c."totalReviews", c."averageRating",
      page.total, page.number AS "currentPage"
    FROM page
    JOIN matches m ON m.position > (page.number - 1) * ${PAGE_SIZE} AND m.position <= page.number * ${PAGE_SIZE}
    JOIN "Comic" c ON c.id = m.id
    ORDER BY m.position`;

  const { total = 0, currentPage = 1 } = rows[0] ?? {};
  for (const row of rows) {
    delete row.total;
    delete row.currentPage;
  }
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  return {
    comics: rows as ComicCardData[],
    total,
    currentPage,
    totalPages,
    pageSize: PAGE_SIZE,
    hasNextPage: currentPage < totalPages,
  };
}
