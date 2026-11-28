import { handleError } from "@/lib/errors";
import { releaseService } from "@/services/release.service";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Ctx) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { status: "error", message: "Unauthorized" },
        { status: 401 },
      );
    }

    const resolvedParams = await params;
    const comicId = resolvedParams?.id;

    if (!comicId) {
      return NextResponse.json(
        { status: "error", message: "Comic ID is required" },
        { status: 400 },
      );
    }

    const body = await request.json().catch(() => null);

    const result = await releaseService.createBulk(userId, comicId, body);

    return NextResponse.json(
      {
        status: "success",
        message: `${result.created} releases added`,
        data: result,
      },
      { status: 201 },
    );
  } catch (error) {
    return handleError(error);
  }
}
