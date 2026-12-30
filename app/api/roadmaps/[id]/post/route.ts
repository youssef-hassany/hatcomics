import { requireSignedIn } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { notificationService } from "@/services/notification.service";
import { NextRequest, NextResponse } from "next/server";
import { announce } from "@/lib/indexnow";

const POINTS_PER_ROADMAP = 10;

const fail = (status: number, message: string) =>
  NextResponse.json({ status: "error", message }, { status });

/** Publishes your own draft roadmap: once, so points and notifications go out once. */
export async function PATCH(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireSignedIn();
    if (!guard.ok) return guard.response;
    const { userId } = guard;
    const { id: roadmapId } = await params;

    const roadmap = await prisma.roadmap.findUnique({
      where: { id: roadmapId },
      select: { createdBy: true },
    });
    if (!roadmap) return fail(404, "Roadmap not found");
    if (roadmap.createdBy !== userId) return fail(403, "You can only post your own roadmaps");

    // Only a draft matches, so of two requests at once just one goes on. Dated
    // now, like posts: feeds sort by createdAt, not by when the draft was started.
    const { count } = await prisma.roadmap.updateMany({
      where: { id: roadmapId, isPublic: false },
      data: { isPublic: true, createdAt: new Date() },
    });
    if (count === 0) return fail(409, "This roadmap is already posted");

    await prisma.user.update({
      where: { id: userId },
      data: { points: { increment: POINTS_PER_ROADMAP } },
    });

    announce(`/roadmaps/${roadmapId}`);

    await notificationService.notifyFollowersOfNewRoadmap(
      userId,
      roadmapId,
      `/roadmaps/${roadmapId}`
    );

    return NextResponse.json(
      { status: "success", message: "Roadmap Posted successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("PATCH /roadmaps/[id]/post error:", error);
    return fail(500, "Internal server error");
  }
}
