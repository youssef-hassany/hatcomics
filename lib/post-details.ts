import "server-only";
import { prisma } from "@/lib/db";
import { appliedBadges } from "@/lib/badges";
import { visibleTo } from "@/lib/post-visibility";

/**
 * One post as the post page shows it. Shared by the API and the page, which
 * renders it on the server so the text is in the HTML. Only public author
 * fields are selected. Pass null for anonymous viewers. A draft is null for
 * everyone but its author.
 */
export async function getPostDetails(postId: string, userId: string | null) {
  const data = await prisma.post.findFirst({
    where: { id: postId, ...visibleTo(userId) },
    select: {
      id: true,
      userId: true,
      comicId: true,
      content: true,
      user: {
        select: {
          id: true,
          fullname: true,
          username: true,
          photo: true,
          badges: appliedBadges,
          points: true,
          role: true,
        },
      },
      title: true,
      createdAt: true,
      updatedAt: true,
      isDraft: true,
      // The viewer's own like and bookmark only (empty id matches none)
      likes: { where: { userId: userId ?? "" }, select: { userId: true } },
      bookmarks: { where: { userId: userId ?? "" }, select: { userId: true } },
      _count: { select: { bookmarks: true, likes: true, comments: true } },
    },
  });
  if (!data) return null;

  const { likes, bookmarks, ...post } = data;
  return {
    ...post,
    isLikedByCurrentUser: likes.length > 0,
    isBookmarked: bookmarks.length > 0,
  };
}
