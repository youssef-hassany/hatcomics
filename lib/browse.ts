import "server-only";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/slug";

export { slugify };

/*
 * Data for the public browse pages (/browse, /characters/[slug]). They are
 * rendered on the server, need no account, and exist so search engines and
 * AI assistants can find comics by publisher and by character.
 */

export type BrowseComic = {
  id: string;
  name: string;
  publisher: string;
  image: string | null;
  authors: string[];
  characters: string[];
  averageRating: number | null;
  totalReviews: number;
  numberOfIssues: number;
  isBeginnerFriendly: boolean;
  isGraphicNovel: boolean;
  ongoing: boolean;
};

/** Every comic, cached for an hour; empty if the DB is unreachable. */
export const getAllComics = unstable_cache(
  async (): Promise<BrowseComic[]> => {
    try {
      return await prisma.comic.findMany({
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          publisher: true,
          image: true,
          authors: true,
          characters: true,
          averageRating: true,
          totalReviews: true,
          numberOfIssues: true,
          isBeginnerFriendly: true,
          isGraphicNovel: true,
          ongoing: true,
        },
      });
    } catch (error) {
      console.error("Browse query failed:", error);
      return [];
    }
  },
  ["browse-comics"],
  { revalidate: 3600 },
);

/** Pages for characters in fewer comics would be too thin to be useful. */
export const MIN_CHARACTER_COMICS = 2;

export type Character = { slug: string; name: string; comics: BrowseComic[] };

/** Characters by slug, each with its comics; the most common spelling wins. */
export function characterIndex(comics: BrowseComic[]): Map<string, Character> {
  type Entry = { names: Map<string, number>; comics: BrowseComic[] };
  const bySlug = new Map<string, Entry>();
  for (const comic of comics) {
    const seen = new Set<string>();
    for (const raw of comic.characters) {
      const name = raw.trim();
      const slug = slugify(name);
      if (!slug || seen.has(slug)) continue;
      seen.add(slug);
      const entry: Entry = bySlug.get(slug) ?? { names: new Map(), comics: [] };
      entry.names.set(name, (entry.names.get(name) ?? 0) + 1);
      entry.comics.push(comic);
      bySlug.set(slug, entry);
    }
  }
  const index = new Map<string, Character>();
  for (const [slug, { names, comics }] of bySlug) {
    const name = [...names.entries()].sort((a, b) => b[1] - a[1])[0][0];
    index.set(slug, { slug, name, comics });
  }
  return index;
}

/** Characters with enough comics for their own page, most comics first. */
export function characterList(comics: BrowseComic[]): Character[] {
  return [...characterIndex(comics).values()]
    .filter((c) => c.comics.length >= MIN_CHARACTER_COMICS)
    .sort((a, b) => b.comics.length - a.comics.length || a.name.localeCompare(b.name));
}

/** Highest rated first (rated before unrated), then most reviewed, then name. */
export const byRating = (a: BrowseComic, b: BrowseComic) =>
  (b.averageRating ?? -1) - (a.averageRating ?? -1) ||
  b.totalReviews - a.totalReviews ||
  a.name.localeCompare(b.name);
