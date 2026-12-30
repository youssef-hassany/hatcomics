import { NextResponse } from "next/server";
import { requireSignedIn } from "@/lib/api-auth";
import { handleError } from "@/lib/errors";
import { feedService } from "@/services/feed.service";

/** GET /api/home/readers: top readers you don't follow yet. */
export async function GET() {
  try {
    const guard = await requireSignedIn();
    if (!guard.ok) return guard.response;
    return NextResponse.json({
      status: "success",
      data: await feedService.readersToFollow(guard.userId),
    });
  } catch (error) {
    return handleError(error);
  }
}
