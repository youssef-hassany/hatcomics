import { Prisma } from "@prisma/client";

// Pass null for anonymous viewers. The empty id matches no like, so `likes`
// is always an array (the old comic endpoint crashed for logged-out users).
export const reviewInclude = (userId: string | null) =>
  ({
    comic: {
      select: { id: true, name: true, image: true, publisher: true },
    },
    release: {
      select: {
        id: true,
        title: true,
        releaseType: true,
        issueNumber: true,
        volumeNumber: true,
        coverImage: true,
      },
    },
    user: {
      select: {
        id: true,
        fullname: true,
        username: true,
        photo: true,
        points: true,
        role: true,
        badges: {
          select: {
            isApplied: true,
            badgeDefinition: {
              select: {
                title: true,
                url: true,
              },
            },
          },
        },
      },
    },
    likes: {
      where: { userId: userId ?? "" },
      select: { userId: true },
    },
    _count: {
      select: {
        likes: true,
        comments: true,
      },
    },
  }) satisfies Prisma.ReviewInclude;

type ReviewRow = Prisma.ReviewGetPayload<{
  include: ReturnType<typeof reviewInclude>;
}>;

export function serializeReview(review: ReviewRow) {
  const { likes, ...rest } = review;
  return {
    ...rest,
    scope: review.releaseId ? ("release" as const) : ("comic" as const),
    isLikedByCurrentUser: likes.length > 0,
  };
}
