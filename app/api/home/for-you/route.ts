import { prisma } from "@/lib/db";
import { reviewInclude, serializeReview } from "@/lib/review-serializer";
import { THOUGHT_RELEASE_SELECT } from "@/lib/release";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const TAKE = 6;

// GET /api/home/for-you
// The home page's "For you" tab: the latest reviews, blog posts and book club
// thoughts from mutuals (people you follow who follow you back).
export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { status: "error", message: "Unauthorized" },
        { status: 401 },
      );
    }

    // People I follow whose own following list includes me
    const mutualRows = await prisma.follow.findMany({
      where: {
        followerId: userId,
        following: { following: { some: { followingId: userId } } },
      },
      select: { followingId: true },
    });
    const mutualIds = mutualRows.map((r) => r.followingId);

    if (mutualIds.length === 0) {
      return NextResponse.json({
        status: "success",
        data: { mutualCount: 0, reviews: [], posts: [], thoughts: [] },
      });
    }

    const [reviews, posts, thoughts] = await Promise.all([
      prisma.review.findMany({
        where: { userId: { in: mutualIds } },
        include: reviewInclude(userId),
        orderBy: { createdAt: "desc" },
        take: TAKE,
      }),

      // Blog posts: same fields as /api/posts/recent
      prisma.post.findMany({
        where: { userId: { in: mutualIds }, comicId: null, isDraft: false },
        select: {
          id: true,
          title: true,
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
                  badgeDefinition: { select: { title: true, url: true } },
                },
              },
            },
          },
          likes: { where: { userId }, select: { userId: true } },
          bookmarks: { where: { userId }, select: { userId: true } },
          _count: { select: { bookmarks: true, likes: true, comments: true } },
        },
        orderBy: { createdAt: "desc" },
        take: TAKE,
      }),

      // Book club thoughts: same fields as /api/book-club/recent
      prisma.post.findMany({
        where: { userId: { in: mutualIds }, comicId: { not: null }, isDraft: false },
        select: {
          id: true,
          content: true,
          user: { select: { id: true, fullname: true, username: true, photo: true } },
          comic: { select: { image: true, id: true, name: true } },
          createdAt: true,
          hasSpoiler: true,
          release: { select: THOUGHT_RELEASE_SELECT },
        },
        orderBy: { createdAt: "desc" },
        take: TAKE,
      }),
    ]);

    return NextResponse.json({
      status: "success",
      data: {
        mutualCount: mutualIds.length,
        reviews: reviews.map((r) => serializeReview(r)),
        posts: posts.map((p) => ({
          ...p,
          isLikedByCurrentUser: p.likes.length > 0,
          isBookmarked: p.bookmarks.length > 0,
        })),
        thoughts,
      },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { status: "error", message: "Internal server error" },
      { status: 500 },
    );
  }
}
