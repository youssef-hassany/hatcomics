/*
 * The home feed's order: which items make up a page, and where the next page
 * starts. Works on small refs (id, author, date) and never touches the
 * database; services/feed.service.ts reads the refs and loads the cards.
 *
 * Refs wait in two lines, each newest first: reviews, and everything else.
 * A page takes the newer of the two heads each time, so it reads by date. The
 * "for you" tab also sets `mixAfter`: after that many review cards in a row the
 * next card comes from the other line, so ratings can't bury a post.
 */

export type FeedKind = "comic" | "list" | "post" | "review" | "roadmap" | "thought";

/** Everything but reviews, which get a line of their own. */
export const OTHER_KINDS = ["comic", "list", "post", "roadmap", "thought"] as const;

export interface FeedRef {
  kind: FeedKind;
  id: string;
  at: Date;
  /** Null for new comics, which have no author. */
  userId: string | null;
  /** A review with no text: gets a small card, and shares it with its neighbours. */
  ratingOnly?: boolean;
  /** What it's about, for reviews and thoughts. */
  comicId?: string | null;
  releaseId?: string | null;
}

/** The last ref taken from a line; the next page continues after it. */
export interface FeedPosition {
  at: Date;
  kind: FeedKind;
  id: string;
}

export interface FeedCursor {
  reviews: FeedPosition | null;
  others: FeedPosition | null;
  /** Review cards in a row at the end of the last page, so mixing carries on. */
  run: number;
}

/** One line's refs, newest first. `more`: the database has older ones too. */
export interface FeedLine {
  refs: FeedRef[];
  more: boolean;
}

export type FeedCard =
  | { type: "review" | "thought" | "post" | "roadmap" | "list"; ref: FeedRef }
  /** Ratings without text by one reader, their thoughts on one comic, or comics added together. */
  | { type: "ratings" | "thoughts" | "comics"; refs: FeedRef[] };

export const FIRST_PAGE: FeedCursor = { reviews: null, others: null, run: 0 };

const HOUR = 60 * 60 * 1000;
const RATINGS_WINDOW = 12 * HOUR;
const THOUGHTS_WINDOW = 24 * HOUR;
const COMICS_WINDOW = 24 * HOUR;

/** Newest first. The kind and id only settle ties, so the order never varies. */
export const compareRefs = (a: FeedPosition, b: FeedPosition) =>
  b.at.getTime() - a.at.getTime() ||
  (a.kind === b.kind ? 0 : a.kind < b.kind ? 1 : -1) ||
  (a.id === b.id ? 0 : a.id < b.id ? 1 : -1);

/** Joins lists that each hold their newest `limit` into the newest `limit` overall. */
export function mergeLines(lists: FeedRef[][], limit: number): FeedLine {
  const all = lists.flat().sort(compareRefs);
  return {
    refs: all.slice(0, limit),
    more: all.length > limit || lists.some((list) => list.length >= limit),
  };
}

/** Is this the kind of thing that shares its card with its neighbours? */
const isShared = ({ kind, ratingOnly }: FeedRef) => kind === "comic" || kind === "thought" || !!ratingOnly;

/** Can `next` share a card with the refs that started at `first`? */
function sharesCard(first: FeedRef, next: FeedRef) {
  const gap = first.at.getTime() - next.at.getTime();
  if (first.kind !== next.kind) return false;
  if (first.kind === "comic") return gap <= COMICS_WINDOW;
  if (first.userId !== next.userId) return false;
  if (first.kind === "thought") return first.comicId === next.comicId && gap <= THOUGHTS_WINDOW;
  return !!first.ratingOnly && !!next.ratingOnly && gap <= RATINGS_WINDOW;
}

export function buildPage(
  { reviews, others }: { reviews: FeedLine; others: FeedLine },
  cursor: FeedCursor,
  { size, mixAfter = Infinity }: { size: number; mixAfter?: number },
): { cards: FeedCard[]; next: FeedCursor | null } {
  const cards: FeedCard[] = [];
  const next: FeedCursor = { ...cursor };
  let r = 0;
  let o = 0;

  while (cards.length < size) {
    const review = reviews.refs[r];
    const other = others.refs[o];
    // A line that ran out here but not in the database: what comes next is
    // unknown, so the next page takes over.
    if ((!review && reviews.more) || (!other && others.more)) break;
    if (!review && !other) return { cards, next: null };

    const takeReview =
      !!review && (!other || (next.run < mixAfter && compareRefs(review, other) < 0));
    const line = takeReview ? reviews : others;
    const start = takeReview ? r : o;
    const first = line.refs[start];

    let end = start + 1;
    while (end < line.refs.length && sharesCard(first, line.refs[end])) end++;
    // The group may go on past what was read. Leave it to the next page, which
    // reads from its start, unless this page has nothing else to show.
    const mayGoOn = end === line.refs.length && line.more && isShared(first);
    if (mayGoOn && cards.length > 0) break;

    const refs = line.refs.slice(start, end);
    if (first.kind === "comic") cards.push({ type: "comics", refs });
    else if (first.ratingOnly) cards.push({ type: "ratings", refs });
    else if (refs.length > 1) cards.push({ type: "thoughts", refs });
    else cards.push({ type: first.kind, ref: first });

    const { at, kind, id } = refs[refs.length - 1];
    if (takeReview) {
      r = end;
      next.reviews = { at, kind, id };
      next.run++;
    } else {
      o = end;
      next.others = { at, kind, id };
      next.run = 0;
    }
  }

  const done =
    r >= reviews.refs.length && !reviews.more && o >= others.refs.length && !others.more;
  return { cards, next: done ? null : next };
}

/* ===== cursor in the url ===== */

const KINDS: readonly string[] = [...OTHER_KINDS, "review"];

const packPosition = (p: FeedPosition | null) => p && [p.at.getTime(), p.kind, p.id];

function unpackPosition(value: unknown): FeedPosition | null {
  if (value === null) return null;
  if (!Array.isArray(value)) throw new Error("Bad position");
  const [time, kind, id] = value;
  const at = new Date(typeof time === "number" ? time : NaN);
  if (Number.isNaN(at.getTime()) || !KINDS.includes(kind) || typeof id !== "string") {
    throw new Error("Bad position");
  }
  return { at, kind, id };
}

export const encodeCursor = (cursor: FeedCursor) =>
  Buffer.from(
    JSON.stringify([packPosition(cursor.reviews), packPosition(cursor.others), cursor.run]),
  ).toString("base64url");

/** Null when the text isn't a cursor. */
export function decodeCursor(text: string): FeedCursor | null {
  try {
    const [reviews, others, run] = JSON.parse(Buffer.from(text, "base64url").toString());
    if (!Number.isInteger(run) || run < 0) return null;
    return { reviews: unpackPosition(reviews), others: unpackPosition(others), run };
  } catch {
    return null;
  }
}
