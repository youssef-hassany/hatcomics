import { handleError } from "@/lib/errors";
import { releaseService } from "@/services/release.service";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { announce } from "@/lib/indexnow";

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

    const { id: comicId } = await params;
    const body = await request.json().catch(() => null); // bad JSON -> 400, not 500

    const release = await releaseService.create(userId, comicId, body);
    announce(`/comics/${comicId}/releases/${release.id}`, `/comics/${comicId}`);

    return NextResponse.json(
      { status: "success", message: "Release added", data: release },
      { status: 201 },
    );
  } catch (error) {
    return handleError(error);
  }
}

export async function GET(_request: NextRequest, { params }: Ctx) {
  try {
    const { id: comicId } = await params;
    const data = await releaseService.listByComic(comicId);
    return NextResponse.json({ status: "success", data }, { status: 200 });
  } catch (error) {
    return handleError(error);
  }
}
