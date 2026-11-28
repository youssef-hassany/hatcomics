import { handleError } from "@/lib/errors";
import { releaseService } from "@/services/release.service";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

type Ctx = { params: Promise<{ id: string; releaseId: string }> };

export async function GET(_request: NextRequest, { params }: Ctx) {
  try {
    const { userId } = await auth(); // anonymous viewers are allowed
    const { id: comicId, releaseId } = await params;

    const release = await releaseService.getById(userId, comicId, releaseId);

    return NextResponse.json(
      { status: "success", data: release },
      { status: 200 },
    );
  } catch (error) {
    return handleError(error);
  }
}
