import { prisma } from "@/lib/db";
import { NoUserError } from "@/lib/utils";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { postService } from "@/services/post.service";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { userId } = await auth();

    if (!userId) NoUserError();

    if (!(await postService.acceptsReactions("post", id))) {
      return NextResponse.json(
        { status: "error", message: "This post isn't available" },
        { status: 404 }
      );
    }

    await prisma.bookmark.create({
      data: {
        postId: id,
        userId: userId!,
      },
    });

    return NextResponse.json(
      { status: "success", message: "post added to your bookmarks" },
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

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { userId } = await auth();

    if (!userId) NoUserError();

    await prisma.bookmark.delete({
      where: {
        postId_userId: {
          postId: id,
          userId: userId!,
        },
      },
    });

    return NextResponse.json(
      { status: "success", message: "post removed from your bookmarks" },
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
