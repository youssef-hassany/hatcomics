import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { rolesManagedBy } from "@/lib/roles";

const fail = (status: number, message: string) =>
  NextResponse.json({ status: "error", message }, { status });

/** Changes a user's role ({ role }). Admins only, and only the owner can make or remove an admin. */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireAdmin();
    if (!guard.ok) return guard.response;

    const managed = rolesManagedBy(guard.role);
    const body = await request.json().catch(() => null);
    const role = managed.find((option) => option === body?.role);
    if (!role) return fail(403, "You can't give that role.");

    // The current role is part of the update, so it can't change between a check and the write
    const { id } = await params;
    const { count } = await prisma.user.updateMany({
      where: { id, role: { in: managed } },
      data: { role },
    });
    if (count === 0) {
      const exists = await prisma.user.findUnique({ where: { id }, select: { id: true } });
      return exists ? fail(403, "You can't change this person's role.") : fail(404, "User not found");
    }

    return NextResponse.json({ status: "success" });
  } catch (error) {
    console.error("PATCH /user/management/role error:", error);
    return fail(500, "Couldn't change the role. Try again.");
  }
}
