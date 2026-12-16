import "server-only";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/db";

/** Most-reviewed comics with covers. Cached for an hour; empty if the DB is unreachable. */
export const getShelf = unstable_cache(
  async () => {
    try {
      return await prisma.comic.findMany({
        where: { image: { not: null } },
        orderBy: [{ totalReviews: "desc" }, { averageRating: "desc" }],
        take: 6,
        select: { id: true, name: true, image: true, publisher: true, totalReviews: true, averageRating: true },
      });
    } catch (error) {
      console.error("Landing shelf query failed:", error);
      return [];
    }
  },
  ["landing-shelf"],
  { revalidate: 3600 }
);
