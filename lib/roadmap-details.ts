import "server-only";
import { prisma } from "@/lib/db";
import { appliedBadges } from "@/lib/badges";

/**
 * One roadmap with its ordered entries, as the roadmap page shows it. Used by
 * the API and by the page itself, which renders it on the server so crawlers
 * see the reading order. Pass null for anonymous viewers.
 */
export async function getRoadmapDetails(roadmapId: string, userId: string | null) {
  const data = await prisma.roadmap.findFirst({
    where: { id: roadmapId },
    select: {
      _count: { select: { comments: true, likes: true } },
      creator: {
        select: { id: true, fullname: true, username: true, photo: true, badges: appliedBadges },
      },
      image: true,
      title: true,
      description: true,
      createdAt: true,
      updatedAt: true,
      isPublic: true,
      entries: {
        orderBy: { order: "asc" },
        include: { comic: { select: { image: true, name: true } } },
      },
      id: true,
      // Only the viewer's own like: is it liked by them, not by anyone.
      likes: { where: { userId: userId ?? "" }, select: { userId: true } },
    },
  });
  if (!data) return null;

  const { likes, ...roadmap } = data;
  return { ...roadmap, isLikedByCurrentUser: likes.length > 0 };
}
