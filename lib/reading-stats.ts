import { averageRating, countRatings } from "@/lib/ratings";

/*
 * What someone has read, worked out from their ratings: the site has no other
 * record of reading. Pure functions, safe to import from server and client code.
 */

/** Months as "2026-02", both included. A missing end is open. */
export type Period = { from?: string; to?: string };

export type RatedReview = {
  rating: number;
  createdAt: Date;
  comic: { id: string; name: string; image: string | null; numberOfIssues: number; characters: string[] };
  /** Null when the rating is for the whole comic. */
  release: { id: string; releaseType: string; title: string; coverImage: string | null } | null;
};

export type TopRated = { title: string; image: string | null; rating: number; path: string };

export type ReadingStats = {
  issues: number;
  /** Different comics with at least one rating in the period. */
  titles: number;
  /** Volumes, TPBs, omnibuses… The site doesn't know how many issues they hold. */
  editions: number;
  /** Most read first. */
  characters: { name: string; issues: number }[];
  ratings: number;
  average: number | null;
  /** Ratings given at each half star, see RATING_STEPS. */
  ratingCounts: number[];
  topRated: TopRated[];
};

const MONTH = /^20\d\d-(0[1-9]|1[0-2])$/;
const TOP_RATED = 5;

/** Reads ?from= and ?to=. Anything that isn't a month is ignored, and a backwards range is turned around. */
export function parsePeriod(from: unknown, to: unknown): Period {
  const month = (value: unknown) => (typeof value === "string" && MONTH.test(value) ? value : undefined);
  const start = month(from);
  const end = month(to);
  return start && end && start > end ? { from: end, to: start } : { from: start, to: end };
}

export const yearPeriod = (year: number): Period => ({ from: `${year}-01`, to: `${year}-12` });

/** "?from=2025-12&to=2026-02", or "" for all time. */
export function periodQuery({ from, to }: Period): string {
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  return params.size ? `?${params}` : "";
}

/** "2026-02" → "Feb 2026" */
export const monthLabel = (month: string) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

const wholeYear = ({ from, to }: Period) =>
  from?.endsWith("-01") && to?.endsWith("-12") && from.slice(0, 4) === to.slice(0, 4) ? from.slice(0, 4) : null;

/** "All time", "2026", "Feb 2026" or "Dec 2025 – Feb 2026". */
export function periodLabel(period: Period): string {
  const { from, to } = period;
  if (!from && !to) return "All time";
  if (!from) return `Until ${monthLabel(to!)}`;
  if (!to) return `Since ${monthLabel(from)}`;
  if (from === to) return monthLabel(from);
  return wholeYear(period) ?? `${monthLabel(from)} – ${monthLabel(to)}`;
}

/** The period inside a sentence: " in 2026", " from Dec 2025 to Feb 2026", or "" for all time. */
function periodPhrase(period: Period): string {
  const { from, to } = period;
  if (!from && !to) return "";
  if (!from) return ` until ${monthLabel(to!)}`;
  if (!to) return ` since ${monthLabel(from)}`;
  if (from === to) return ` in ${monthLabel(from)}`;
  const year = wholeYear(period);
  return year ? ` in ${year}` : ` from ${monthLabel(from)} to ${monthLabel(to)}`;
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

/** "I read 120 issues across 14 comics in 2026", for share text and link previews. */
export function statsSentence(who: string, stats: ReadingStats, period: Period): string {
  const comics = plural(stats.titles, "comic");
  const what = stats.issues > 0 ? `${plural(stats.issues, "issue")} across ${comics}` : comics;
  return `${who} read ${what}${periodPhrase(period)}`;
}

/**
 * Counts what was read in `period`. `reviews` must be all of the person's reviews,
 * oldest first, whatever the period is.
 *
 * Rating a whole comic counts all of its issues, rating one issue counts that issue.
 * Nothing counts twice: rating 3 issues and later the whole 10-issue comic adds 3,
 * then 7, so separate periods always add up to all time.
 */
export function computeReadingStats(reviews: RatedReview[], { from, to }: Period): ReadingStats {
  const readOf = new Map<string, { issues: number; whole: boolean }>();
  const titles = new Set<string>();
  const characters = new Map<string, { name: string; issues: number }>();
  const rated: RatedReview[] = [];
  let issues = 0;
  let editions = 0;

  for (const review of reviews) {
    const { comic, release } = review;
    const read = readOf.get(comic.id) ?? { issues: 0, whole: false };
    readOf.set(comic.id, read);

    let added = 0;
    if (!release) {
      if (!read.whole) added = Math.max(0, comic.numberOfIssues - read.issues);
      read.whole = true;
    } else if (release.releaseType === "issue" && !read.whole) {
      added = 1;
    }
    read.issues += added;

    const month = review.createdAt.toISOString().slice(0, 7);
    if ((from && month < from) || (to && month > to)) continue;

    rated.push(review);
    titles.add(comic.id);
    issues += added;
    if (release && release.releaseType !== "issue") editions++;
    if (added === 0) continue;
    // Names are typed by hand: "Spider-Man" and "spider-man " are one character
    const names = new Map(comic.characters.map((name) => [name.trim().toLowerCase(), name.trim()]));
    for (const [key, name] of names) {
      if (!key) continue;
      const entry = characters.get(key) ?? { name, issues: 0 };
      entry.issues += added;
      characters.set(key, entry);
    }
  }

  const ratings = rated.map(({ rating }) => rating);
  return {
    issues,
    titles: titles.size,
    editions,
    characters: [...characters.values()].sort((a, b) => b.issues - a.issues || a.name.localeCompare(b.name)),
    ratings: ratings.length,
    average: averageRating(ratings),
    ratingCounts: countRatings(ratings),
    topRated: [...rated]
      .sort((a, b) => b.rating - a.rating || b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, TOP_RATED)
      .map(({ comic, release, rating }) => ({
        title: release?.title ?? comic.name,
        image: release?.coverImage ?? comic.image,
        rating,
        path: release ? `/comics/${comic.id}/releases/${release.id}` : `/comics/${comic.id}`,
      })),
  };
}
