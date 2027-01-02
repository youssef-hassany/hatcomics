import { prisma } from "@/lib/db";
import { ServiceError } from "@/lib/errors";
import type { FeedbackStats } from "@/lib/feedback";
import { RATING_STEPS } from "@/lib/ratings";
import { decodeTimeCursor, encodeTimeCursor } from "@/lib/time-cursor";

const PAGE_SIZE = 20;

const sender = { select: { username: true, fullname: true, photo: true } };

/** Query for one page, newest first, and one more item to know if there is a next page. */
function pageAfter(cursor: string | null) {
  const last = cursor ? decodeTimeCursor(cursor) : null;
  return {
    where: last
      ? { OR: [{ createdAt: { lt: last.at } }, { createdAt: last.at, id: { lt: last.id } }] }
      : undefined,
    orderBy: [{ createdAt: "desc" as const }, { id: "desc" as const }],
    take: PAGE_SIZE + 1,
  };
}

function toPage<T extends { id: string; createdAt: Date }>(rows: T[]) {
  const items = rows.slice(0, PAGE_SIZE);
  const last = items.at(-1);
  return {
    items,
    nextCursor: rows.length > PAGE_SIZE && last ? encodeTimeCursor(last.createdAt, last.id) : null,
  };
}

const mustExist = ({ count }: { count: number }) => {
  if (count === 0) throw new ServiceError(404, "It was already deleted.");
};

class FeedbackService {
  async sendFeedback(userId: string, { rating, content }: { rating?: number; content?: string }) {
    await prisma.feedback.create({ data: { userId, rating, content: content || null } });
  }

  async listFeedback(cursor: string | null) {
    return toPage(
      await prisma.feedback.findMany({
        ...pageAfter(cursor),
        select: { id: true, rating: true, content: true, createdAt: true, user: sender },
      }),
    );
  }

  async getStats(): Promise<FeedbackStats> {
    // Counting content skips the empty ones
    const groups = await prisma.feedback.groupBy({ by: ["rating"], _count: { _all: true, content: true } });
    const ratingCounts = RATING_STEPS.map(
      (step) => groups.find(({ rating }) => rating === step)?._count._all ?? 0,
    );
    const rated = ratingCounts.reduce((sum, count) => sum + count, 0);
    const stars = ratingCounts.reduce((sum, count, i) => sum + count * RATING_STEPS[i], 0);
    return {
      total: groups.reduce((sum, { _count }) => sum + _count._all, 0),
      written: groups.reduce((sum, { _count }) => sum + _count.content, 0),
      rated,
      average: rated ? stars / rated : null,
      ratingCounts,
    };
  }

  async deleteFeedback(id: string) {
    mustExist(await prisma.feedback.deleteMany({ where: { id } }));
  }

  /** `userId` is null for an anonymous suggestion, so nothing links it to its sender. */
  async sendSuggestion(userId: string | null, content: string) {
    await prisma.suggestion.create({ data: { userId, content } });
  }

  async listSuggestions(cursor: string | null) {
    const [rows, total] = await Promise.all([
      prisma.suggestion.findMany({
        ...pageAfter(cursor),
        select: { id: true, content: true, createdAt: true, user: sender },
      }),
      prisma.suggestion.count(),
    ]);
    return { ...toPage(rows), total };
  }

  async deleteSuggestion(id: string) {
    mustExist(await prisma.suggestion.deleteMany({ where: { id } }));
  }
}

export const feedbackService = new FeedbackService();
