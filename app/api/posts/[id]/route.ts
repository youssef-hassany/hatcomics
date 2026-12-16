import { prisma } from "@/lib/db";
import { NoUserError } from "@/lib/utils";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { getPostDetails } from "@/lib/post-details";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const { userId } = await auth();

    const post = await getPostDetails(id, userId);

    return NextResponse.json(
      { status: "success", data: post },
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
    const user = await prisma.user.findFirst({
      where: { id: userId! },
    });

    if (!user) {
      NoUserError();
      return;
    }

    const post = await prisma.post.findFirst({
      where: {
        id: id,
      },
    });

    if (post?.userId !== userId) {
      return NextResponse.json(
        { status: "error", message: `Access denied` },
        { status: 403 }
      );
    }

    await prisma.post.delete({
      where: {
        id,
      },
    });

    // reduce 5 points from the user
    await prisma.user.update({
      data: {
        points: user.points - 5,
      },
      where: { id: userId! },
    });

    return NextResponse.json(
      { status: "success", message: "Post Deleted Successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { status: "error", message: `Internal server error: ${error}` },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth();
    const { id } = await params;

    if (!userId) NoUserError();

    const post = await prisma.post.findFirst({
      where: {
        id: id,
      },
    });

    if (post?.userId !== userId) {
      return NextResponse.json(
        { status: "error", message: `Access denied` },
        { status: 403 }
      );
    }

    const { content, title, isDraft } = await request.json();

    const updatedPost = await prisma.post.update({
      where: {
        id,
      },
      data: {
        title,
        content,
        isDraft,
      },
    });

    return NextResponse.json(
      { status: "success", data: updatedPost },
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
