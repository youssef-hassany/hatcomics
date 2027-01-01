import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { prisma } from "@/lib/db";

/** Midnight UTC, `daysAgo` days back. */
const utcMidnight = (daysAgo: number) => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - daysAgo));
};

/**
 * Site numbers for the dashboard. Admins only. ?today= and ?yesterday= say when those
 * days began for the person looking, since the server's midnight isn't theirs.
 */
export async function GET(request: NextRequest) {
  try {
    const guard = await requireAdmin();
    if (!guard.ok) return guard.response;

    const day = (key: string, fallback: Date) => {
      const date = new Date(request.nextUrl.searchParams.get(key) ?? "");
      return Number.isNaN(date.getTime()) ? fallback : date;
    };
    const today = day("today", utcMidnight(0));
    const yesterday = day("yesterday", utcMidnight(1));

    const [usersNum, reviewsNum, postsNum, joinedToday, joinedYesterday] = await Promise.all([
      prisma.user.count(),
      prisma.review.count(),
      prisma.post.count({ where: { isDraft: false } }),
      prisma.user.count({ where: { createdAt: { gte: today } } }),
      prisma.user.count({ where: { createdAt: { gte: yesterday, lt: today } } }),
    ]);

    return NextResponse.json({
      status: "success",
      data: { usersNum, reviewsNum, postsNum, joinedToday, joinedYesterday },
    });
  } catch (error) {
    console.error("GET /stats error:", error);
    return NextResponse.json({ status: "error", message: "Internal server error" }, { status: 500 });
  }
}
