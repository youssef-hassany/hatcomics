import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { appliedBadges } from "@/lib/badges";
import { THOUGHT_RELEASE_SELECT } from "@/lib/release";
import { serializeReview } from "@/lib/review-serializer";
import {
  OTHER_KINDS,
  buildPage,
  mergeLines,
  type FeedCard,
  type FeedCursor,
  type FeedKind,
  type FeedPosition,
  type FeedRef,
} from "@/lib/feed";

export type FeedTab = "for-you" | "following";

const PAGE_SIZE = 15;
/** Refs read from each table. More than a page, because ratings share cards. */
const WINDOW = 60;
/** "For you" shows something else after this many review cards in a row. */
const MIX_AFTER = 4;
/** Things shown on a card of ratings, thoughts or new comics; the rest is only counted. */
const COVERS = 6;
const READERS = 6;

const authorSelect = {
  id: true,
  fullname: true,
  username: true,
  photo: true,
  points: true,
  role: true,
  badges: appliedBadges,
} as const;

/*
 * The database is far from the server, so what counts is how many queries wait
 * for each other. A page takes two steps: one query for the refs, then every
 * table the cards need at the same time (no nested relations, which Prisma
 * loads one after another).
 */

/** The newest refs of each kind. `followerId`: only by people they follow. */
async function readRefs(cursor: FeedCursor, followerId: string | null) {
  const read = (
    kind: FeedKind,
    table: Prisma.Sql,
    position: FeedPosition | null,
    { author, where = Prisma.empty, extra }: { author?: Prisma.Sql; where?: Prisma.Sql; extra?: Prisma.Sql },
  ) => {
    const by =
      followerId && author
        ? Prisma.sql`AND ${author} IN (SELECT "followingId" FROM "Follow" WHERE "followerId" = ${followerId})`
        : Prisma.empty;
    return Prisma.sql`(
      SELECT ${kind}::text AS kind, id, "createdAt" AS at, ${author ?? Prisma.sql`NULL`} AS "userId",
        ${extra ?? Prisma.sql`FALSE AS "ratingOnly", NULL AS "comicId", NULL AS "releaseId"`}
      FROM ${table}
      WHERE ${isAfter(position, kind)} ${where} ${by}
      ORDER BY "createdAt" DESC, id COLLATE "C" DESC
      LIMIT ${WINDOW}
    )`;
  };

  const user = Prisma.sql`"userId"`;
  const creator = Prisma.sql`"createdBy"`;
  const { reviews, others } = cursor;
  const parts = [
    read("review", Prisma.sql`"Review"`, reviews, {
      author: user,
      extra: Prisma.sql`COALESCE(description, '') !~ '[^[:space:]]' AS "ratingOnly", "comicId", "releaseId"`,
    }),
    read("thought", Prisma.sql`"Post"`, others, {
      author: user,
      where: Prisma.sql`AND NOT "isDraft" AND "comicId" IS NOT NULL`,
      extra: Prisma.sql`FALSE AS "ratingOnly", "comicId", "releaseId"`,
    }),
    read("post", Prisma.sql`"Post"`, others, {
      author: user,
      where: Prisma.sql`AND NOT "isDraft" AND "comicId" IS NULL`,
    }),
    read("roadmap", Prisma.sql`"Roadmap"`, others, { author: creator, where: Prisma.sql`AND "isPublic"` }),
    read("list", Prisma.sql`"List"`, others, { author: creator }),
  ];
  // New comics are nobody's, so they are not in "following"
  if (!followerId) parts.push(read("comic", Prisma.sql`"Comic"`, others, {}));

  const refs = await prisma.$queryRaw<FeedRef[]>(Prisma.join(parts, " UNION ALL "));
  const of = (kind: FeedKind) => refs.filter((ref) => ref.kind === kind);
  return {
    reviews: mergeLines([of("review")], WINDOW),
    others: mergeLines(OTHER_KINDS.map(of), WINDOW),
  };
}

/** SQL for "comes after this position in its line"; the same order as compareRefs. */
function isAfter(position: FeedPosition | null, kind: FeedKind) {
  if (!position) return Prisma.sql`TRUE`;
  const at = Prisma.sql`${position.at.toISOString()}::timestamp`; // the columns hold UTC
  if (kind < position.kind) return Prisma.sql`"createdAt" <= ${at}`;
  if (kind > position.kind) return Prisma.sql`"createdAt" < ${at}`;
  return Prisma.sql`"createdAt" <= ${at} AND ("createdAt" < ${at} OR id COLLATE "C" < ${position.id})`;
}

/** Loads rows by id, or skips the query when there are none. */
async function load<T extends { id: string }>(
  ids: (string | null | undefined)[],
  query: (where: { id: { in: string[] } }) => Promise<T[]>,
) {
  const wanted = [...new Set(ids.filter((id): id is string => !!id))];
  const rows = wanted.length ? await query({ id: { in: wanted } }) : [];
  return new Map(rows.map((row) => [row.id, row]));
}

