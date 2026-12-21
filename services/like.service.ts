import { prisma } from "@/lib/db";
import { ContentType } from "@/types/Common";

interface LikeMutationParams {
  contentType: ContentType;
  contentId: string;
  userId: string;
}

class LikeService {
  async addLike(params: LikeMutationParams) {
    const { contentId, contentType, userId } = params;
    const fieldName =
      contentType === "thought" ? "postId" : (`${contentType}Id` as const);

    await prisma.like.create({
      data: {
        userId,
        [fieldName]: contentId,
      },
    });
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
