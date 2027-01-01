import "server-only";
import { createHash } from "node:crypto";
import { cache } from "react";
import { prisma } from "@/lib/db";
import { computeReadingStats, periodQuery, type Period } from "@/lib/reading-stats";

const getReader = cache((username: string) =>
  prisma.user.findUnique({
    where: { username },
    select: {
      id: true,
      username: true,
      fullname: true,
      photo: true,
      isBanned: true,
      reviews: {
        orderBy: { createdAt: "asc" },
        select: {
          rating: true,
          createdAt: true,
          comic: { select: { id: true, name: true, image: true, numberOfIssues: true, characters: true } },
          release: { select: { id: true, releaseType: true, title: true, coverImage: true } },
        },
      },
    },
  }),
);

/** Someone's reading stats for a period. Null if there is no such person, or they're banned. */
export async function getReadingStats(username: string, period: Period) {
  const reader = await getReader(username);
  if (!reader || reader.isBanned) return null;

  const { reviews, id, fullname, photo } = reader;
  const stats = computeReadingStats(reviews, period);
  const user = { id, username: reader.username, fullname, photo };
  // Changes whenever the picture would, so a shared link never shows an old one
  const version = createHash("sha1").update(JSON.stringify([fullname, stats])).digest("hex").slice(0, 10);
  const query = periodQuery(period);
  return {
    user,
    stats,
    /** When they rated their first comic. */
    since: reviews[0]?.createdAt ?? null,
    path: `/profile/${encodeURIComponent(user.username)}/stats${query}`,
    image: `/og/stats/${encodeURIComponent(user.username)}${query}${query ? "&" : "?"}v=${version}`,
  };
}