/** Loads what the cards show. Anything deleted since its ref was read is left out. */
async function loadCards(cards: FeedCard[], viewerId: string) {
  const shown = cards.flatMap((card) => ("refs" in card ? card.refs.slice(0, COVERS) : [card.ref]));
  const idsOf = (...kinds: FeedKind[]) =>
    shown.filter((ref) => kinds.includes(ref.kind)).map((ref) => ref.id);
  const reviewIds = idsOf("review");
  const postIds = idsOf("post");
  const reactions = { select: { likes: true, comments: true } } as const;
  const contents = { select: { entries: true, likes: true, comments: true } } as const;

  const [users, comics, releases, reviews, posts, roadmaps, lists, likes, bookmarks] = await Promise.all([
    load(shown.map((ref) => ref.userId), (where) =>
      prisma.user.findMany({ where, select: authorSelect }),
    ),
    load([...idsOf("comic"), ...shown.map((ref) => ref.comicId)], (where) =>
      prisma.comic.findMany({ where }),
    ),
    load(shown.map((ref) => ref.releaseId), (where) =>
      prisma.release.findMany({ where, select: { ...THOUGHT_RELEASE_SELECT, coverImage: true } }),
    ),
    load(reviewIds, (where) => prisma.review.findMany({ where, include: { _count: reactions } })),
    load(idsOf("post", "thought"), (where) =>
      prisma.post.findMany({
        where,
        select: {
          id: true,
          title: true,
          content: true,
          attachments: true,
          createdAt: true,
          hasSpoiler: true,
          _count: { select: { bookmarks: true, likes: true, comments: true } },
        },
      }),
    ),
    load(idsOf("roadmap"), (where) =>
      prisma.roadmap.findMany({
        where,
        select: { id: true, title: true, description: true, image: true, createdAt: true, _count: contents },
      }),
    ),
    load(idsOf("list"), (where) =>
      prisma.list.findMany({ where, select: { id: true, title: true, image: true, _count: contents } }),
    ),
    prisma.like.findMany({
      where: { userId: viewerId, OR: [{ reviewId: { in: reviewIds } }, { postId: { in: postIds } }] },
      select: { userId: true, reviewId: true, postId: true },
    }),
    postIds.length
      ? prisma.bookmark.findMany({
          where: { userId: viewerId, postId: { in: postIds } },
          select: { postId: true },
        })
      : [],
  ]);

  const liked = new Set(likes.map((like) => like.reviewId ?? like.postId));
  const bookmarked = new Set(bookmarks.map((bookmark) => bookmark.postId));

  const content = (ref: FeedRef) => {
    const user = users.get(ref.userId ?? "");
    const comic = comics.get(ref.kind === "comic" ? ref.id : (ref.comicId ?? ""));
    const release = releases.get(ref.releaseId ?? "") ?? null;
    if (ref.kind === "comic") return comic;
    if (!user) return;
    const about = comic && { id: comic.id, name: comic.name, image: comic.image, publisher: comic.publisher };

    switch (ref.kind) {
      case "review": {
        const review = reviews.get(ref.id);
        return (
          review &&
          about &&
          serializeReview({
            ...review,
            user,
            comic: about,
            release,
            likes: liked.has(ref.id) ? [{ userId: viewerId }] : [],
          })
        );
      }
      case "thought": {
        const thought = posts.get(ref.id);
        return thought && about && { ...thought, user, comic: about, release };
      }
      case "post": {
        const post = posts.get(ref.id);
        if (!post) return;
        const { id, title, _count } = post;
        return {
          id,
          title,
          user,
          _count,
          isLikedByCurrentUser: liked.has(id),
          isBookmarked: bookmarked.has(id),
        };
      }
      case "roadmap": {
        const roadmap = roadmaps.get(ref.id);
        return roadmap && { ...roadmap, creator: user };
      }
      case "list": {
        const list = lists.get(ref.id);
        return list && { ...list, creator: user };
      }
    }
  };

  return cards.flatMap((card): object[] => {
    if ("refs" in card) {
      const data = card.refs.slice(0, COVERS).map(content).filter(Boolean);
      const { id, at } = card.refs[0];
      return data.length ? [{ type: card.type, id, at, count: card.refs.length, data }] : [];
    }
    const data = content(card.ref);
    return data ? [{ type: card.type, id: card.ref.id, at: card.ref.at, data }] : [];
  });
}

class FeedService {
  /** One page of the home feed, and the cursor of the next (null at the end). */
  async getPage(userId: string, tab: FeedTab, cursor: FeedCursor) {
    const lines = await readRefs(cursor, tab === "following" ? userId : null);
    const { cards, next } = buildPage(lines, cursor, {
      size: PAGE_SIZE,
      mixAfter: tab === "for-you" ? MIX_AFTER : undefined,
    });
    if (cards.length) return { items: await loadCards(cards, userId), next, followsNobody: false };

    const followsNobody =
      tab === "following" && !(await prisma.follow.findFirst({ where: { followerId: userId } }));
    return { items: [], next, followsNobody };
  }

  /** Top readers the user doesn't follow yet. */
  async readersToFollow(userId: string) {
    return prisma.user.findMany({
      where: {
        id: { not: userId },
        isBanned: false,
        role: { not: "owner" }, // left out of the leaderboard too
        points: { gt: 0 },
        followers: { none: { followerId: userId } },
      },
      select: authorSelect,
      orderBy: { points: "desc" },
      take: READERS,
    });
  }
}

export const feedService = new FeedService();
