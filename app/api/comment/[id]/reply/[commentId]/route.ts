import { MAX_COMMENT_IMAGES } from "@/constants/media";
import { imagesIn, imagesProblem, uploadImages } from "@/lib/upload-media";
import { NoUserError } from "@/lib/utils";
import { commentService } from "@/services/comment.service";
import { notificationService } from "@/services/notification.service";
import { ContentType } from "@/types/Common";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { postService } from "@/services/post.service";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; commentId: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      NoUserError();
      return;
    }

    const { id: contentId, commentId } = await params;

    const formData = await request.formData();

    const content = formData.get("content") as string;
    const contentType = formData.get("contentType") as ContentType;
    // "attachment" is the mobile app's single image
    const images = imagesIn(formData, "attachments", "attachment");
    const problem = imagesProblem(images, MAX_COMMENT_IMAGES);
    if (problem) {
      return NextResponse.json({ status: "error", message: problem }, { status: 400 });
    }

    if (!(await postService.acceptsReactions(contentType, contentId))) {
      return NextResponse.json(
        { status: "error", message: "This post isn't available" },
        { status: 404 }
      );
    }

    const attachments = await uploadImages(images, "comment-images");

    const reply = await commentService.createComment({
      content,
      attachments,
      userId: userId!,
      contentId: contentId,
      replyTo: commentId,
      contentType,
    });

    const originalComment = await commentService.getCommentById(commentId);

    if (originalComment && originalComment.userId !== userId) {
      await notificationService.createReplyNotification(
        originalComment.userId,
        userId,
        commentId,
        reply.id,
        contentType === "thought"
          ? `/comic-thoughts/${contentId}`
          : `/${contentType}s/${contentId}`
      );
    }

    return NextResponse.json({
      status: "success",
      message: "Reply added successfully",
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { status: "error", message: "Internal server error" },
      { status: 500 }
    );
  }
}
