import { prisma } from "@/lib/db";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { THOUGHT_RELEASE_SELECT } from "@/lib/release";
import { appliedBadges } from "@/lib/badges";

export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { status: "error", message: "User not authenticated or doesn't exist" },
        { status: 401 },
      );
    }

    const posts = await prisma.post.findMany({
      where: {
        AND: [{ isDraft: false }, { comicId: { not: null } }],
      },
      select: {
        id: true,
        content: true,
        user: {
          select: {
            id: true,
            fullname: true,
            username: true,
            photo: true,
            badges: appliedBadges,
          },
        },
        comic: {
          select: {
            image: true,
            id: true,
            name: true,
          },
        },
        createdAt: true,
        hasSpoiler: true,
        release: { select: THOUGHT_RELEASE_SELECT },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 5,
    });

    return NextResponse.json(
      {
        status: "success",
        data: posts,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { status: "error", message: `Internal server error: ${error}` },
      { status: 500 },
    );
  }
}
