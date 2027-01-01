import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { commentService } from "@/services/comment.service";
import { postService } from "@/services/post.service";
import { reviewService } from "@/services/review.service";
import { roadmapService } from "@/services/roadmap.service";
import { userService } from "@/services/user.service";

const fail = (status: number, message: string) =>
  NextResponse.json({ status: "error", message }, { status });

/** Bans a user, resets their points and deletes what they posted. Admins only; only the owner can ban an admin, and the owner can't be banned. */
export async function PATCH(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireAdmin();
    if (!guard.ok) return guard.response;

    const { id } = await params;
    const userToBan = await userService.getUserById(id);
    if (!userToBan) return fail(404, "User not found");
    if (userToBan.role === "owner") return fail(403, "You can't ban me bro");
    if (userToBan.id === guard.userId) return fail(403, "You can't ban yourself.");
    if (userToBan.role === "admin" && guard.role !== "owner") return fail(403, "Only the owner can ban an admin.");

    await userService.banUser(id);
    await reviewService.deleteUserReviews(id);
    await postService.deleteUserPosts(id);
    await roadmapService.deleteUserRoadmaps(id);
    await commentService.deleteUserComments(id);

    return NextResponse.json({ status: "success", message: "User Banned Successfully" });
  } catch (error) {
    console.error("PATCH /user/management/ban error:", error);
    return fail(500, "Couldn't finish the ban. Check the banned list, then try again.");
  }
}
