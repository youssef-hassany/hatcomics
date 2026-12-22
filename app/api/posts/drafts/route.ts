import { prisma } from "@/lib/db";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

/** The signed-in user's own drafts, last edited first. */
export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { status: "error", message: "Sign in to see your drafts" },
        { status: 401 }
      );
    }

    const drafts = await prisma.post.findMany({
      where: { userId, isDraft: true, comicId: null },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json(
      { status: "success", data: drafts },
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
