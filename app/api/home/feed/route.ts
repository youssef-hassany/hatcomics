import { NextRequest, NextResponse } from "next/server";
import { requireSignedIn } from "@/lib/api-auth";
import { ServiceError, handleError } from "@/lib/errors";
import { FIRST_PAGE, decodeCursor, encodeCursor } from "@/lib/feed";
import { feedService } from "@/services/feed.service";

/**
 * GET /api/home/feed?tab=for-you|following&cursor=
 * The home feed: everything readers share, newest first. Send back `nextCursor`
 * for the next page; it is null at the end.
 */
export async function GET(request: NextRequest) {
  try {
    const guard = await requireSignedIn();
    if (!guard.ok) return guard.response;

    const params = request.nextUrl.searchParams;
    const tab = params.get("tab") ?? "for-you";
    if (tab !== "for-you" && tab !== "following") throw new ServiceError(400, "Unknown tab");

    const cursorParam = params.get("cursor");
    const cursor = cursorParam ? decodeCursor(cursorParam) : FIRST_PAGE;
    if (!cursor) throw new ServiceError(400, "Bad cursor");

    const { items, next, followsNobody } = await feedService.getPage(guard.userId, tab, cursor);
    return NextResponse.json({
      status: "success",
      data: { items, nextCursor: next && encodeCursor(next), followsNobody },
    });
  } catch (error) {
    return handleError(error);
  }
}
