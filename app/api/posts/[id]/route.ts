import { prisma } from "@/lib/db";
import { NoUserError } from "@/lib/utils";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { getPostDetails } from "@/lib/post-details";
import { announce } from "@/lib/indexnow";
import { postService } from "@/services/post.service";
import { postImages, removeMedia } from "@/lib/media";
import { mediaService } from "@/services/media.service";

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

    const media = await mediaService.ofPosts({ id });
    await prisma.post.delete({
      where: {
        id,
      },
    });
    removeMedia(media, (urls) => mediaService.inPosts(urls));

    // a draft never earned its points
    if (!post.isDraft) await postService.losePoints(user.id);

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
    const publishing = post.isDraft && isDraft === false;
    const unpublishing = !post.isDraft && isDraft === true;

    const updatedPost = await prisma.post.update({
      where: {
        id,
      },
      data: {
        title,
        content,
        isDraft,
        // Readers see it as new, not as old as the draft
        ...(publishing && { createdAt: new Date() }),
      },
    });

    // Images taken out of a blog post; nothing leads to them once it's deleted
    if (!post.comicId) {
      const kept = postImages(updatedPost.content);
      const removed = postImages(post.content).filter((url) => !kept.includes(url));
      removeMedia(removed, (urls) => mediaService.inPosts(urls));
    }

    if (publishing) {
      await postService.earnPoints(post.userId);
      announce(post.comicId ? `/comic-thoughts/${id}` : `/posts/${id}`);
    }
    if (unpublishing) await postService.losePoints(post.userId);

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
