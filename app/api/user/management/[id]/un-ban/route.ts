import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { userService } from "@/services/user.service";

const fail = (status: number, message: string) =>
  NextResponse.json({ status: "error", message }, { status });

/** Lets a banned user back in. What the ban deleted isn't restored. Admins only. */
export async function PATCH(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireAdmin();
    if (!guard.ok) return guard.response;

    const { id } = await params;
    if (!(await userService.getUserById(id))) return fail(404, "User not found");

    await userService.unBanUser(id);

    return NextResponse.json({ status: "success", message: "User UnBanned Successfully" });
  } catch (error) {
    console.error("PATCH /user/management/un-ban error:", error);
    return fail(500, "Couldn't remove the ban. Try again.");
  }
}
