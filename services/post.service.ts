import { prisma } from "@/lib/db";
import { removeMedia } from "@/lib/media";
import { mediaService } from "@/services/media.service";
import type { ContentType } from "@/types/Common";

const POINTS_PER_POST = 5;

class PostService {
  /**
   * False for a post or thought that is still a draft (or gone): nobody can
   * like, comment on or bookmark it. Other content has no such drafts here.
   */
  async acceptsReactions(contentType: ContentType, id: string) {
    if (contentType !== "post" && contentType !== "thought") return true;
    return (await prisma.post.count({ where: { id, isDraft: false } })) > 0;
  }

  /** Points are for published posts: earned on publishing, lost on taking it down. */
  async earnPoints(userId: string) {
    await prisma.user.update({
      where: { id: userId },
      data: { points: { increment: POINTS_PER_POST } },
    });
  }

  async losePoints(userId: string) {
    await prisma.user.updateMany({
      where: { id: userId, points: { gte: POINTS_PER_POST } },
      data: { points: { decrement: POINTS_PER_POST } },
    });
  }

  async deleteUserPosts(userId: string) {
    const media = await mediaService.ofPosts({ userId });
    await prisma.post.deleteMany({
      where: {
        userId,
      },
    });
    removeMedia(media, (urls) => mediaService.inPosts(urls));
  }
}

export const postService = new PostService();
