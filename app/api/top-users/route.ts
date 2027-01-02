import { NextRequest, NextResponse } from "next/server";
import { handleError } from "@/lib/errors";
import { listTopUsers } from "@/services/leaderboard.service";

/**
 * GET /api/top-users?search=&cursor=
 * The leaderboard, 20 people at a time. Send back `nextCursor` as ?cursor= for
 * more; it is null at the end.
 */
export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const { users, ...rest } = await listTopUsers(params.get("search") ?? "", params.get("cursor"));
    return NextResponse.json({ status: "success", data: users, ...rest });
  } catch (error) {
    return handleError(error);
  }
}
