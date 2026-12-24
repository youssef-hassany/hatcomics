import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { AVATAR_FRAMES, isAvatarFrame } from "@/lib/avatar-frames";
import { prisma } from "@/lib/db";

type Context = { params: Promise<{ id: string; name: string }> };

const fail = (status: number, message: string) =>
  NextResponse.json({ status: "error", message }, { status });

/** Gives a user a badge. They choose whether to wear it. Giving it twice is harmless. */
export async function PUT(_request: NextRequest, { params }: Context) {
  try {
    const guard = await requireAdmin();
    if (!guard.ok) return guard.response;

    const { id, name } = await params;
    const user = await prisma.user.findUnique({ where: { id }, select: { isBanned: true } });
    if (!user) return fail(404, "User not found");
    if (user.isBanned) return fail(403, "Banned accounts can't be given badges.");

    // Frames are drawn in code, so their row is only made when one is first given.
    if (isAvatarFrame(name)) {
      await prisma.badgeDefinition.createMany({
        data: { name, title: AVATAR_FRAMES[name].title, url: "" },
        skipDuplicates: true,
      });
    }
    const definition = await prisma.badgeDefinition.findUnique({ where: { name }, select: { id: true } });
    if (!definition) return fail(404, "Badge not found");

    await prisma.badge.createMany({
      data: { userId: id, badgeDefId: definition.id },
      skipDuplicates: true,
    });
    return NextResponse.json({ status: "success" });
  } catch (error) {
    console.error("PUT /user/management/badges error:", error);
    return fail(500, "Couldn't give the badge. Try again.");
  }
}

/** Takes a badge back from a user, which also takes it off if they're wearing it. */
export async function DELETE(_request: NextRequest, { params }: Context) {
  try {
    const guard = await requireAdmin();
    if (!guard.ok) return guard.response;

    const { id, name } = await params;
    await prisma.badge.deleteMany({ where: { userId: id, badgeDefinition: { name } } });
    return NextResponse.json({ status: "success" });
  } catch (error) {
    console.error("DELETE /user/management/badges error:", error);
    return fail(500, "Couldn't take the badge back. Try again.");
  }
}
