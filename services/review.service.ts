import { prisma } from "@/lib/db";
import { removeMedia } from "@/lib/media";
import { mediaService } from "@/services/media.service";
import { ServiceError } from "@/lib/errors";
import paginate from "@/lib/pagination";
import { reviewInclude, serializeReview } from "@/lib/review-serializer";
import { notificationService } from "@/services/notification.service";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { announce } from "@/lib/indexnow";

const POINTS_PER_REVIEW = 2;

const createReviewSchema = z.object({
  comicId: z.string().min(1),
  releaseId: z
    .string()
    .min(1)
    .nullish()
    .transform((v) => v ?? null),
  rating: z.coerce
    .number()
    .refine((r) => r >= 0.5 && r <= 5 && Number.isInteger(r * 2), {
      message: "Rating must be between 0.5 and 5 stars in 0.5 increments",
    }),
  description: z.string().trim().max(5000).optional(),
  spoiler: z.boolean().optional(),
});

// Recomputes the stats of ONE level from the source of truth:
// releaseId = null -> title-level reviews -> Comic stats
// releaseId = "x"  -> that release's reviews -> Release stats
async function recalcStats(
  tx: Prisma.TransactionClient,
  comicId: string,
  releaseId: string | null,
) {
  const agg = await tx.review.aggregate({
    where: { comicId, releaseId },
    _avg: { rating: true },
    _count: { rating: true },
  });

  const stats = {
    averageRating: agg._avg.rating, // null when there are no reviews
    totalReviews: agg._count.rating,
  };

  if (releaseId) {
    await tx.release.update({ where: { id: releaseId }, data: stats });
  } else {
    await tx.comic.update({ where: { id: comicId }, data: stats });
  }

  return stats;
}

class ReviewService {
  // Global feed: title-level and release-level reviews together
  async listFeed(userId: string, page: number) {
    const result = await paginate({
      model: "review",
      include: reviewInclude(userId),
      orderBy: { createdAt: "desc" },
      page,
    });

    return {
      data: result.data.map((review: any) => serializeReview(review)),
      hasNextPage: result.meta.hasNextPage,
      currentPage: result.meta.currentPage,
      totalPages: result.meta.totalPages,
    };
  }

  // releaseId = null -> title-level reviews only
  async listByComic(
    userId: string | null,
    comicId: string,
    releaseId: string | null,
  ) {
    const rows = await prisma.review.findMany({
      where: { comicId, releaseId },
      include: reviewInclude(userId),
      orderBy: { createdAt: "desc" },
    });

    return rows.map((row) => serializeReview(row));
  }

  async getById(userId: string, id: string) {
    const row = await prisma.review.findUnique({
      where: { id },
      include: reviewInclude(userId),
    });
    if (!row) throw new ServiceError(404, "Review not found");

    return serializeReview(row);
  }

  async create(userId: string, body: unknown) {
    const parsed = createReviewSchema.safeParse(body);
    if (!parsed.success) {
      throw new ServiceError(400, "Invalid data", parsed.error.flatten());
    }
    const { comicId, releaseId, rating, description, spoiler } = parsed.data;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!user) {
      throw new ServiceError(401, "User not authenticated or doesn't exist");
    }

    if (releaseId) {
      // the release must belong to the comic we're saving on the review
      const release = await prisma.release.findUnique({
        where: { id: releaseId },
        select: { comicId: true },
      });
      if (!release || release.comicId !== comicId) {
        throw new ServiceError(404, "Release not found for this comic");
      }
    } else {
      const comic = await prisma.comic.findUnique({
        where: { id: comicId },
        select: { id: true },
      });
      if (!comic) throw new ServiceError(404, "Comic not found");
    }

    const existing = await prisma.review.findFirst({
      where: { userId, comicId, releaseId },
      select: { id: true },
    });
    if (existing) throw new ServiceError(409, "You already reviewed this");

    try {
      const created = await prisma.review.create({
        data: {
          rating,
          description: description ?? "",
          spoiler: !!spoiler,
          userId,
          comicId,
          releaseId,
        },
        select: { id: true },
      });

      const reviewId = created.id;

      const stats = await recalcStats(prisma, comicId, releaseId);

      await prisma.user.update({
        where: { id: userId },
        data: { points: { increment: POINTS_PER_REVIEW } },
      });

      const full = await prisma.review.findUniqueOrThrow({
        where: { id: reviewId },
        include: reviewInclude(userId),
      });

      // Notify followers (not awaited)
      notificationService.notifyFollowersOfNewReview(
        userId,
        reviewId,
        `/reviews/${reviewId}`,
      );

      // Tell search engines about the new review and the comic page it updates
      announce(`/reviews/${reviewId}`, `/comics/${comicId}`);

      return { review: serializeReview(full), stats };
    } catch (error) {
      // Two simultaneous requests can pass the check above; the unique
      // index / constraint catches the loser.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ServiceError(409, "You already reviewed this");
      }
      throw error;
    }
  }

  async remove(userId: string, id: string) {
    const review = await prisma.review.findUnique({
      where: { id },
      select: { userId: true, comicId: true, releaseId: true },
    });

    if (!review) throw new ServiceError(404, "Review not found");

    if (review.userId !== userId) {
      throw new ServiceError(403, "You can only delete your own reviews");
    }

    const media = await mediaService.ofReviews({ id });
    await prisma.review.delete({ where: { id } });
    removeMedia(media);

    const stats = await recalcStats(prisma, review.comicId, review.releaseId);

    // Never drops below zero
    await prisma.user.updateMany({
      where: { id: userId, points: { gte: POINTS_PER_REVIEW } },
      data: { points: { decrement: POINTS_PER_REVIEW } },
    });

    return stats;
  }

  // Used when a user is deleted. A user can now have several reviews per comic
  // (title + releases), so stats are recomputed once per affected comic/release
  // after the delete, instead of the old per-review math (which would also have
  // charged release reviews against the comic's average).
  async deleteUserReviews(userId: string) {
    const media = await mediaService.ofReviews({ userId });
    await prisma.$transaction(
      async (tx) => {
        const userReviews = await tx.review.findMany({
          where: { userId },
          select: { comicId: true, releaseId: true },
        });

        await tx.review.deleteMany({ where: { userId } });

        // one recalculation per distinct title/release
        const targets = new Map<
          string,
          { comicId: string; releaseId: string | null }
        >();
        for (const { comicId, releaseId } of userReviews) {
          targets.set(`${comicId}:${releaseId ?? ""}`, { comicId, releaseId });
        }

        for (const { comicId, releaseId } of targets.values()) {
          await recalcStats(tx, comicId, releaseId);
        }
      },
      { timeout: 30_000 }, // users with many reviews can exceed the 5s default
    );
    removeMedia(media);
  }
}

export const reviewService = new ReviewService();
