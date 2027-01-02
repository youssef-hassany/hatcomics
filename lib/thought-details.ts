import "server-only";
import { prisma } from "@/lib/db";
import { THOUGHT_RELEASE_SELECT } from "@/lib/release";
import { appliedBadges } from "@/lib/badges";
import { visibleTo } from "@/lib/post-visibility";

/**
 * One book-club thought as its page shows it. Shared by the API and the page,
 * which renders it on the server. Pass null for anonymous viewers.
 */
export async function getThoughtDetails(thoughtId: string, userId: string | null) {
  const data = await prisma.post.findFirst({
    where: { id: thoughtId, ...visibleTo(userId) },
    select: {
      id: true,
      content: true,
      attachments: true,
      hasSpoiler: true,
      createdAt: true,
      updatedAt: true,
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
      comic: { select: { id: true, name: true, image: true } },
      release: { select: THOUGHT_RELEASE_SELECT },
      // The viewer's own like only (empty id matches none)
      likes: { where: { userId: userId ?? "" }, select: { userId: true } },
      _count: { select: { bookmarks: true, likes: true, comments: true } },
    },
  });
  if (!data) return null;

  const { likes, ...thought } = data;
  return { ...thought, isLikedByCurrentUser: likes.length > 0 };
}
