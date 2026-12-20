import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSignedIn } from "@/lib/api-auth";
import { inventoryBadgeSelect } from "@/lib/badges";

/** The signed-in user's badge inventory, newest first. */
export async function GET() {
  try {
    const guard = await requireSignedIn();
    if (!guard.ok) return guard.response;

    const badges = await prisma.badge.findMany({
      where: { rewardedTo: { clerkId: guard.userId } },
      select: inventoryBadgeSelect,
      orderBy: { addedAt: "desc" },
    });

    return NextResponse.json({ status: "success", data: badges });
  } catch (error) {
    console.error("GET /user/me/badges error:", error);
    return NextResponse.json(
      { status: "error", message: "Internal server error" },
      { status: 500 },
    );
  }
}
