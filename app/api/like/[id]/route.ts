import { requireSignedIn } from "@/lib/api-auth";
import { ENTITY_TYPES } from "@/lib/entity-types";
import { NoUserError } from "@/lib/utils";
import { likeService } from "@/services/like.service";
import { notificationService } from "@/services/notification.service";
import type { ContentType, LikeTarget } from "@/types/Common";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { postService } from "@/services/post.service";

const LIKE_TARGETS: LikeTarget[] = ["post", "thought", "review", "roadmap", "list", "comment"];

/** Who liked it: GET /api/like/<id>?type=review */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireSignedIn();
    if (!guard.ok) return guard.response;

    const { id } = await params;
    const typeParam = request.nextUrl.searchParams.get("type");
    const type = LIKE_TARGETS.find((target) => target === typeParam);
    if (!type) {
      return NextResponse.json(
        { status: "error", message: "Unknown content type" },
        { status: 400 }
      );
    }

    const data = await likeService.getLikers(type, id, guard.userId);
    return NextResponse.json({ status: "success", data });
  } catch (error) {
    console.error("GET /like error:", error);
    return NextResponse.json(
      { status: "error", message: "Internal server error" },
      { status: 500 }
    );
  }
}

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

    if (!(await postService.acceptsReactions(contentType, contentId))) {
      return NextResponse.json(
        { status: "error", message: "This post isn't available" },
        { status: 404 }
      );
    }

    const added = await likeService.addLike({ contentId, contentType, userId });

    // Liking twice shouldn't notify the owner twice
    const ownerId = added && (await likeService.getOwnerId(contentType, contentId));
    if (ownerId) {
      await notificationService.createLikeNotification(
        ownerId,
        userId,
        ENTITY_TYPES[contentType],
        contentId,
        contentType === "thought"
          ? `/comic-thoughts/${contentId}`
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
