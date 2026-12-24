import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { AVATAR_FRAMES, AVATAR_FRAME_NAMES, isAvatarFrame } from "@/lib/avatar-frames";
import { prisma } from "@/lib/db";

/** Every badge an admin can give: the avatar frames, then the icon badges. */
export async function GET() {
  try {
    const guard = await requireAdmin();
    if (!guard.ok) return guard.response;

    const saved = await prisma.badgeDefinition.findMany({
      select: { name: true, title: true, url: true },
      orderBy: { title: "asc" },
    });
    // Frames are listed from code: one has no row until it's first given.
    const frames = AVATAR_FRAME_NAMES.map((name) => ({ name, title: AVATAR_FRAMES[name].title, url: "" }));

    return NextResponse.json({
      status: "success",
      data: [...frames, ...saved.filter(({ name }) => !isAvatarFrame(name))],
    });
  } catch (error) {
    console.error("GET /badges error:", error);
    return NextResponse.json({ status: "error", message: "Internal server error" }, { status: 500 });
  }
}
