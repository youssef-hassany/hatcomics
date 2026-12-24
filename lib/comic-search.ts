/**
 * Text matching for the comics search. Spaces, punctuation, accents and capitals
 * don't count, so "ironman", "iron man" and "Iron-Man" all find each other.
 */

/** Lower-cased, without accents or apostrophes. */
const fold = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/[\p{M}'’`]/gu, "")
    .toLowerCase()
    .trim();

const wordsOf = (text: string) => fold(text).match(/[\p{L}\p{N}]+/gu) ?? [];

/**
 * Index of the word where `query` (its words joined together) starts, or -1.
 * Starting on a word keeps "ironman" from matching across unrelated letters.
 */
const findAtWord = (words: string[], query: string) =>
  query ? words.findIndex((_, i) => words.slice(i).join("").startsWith(query)) : -1;

/** Whether `query` appears in `text`, however either one is spaced. */
export const textMatches = (text: string, query: string) =>
  findAtWord(wordsOf(text), wordsOf(query).join("")) !== -1 || fold(text).includes(fold(query));

type Searchable = { name: string; characters: string[] };

/** How well a comic matches a search; lower is better. */
const Rank = {
  ExactTitle: 0,
  TitleStart: 1,
  TitlePhrase: 2,
  /** Every word is in the title, in any order: "batman owls". */
  TitleWords: 3,
  /** Inside a word of the title: "man" in "Batman". */
  TitlePart: 4,
  Character: 5,
} as const;

// Shorter searches would match a character in nearly every comic.
const MIN_CHARACTER_QUERY = 3;

function rankTitle(title: string, query: string): number | null {
  const queryWords = wordsOf(query);
  const joined = queryWords.join("");
  const words = wordsOf(title);
  // "walking dead" is an exact match for "The Walking Dead"
  const variants = words[0] === "the" && words.length > 1 ? [words, words.slice(1)] : [words];

  if (joined && variants.some((v) => v.join("") === joined)) return Rank.ExactTitle;
  if (variants.some((v) => findAtWord(v, joined) === 0)) return Rank.TitleStart;
  if (findAtWord(words, joined) > 0) return Rank.TitlePhrase;
  if (joined && queryWords.every((q) => words.some((w) => w.startsWith(q)))) return Rank.TitleWords;
  if (fold(title).includes(fold(query))) return Rank.TitlePart;
  return null;
}

function rankComic(comic: Searchable, query: string): number | null {
  const titleRank = rankTitle(comic.name, query);
  if (titleRank !== null) return titleRank;

  const joined = wordsOf(query).join("");
  const hasCharacter =
    joined.length >= MIN_CHARACTER_QUERY &&
    comic.characters.some((character) => findAtWord(wordsOf(character), joined) !== -1);
  return hasCharacter ? Rank.Character : null;
}

/**
 * The comics that match `query` by title or character. Title matches always come
 * before comics that only feature the character. With `keepOrder` each of those
 * two groups stays in the order it came in (the user picked a sort); otherwise
 * the closest titles come first.
 */
export function searchComics<T extends Searchable>(
  comics: T[],
  query: string,
  { keepOrder = false } = {},
): T[] {
  return comics
    .flatMap((comic) => {
      const rank = rankComic(comic, query);
      if (rank === null) return [];
      return [{ comic, order: keepOrder ? Number(rank === Rank.Character) : rank }];
    })
    .sort((a, b) => a.order - b.order)
    .map(({ comic }) => comic);
}
