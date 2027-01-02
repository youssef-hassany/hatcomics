import { Prisma } from "@prisma/client";

/**
 * Text matching for the comics search, written as SQL so Postgres does the
 * searching. Spaces, punctuation, accents and capitals don't count, so
 * "ironman", "iron man" and "Iron-Man" all find each other.
 */

/** Combining accents (Latin, Hebrew, Arabic, Japanese) and apostrophes, for Postgres. */
const MARKS = "[\\u0300-\\u036F\\u0591-\\u05BD\\u0610-\\u061A\\u064B-\\u065F\\u0670\\u06D6-\\u06DC\\u20D0-\\u20FF\\u3099\\u309A'’`]";

/** Lower-cased, without accents or apostrophes. */
const fold = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/[\p{M}'’`]/gu, "")
    .toLowerCase()
    .trim();

/** The same as `fold`, for a column. */
const foldSql = (text: Prisma.Sql) =>
  Prisma.sql`lower(regexp_replace(normalize(${text}, NFKD), ${MARKS}, '', 'g'))`;

/** Folded text with one space between its words. Lines (see `linesOf`) stay apart. */
const wordsSql = (folded: Prisma.Sql) =>
  Prisma.sql`regexp_replace(${folded}, ${"[^[:alnum:]\\n]+"}, ' ', 'g')`;

/** A text[] column as one text with a line per item. */
const linesOf = (column: Prisma.Sql) => Prisma.sql`array_to_string(${column}, ${"\n"})`;

/** Where a word starts. Keeps "ironman" from matching across unrelated letters. */
const WORD_START = "(^|[ \\n])";

function parseQuery(query: string) {
  const folded = fold(query);
  const words = folded.match(/[\p{L}\p{N}]+/gu) ?? [];
  const joined = words.join("");
  return {
    folded,
    words,
    joined,
    /** Regex for the query however it is spaced: "i ?r ?o ?n"; null without letters or digits. */
    spaced: joined ? [...joined].join(" ?") : null,
  };
}

/** Whether any item of a text[] column contains `query`, however either one is spaced. */
export function anyMatches(column: Prisma.Sql, query: string) {
  const { folded, spaced } = parseQuery(query);
  const text = foldSql(linesOf(column));
  const contains = Prisma.sql`strpos(${text}, ${folded}) > 0`;
  return spaced ? Prisma.sql`(${contains} OR ${wordsSql(text)} ~ ${WORD_START + spaced})` : contains;
}

// Shorter searches would match a character in nearly every comic.
const MIN_CHARACTER_QUERY = 3;

/** The rank of comics that only feature a character; titles rank before it. */
export const CHARACTER_RANK = 5;

/**
 * How well a comic matches a search by title or character: lower is better,
 * NULL is no match.
 *   0  the exact title ("walking dead" is exact for "The Walking Dead")
 *   1  the title starts with it
 *   2  it is further on in the title
 *   3  every word is in the title, in any order: "batman owls"
 *   4  it is inside a word of the title: "man" in "Batman"
 *   5  a character's name
 */
export function searchRank(name: Prisma.Sql, characters: Prisma.Sql, query: string) {
  const { folded, words, joined, spaced } = parseQuery(query);
  const byWord = spaced
    ? Prisma.sql`
        WHEN title.words ~ ${`^ ?(the )?${spaced} ?$`} THEN 0
        WHEN title.words ~ ${`^ ?(the )?${spaced}`} THEN 1
        WHEN title.words ~ ${WORD_START + spaced} THEN 2
        WHEN ' ' || title.words LIKE ALL (${words.map((word) => `% ${word}%`)}) THEN 3`
    : Prisma.empty;
  const byCharacter =
    spaced && joined.length >= MIN_CHARACTER_QUERY
      ? Prisma.sql`WHEN ${wordsSql(foldSql(linesOf(characters)))} ~ ${WORD_START + spaced} THEN ${CHARACTER_RANK}`
      : Prisma.empty;

  // OFFSET 0 makes Postgres prepare each title once instead of once per WHEN
  return Prisma.sql`(
    SELECT CASE ${byWord}
        WHEN strpos(title.folded, ${folded}) > 0 THEN 4
        ${byCharacter}
      END
    FROM (
      SELECT folded, ${wordsSql(Prisma.sql`folded`)} AS words
      FROM (SELECT ${foldSql(name)} AS folded OFFSET 0) AS f
      OFFSET 0
    ) AS title
  )`;
}
