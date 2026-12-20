import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireSignedIn } from "@/lib/api-auth";
import { AVATAR_FRAME_NAMES, isAvatarFrame } from "@/lib/avatar-frames";

const bodySchema = z.object({ isApplied: z.boolean() });

/**
 * Wear a badge or take it off. Only badges in the signed-in user's inventory can
 * be changed. One avatar frame and one icon badge can be worn at a time, so
 * wearing a badge takes off the other one of its kind.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ badgeId: string }> },
) {
  try {
    const guard = await requireSignedIn();
    if (!guard.ok) return guard.response;

    const { badgeId } = await params;
    const body = bodySchema.safeParse(await request.json().catch(() => null));
    if (!body.success) {
      return NextResponse.json(
        { status: "error", message: "isApplied must be true or false" },
        { status: 400 },
      );
    }
    const { isApplied } = body.data;

    const badge = await prisma.badge.findFirst({
      where: { id: badgeId, rewardedTo: { clerkId: guard.userId } },
      select: { id: true, userId: true, badgeDefinition: { select: { name: true } } },
    });
    if (!badge) {
      return NextResponse.json(
        { status: "error", message: "This badge isn't in your inventory" },
        { status: 404 },
      );
    }

    const sameKind = isAvatarFrame(badge.badgeDefinition.name)
      ? { in: AVATAR_FRAME_NAMES }
      : { notIn: AVATAR_FRAME_NAMES };

    await prisma.$transaction([
      ...(isApplied
        ? [
            prisma.badge.updateMany({
              where: {
                userId: badge.userId,
                isApplied: true,
                id: { not: badge.id },
                badgeDefinition: { name: sameKind },
              },
              data: { isApplied: false },
            }),
          ]
        : []),
      prisma.badge.update({ where: { id: badge.id }, data: { isApplied } }),
    ]);

    return NextResponse.json({ status: "success", data: { id: badge.id, isApplied } });
  } catch (error) {
    console.error("PATCH /user/me/badges error:", error);
    return NextResponse.json(
      { status: "error", message: "Internal server error" },
      { status: 500 },
    );
  }
}
