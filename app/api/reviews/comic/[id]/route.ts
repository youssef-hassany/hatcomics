import { handleError } from "@/lib/errors";
import { reviewService } from "@/services/review.service";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

type Ctx = { params: Promise<{ id: string }> };

// GET /api/reviews/comic/:id                 -> title-level reviews only
// GET /api/reviews/comic/:id?releaseId=xyz   -> reviews of that release
export async function GET(request: NextRequest, { params }: Ctx) {
  try {
    const { userId } = await auth(); // anonymous viewers are allowed
    const { id } = await params;
    const releaseId = request.nextUrl.searchParams.get("releaseId");

    const reviews = await reviewService.listByComic(userId, id, releaseId);

    return NextResponse.json(
      { status: "success", data: reviews },
      { status: 200 },
    );
  } catch (error) {
    return handleError(error);
  }
}
