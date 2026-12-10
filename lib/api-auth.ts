import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

type Guard =
  | { ok: true; userId: string }
  | { ok: false; response: NextResponse };

const deny = (status: 401 | 403, message: string): Guard => ({
  ok: false,
  response: NextResponse.json({ status: "error", message }, { status }),
});

/** Allow any signed-in user. */
export async function requireSignedIn(): Promise<Guard> {
  const { userId } = await auth();
  if (!userId) return deny(401, "Sign in to do this.");
  return { ok: true, userId };
}

/** Allow only admins and the owner. */
export async function requireAdmin(): Promise<Guard> {
  const { userId } = await auth();
  if (!userId) return deny(401, "Sign in to do this.");

  const user = await prisma.user.findUnique({
    where: { clerkId: userId },
    select: { id: true, role: true },
  });
  if (!user || (user.role !== "admin" && user.role !== "owner")) {
    return deny(403, "Only admins can do this.");
  }
  return { ok: true, userId: user.id };
}
