import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSignedIn } from "@/lib/api-auth";
import { AVATAR_FRAMES } from "@/lib/avatar-frames";
import { getBadgeClaim } from "@/lib/badge-claims";

const fail = (status: number, message: string) =>
  NextResponse.json({ status: "error", message }, { status });

/** Adds a claimable badge to the signed-in user's inventory. Claiming twice is harmless. */
export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ name: string }> },
) {
  try {
    const guard = await requireSignedIn();
    if (!guard.ok) return guard.response;

    const claim = getBadgeClaim((await params).name);
    if (!claim) return fail(404, "This badge can't be claimed.");
    if (Date.now() >= claim.endsAt.getTime()) {
      return fail(410, "Time's up. This badge can't be claimed anymore.");
    }

    const user = await prisma.user.findUnique({
      where: { clerkId: guard.userId },
      select: { id: true, username: true, isBanned: true },
    });
    // Clerk's webhook creates the row moments after sign-up.
    if (!user) {
      return fail(409, "Your account is still being set up. Try again in a few seconds.");
    }
    if (user.isBanned) return fail(403, "Banned accounts can't claim badges.");
    if (claim.onlyFor && user.username !== claim.onlyFor) {
      return fail(403, `This badge is reserved for @${claim.onlyFor}.`);
    }

    // Insert-or-skip rather than upsert: Prisma's upsert can throw when people
    // claim at the same moment. Frames are drawn in code, so there is no url.
    await prisma.badgeDefinition.createMany({
      data: { name: claim.name, title: AVATAR_FRAMES[claim.name].title, url: "" },
      skipDuplicates: true,
    });
    const definition = await prisma.badgeDefinition.findUniqueOrThrow({
      where: { name: claim.name },
      select: { id: true },
    });
    const owned = { userId: user.id, badgeDefId: definition.id };
    await prisma.badge.createMany({ data: owned, skipDuplicates: true });
    const badge = await prisma.badge.findUniqueOrThrow({
      where: { userId_badgeDefId: owned },
      select: { id: true, isApplied: true },
    });

    return NextResponse.json({ status: "success", data: badge });
  } catch (error) {
    console.error("POST /badges/claim error:", error);
    return fail(500, "Couldn't claim the badge. Try again.");
  }
}
