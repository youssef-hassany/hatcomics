import paginate from "@/lib/pagination";
import { NoUserError } from "@/lib/utils";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { appliedBadges } from "@/lib/badges";
import { visibleTo } from "@/lib/post-visibility";

export async function GET(request: NextRequest) {
  const page = request.nextUrl.searchParams.get("page");

  try {
    const { userId } = await auth();

    if (!userId) NoUserError();

    const data = await paginate({
      model: "bookmark",
      where: {
        userId: userId!,
        post: visibleTo(userId), // not posts their author took back to drafts
      },
      include: {
        post: {
          include: {
            _count: true,
            likes: true,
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
          },
        },
      },
      page: Number(page),
    });

    const bookmarks = data.data.map((item: any) => ({
      ...item,
      isBookmarked: true,
      isLikedByCurrentUser: item.post.likes.some(
        (like: any) => like.userId === userId
      ),
    }));

    return NextResponse.json(
      {
        status: "success",
        data: bookmarks,
        hasNextPage: data.meta.hasNextPage,
        currentPage: data.meta.currentPage,
        totalPages: data.meta.totalPages,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { status: "error", message: "Internal server error" },
      { status: 500 }
    );
  }
}
