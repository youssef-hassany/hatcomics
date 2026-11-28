import { handleError } from "@/lib/errors";
import { reviewService } from "@/services/review.service";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Ctx) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { status: "error", message: "Unauthorized" },
        { status: 401 },
      );
    }

    const { id } = await params;
    const review = await reviewService.getById(userId, id);

    return NextResponse.json(
      { status: "success", data: review },
      { status: 200 },
    );
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: NextRequest, { params }: Ctx) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { status: "error", message: "Unauthorized" },
        { status: 401 },
      );
    }

    const { id } = await params;
    const stats = await reviewService.remove(userId, id);

    return NextResponse.json(
      { status: "success", message: "Review deleted successfully", stats },
      { status: 200 },
    );
  } catch (error) {
    return handleError(error);
  }
}
