import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { MAX_THOUGHT_IMAGES } from "@/constants/media";
import { requireSignedIn } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { removeMedia } from "@/lib/media";
import { getThoughtDetails } from "@/lib/thought-details";
import { imagesIn, imagesProblem, uploadImages } from "@/lib/upload-media";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ thoughtId: string }> }
) {
  try {
    const { userId } = await auth();

    const { thoughtId } = await params;
    if (!thoughtId) {
      return NextResponse.json(
        { status: "error", message: "comicId or thoughtId missing" },
        { status: 401 }
      );
    }

    const thought = await getThoughtDetails(thoughtId, userId);

    return NextResponse.json(
      { status: "success", data: thought },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error loading thought:", error);
    return NextResponse.json(
      { status: "error", message: `Internal server error: ${error}` },
      { status: 500 }
    );
  }
}

const fail = (status: number, message: string) =>
  NextResponse.json({ status: "error", message }, { status });

/**
 * Edits a thought; only its author can. Multipart, like posting one: content,
 * hasSpoiler, releaseId ("" for the comic in general), `keep` once per image
 * that stays, and `images` for new ones, which go after those.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ thoughtId: string }> }
) {
  try {
    const guard = await requireSignedIn();
    if (!guard.ok) return guard.response;

    const { thoughtId } = await params;
    const [thought, formData] = await Promise.all([
      prisma.post.findFirst({
        where: { id: thoughtId, comicId: { not: null } },
        select: { userId: true, comicId: true, attachments: true },
      }),
      request.formData(),
    ]);
    if (!thought) return fail(404, "This thought doesn't exist anymore.");
    if (thought.userId !== guard.userId) return fail(403, "You can only edit your own thoughts.");

    const content = String(formData.get("content") ?? "").trim();
    if (!content) return fail(400, "Write something first.");

    const releaseId = String(formData.get("releaseId") ?? "").trim() || null;
    if (releaseId) {
      const found = await prisma.release.count({
        where: { id: releaseId, comicId: thought.comicId! },
      });
      if (!found) return fail(400, "That release doesn't belong to this comic");
    }

    const keep = formData.getAll("keep");
    const kept = thought.attachments.filter((url) => keep.includes(url));
    const images = imagesIn(formData, "images");
    if (kept.length + images.length > MAX_THOUGHT_IMAGES) {
      return fail(400, `You can add up to ${MAX_THOUGHT_IMAGES} images.`);
    }
    const problem = imagesProblem(images, MAX_THOUGHT_IMAGES);
    if (problem) return fail(400, problem);

    const added = await uploadImages(images, "thoughts");
    try {
      await prisma.post.update({
        where: { id: thoughtId },
        data: {
          content,
          releaseId,
          hasSpoiler: formData.get("hasSpoiler") === "true",
          attachments: [...kept, ...added],
        },
      });
    } catch (error) {
      removeMedia(added);
      throw error;
    }
    removeMedia(thought.attachments.filter((url) => !kept.includes(url)));

    return NextResponse.json({
      status: "success",
      data: await getThoughtDetails(thoughtId, guard.userId),
    });
  } catch (error) {
    console.error("Error editing thought:", error);
    return fail(500, "Couldn't save your changes. Try again.");
  }
}
