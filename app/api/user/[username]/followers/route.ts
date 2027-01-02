import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { handleError } from "@/lib/errors";
import { listFollows } from "@/services/follow.service";

/** The people who follow someone, 20 at a time. Send back `nextCursor` as ?cursor= for more; it is null at the end. */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  try {
    const { userId } = await auth();
    const { username } = await params;
    const cursor = request.nextUrl.searchParams.get("cursor");

    const { users, nextCursor } = await listFollows("followers", username, userId, cursor);
    return NextResponse.json({ status: "success", data: { followers: users, nextCursor } });
  } catch (error) {
    return handleError(error);
  }
}
