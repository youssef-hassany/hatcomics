import { appliedBadges } from "@/lib/badges";
import { prisma } from "@/lib/db";
import type { ContentType, LikeTarget } from "@/types/Common";
import type { Prisma } from "@prisma/client";

interface LikeMutationParams {
  contentType: ContentType;
  contentId: string;
  userId: string;
}

class LikeService {
  /** Returns false when the user had already liked it, which changes nothing. */
  async addLike(params: LikeMutationParams): Promise<boolean> {
    const { contentId, contentType, userId } = params;
    const fieldName =
      contentType === "thought" ? "postId" : (`${contentType}Id` as const);

    const { count } = await prisma.like.createMany({
      data: [{ userId, [fieldName]: contentId }],
      skipDuplicates: true,
    });
    return count > 0;
  }

  /** Who made the liked content, or null if it's gone. */
  async getOwnerId(contentType: ContentType, contentId: string): Promise<string | null> {
    const where = { id: contentId };
    switch (contentType) {
      case "post":
      case "thought":
        return (await prisma.post.findUnique({ where, select: { userId: true } }))?.userId ?? null;
      case "review":
        return (await prisma.review.findUnique({ where, select: { userId: true } }))?.userId ?? null;
      case "roadmap":
        return (await prisma.roadmap.findUnique({ where, select: { createdBy: true } }))?.createdBy ?? null;
      case "list":
        return (await prisma.list.findUnique({ where, select: { createdBy: true } }))?.createdBy ?? null;
    }
  }

  /** The people who liked something, newest first. Empty for content the viewer can't see. */
  async getLikers(type: LikeTarget, id: string, viewerId: string) {
    const likes = await prisma.like.findMany({
      where: this.visibleLikes(type, id, viewerId),
      orderBy: { createdAt: "desc" },
      select: {
        user: {
          select: {
            id: true,
            username: true,
            fullname: true,
            photo: true,
            points: true,
            badges: appliedBadges,
          },
        },
      },
    });
    return likes.map(({ user }) => user);
  }

  private visibleLikes(type: LikeTarget, id: string, viewerId: string): Prisma.LikeWhereInput {
    switch (type) {
      case "post":
      case "thought":
        return { postId: id, post: { isDraft: false } };
      case "comment":
        // Comments under a draft are hidden with it
        return { commentId: id, NOT: { comment: { post: { isDraft: true } } } };
      case "roadmap":
        return { roadmapId: id, roadmap: { OR: [{ isPublic: true }, { createdBy: viewerId }] } };
      case "review":
        return { reviewId: id };
      case "list":
        return { listId: id };
    }
  }

  async removeLike(params: LikeMutationParams) {
    const { contentId, contentType, userId } = params;
    const fieldName =
      contentType === "thought" ? "postId" : (`${contentType}Id` as const);

    await prisma.like.deleteMany({
      where: {
        userId,
        [fieldName]: contentId,
      },
    });
  }
}

export const likeService = new LikeService();
