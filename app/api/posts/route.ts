import { prisma } from "@/lib/db";
import paginate from "@/lib/pagination";
import { notificationService } from "@/services/notification.service";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { announce } from "@/lib/indexnow";
import { appliedBadges } from "@/lib/badges";
import { postService } from "@/services/post.service";

export async function GET(request: NextRequest) {
  const page = request.nextUrl.searchParams.get("page");

  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { status: "error", message: "User not authenticated or doesn't exist" },
        { status: 401 },
      );
    }

    const data = await paginate({
      model: "post",
      where: {
        AND: [{ isDraft: false }, { comicId: null }],
      },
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
            badges: appliedBadges,
          },
        },
        likes: {
          where: { userId }, // Only get current user's like
          select: { userId: true },
        },
        bookmarks: {
          where: { userId }, // Only get current user's bookmark
          select: { userId: true },
        },
        _count: {
          select: {
            bookmarks: true,
            likes: true,
            comments: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      page: Number(page),
    });

    const posts = data.data.map((post: any) => ({
      ...post,
      isLikedByCurrentUser: post.likes.length > 0,
      isBookmarked: post.bookmarks.length > 0,
    }));

    return NextResponse.json(
      {
        status: "success",
        data: posts,
        hasNextPage: data.meta.hasNextPage,
        currentPage: data.meta.currentPage,
        totalPages: data.meta.totalPages,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { status: "error", message: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();

    const { content, title, isDraft, postId } = await req.json();

    if (!userId || !content || !title) {
      return NextResponse.json(
        {
          status: "error",
          message: "Missing required fields: userId, content, or title",
        },
        { status: 400 },
      );
    }

    const user = await prisma.user.findFirst({
      where: { id: userId },
    });

    if (!user) {
      return NextResponse.json(
        { status: "error", message: "User not authenticated or doesn't exist" },
        { status: 401 },
      );
    }

    let post;

    // A postId means the author opened one of their drafts: save it, or publish it
    if (postId) {
      const { count } = await prisma.post.updateMany({
        where: { id: postId, userId, isDraft: true },
        data: {
          title,
          content,
          isDraft: !!isDraft,
          // Readers see it as new, not as old as the draft
          ...(!isDraft && { createdAt: new Date() }),
        },
      });

      if (count === 0) {
        return NextResponse.json(
          { status: "error", message: "Draft not found" },
          { status: 404 },
        );
      }

      post = await prisma.post.findUniqueOrThrow({ where: { id: postId } });
    } else {
      post = await prisma.post.create({
        data: {
          title,
          content,
          userId,
          isDraft: !!isDraft,
        },
      });
    }

    if (!post.isDraft) await postService.earnPoints(userId);

    if (!isDraft && !postId) {
      // Only notify on new published posts, not when publishing drafts
      await notificationService.notifyFollowersOfNewPost(
        userId,
        post.id,
        `/posts/${post.id}`,
      );
    }

    if (!post.isDraft) announce(`/posts/${post.id}`);

    return NextResponse.json(
      { status: "success", data: post },
      { status: 201 },
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { status: "error", message: `Internal server error: ${error}` },
      { status: 500 },
    );
  }
}
