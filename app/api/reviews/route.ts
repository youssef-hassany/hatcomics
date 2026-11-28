import { handleError } from "@/lib/errors";
import { reviewService } from "@/services/review.service";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { status: "error", message: "Unauthorized" },
        { status: 401 },
      );
    }

    const page = Number(request.nextUrl.searchParams.get("page")) || 1;
    const result = await reviewService.listFeed(userId, page);

    return NextResponse.json({ status: "success", ...result }, { status: 200 });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { status: "error", message: "Unauthorized" },
        { status: 401 },
      );
    }

    const body = await request.json().catch(() => null);
    const { review, stats } = await reviewService.create(userId, body);

    return NextResponse.json(
      { status: "success", data: review, stats },
      { status: 201 },
    );
  } catch (error) {
    return handleError(error);
  }
}
