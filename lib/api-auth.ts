import { auth } from "@clerk/nextjs/server";
import type { Role } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

type Denied = { ok: false; response: NextResponse };
type Guard = { ok: true; userId: string } | Denied;
type RoleGuard = { ok: true; userId: string; role: Role } | Denied;

const deny = (status: 401 | 403, message: string): Denied => ({
  ok: false,
  response: NextResponse.json({ status: "error", message }, { status }),
});

/** Allow any signed-in user. */
export async function requireSignedIn(): Promise<Guard> {
  const { userId } = await auth();
  if (!userId) return deny(401, "Sign in to do this.");
  return { ok: true, userId };
}

async function requireRole(roles: Role[], message: string): Promise<RoleGuard> {
  const { userId } = await auth();
  if (!userId) return deny(401, "Sign in to do this.");

  const user = await prisma.user.findUnique({
    where: { clerkId: userId },
    select: { id: true, role: true, isBanned: true },
  });
  if (!user || user.isBanned || !roles.includes(user.role)) return deny(403, message);
  return { ok: true, userId: user.id, role: user.role };
}

/** Allow only admins and the owner. */
export const requireAdmin = () => requireRole(["admin", "owner"], "Only admins can do this.");

/** Allow everyone on the staff: translators, admins and the owner. */
export const requireStaff = () =>
  requireRole(["translator", "admin", "owner"], "Only translators and admins can do this.");
