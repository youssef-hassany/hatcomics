import { NoUserError } from "@/lib/utils";
import { likeService } from "@/services/like.service";
import { notificationService } from "@/services/notification.service";
import type { ContentType } from "@/types/Common";
import { auth } from "@clerk/nextjs/server";
import { EntityType } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";

const ENTITY_TYPES: Record<ContentType, EntityType> = {
  post: EntityType.POST,
  thought: EntityType.POST, // book club thoughts are posts
  review: EntityType.REVIEW,
  roadmap: EntityType.ROADMAP,
  list: EntityType.LIST,
};

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: contentId } = await params;
    const { userId } = await auth();

    if (!userId) {
      NoUserError();
      return;
    }

    const { contentType }: { contentType: ContentType } = await request.json();

    await likeService.addLike({ contentId, contentType, userId });

    const ownerId = await likeService.getOwnerId(contentType, contentId);
    if (ownerId) {
      await notificationService.createLikeNotification(
        ownerId,
        userId,
        ENTITY_TYPES[contentType],
        contentId,
        contentType === "thought"
          ? `/book-club/${contentId}`
          : `/${contentType}s/${contentId}`
      );
    }

    return NextResponse.json(
      { status: "success", message: "Like added" },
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

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: contentId } = await params;
    const { userId } = await auth();

    if (!userId) {
      NoUserError();
      return;
    }

    const { contentType } = await request.json();

    await likeService.removeLike({ contentId, contentType, userId });

    return NextResponse.json(
      { status: "success", message: "Like removed" },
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
