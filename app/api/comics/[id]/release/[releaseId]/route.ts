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

// PATCH /api/comics/:id/release/:releaseId -> edit (admins and owners)
export async function PATCH(request: NextRequest, { params }: Ctx) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { status: "error", message: "Unauthorized" },
        { status: 401 },
      );
    }
    const { id: comicId, releaseId } = await params;
    const body = await request.json().catch(() => null); // bad JSON -> 400, not 500

    const release = await releaseService.update(userId, comicId, releaseId, body);

    return NextResponse.json(
      { status: "success", message: "Release updated", data: release },
      { status: 200 },
    );
  } catch (error) {
    return handleError(error);
  }
}

// DELETE /api/comics/:id/release/:releaseId -> delete (admins and owners)
export async function DELETE(_request: NextRequest, { params }: Ctx) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { status: "error", message: "Unauthorized" },
        { status: 401 },
      );
    }
    const { id: comicId, releaseId } = await params;

    const data = await releaseService.remove(userId, comicId, releaseId);

    return NextResponse.json(
      { status: "success", message: "Release deleted", data },
      { status: 200 },
    );
  } catch (error) {
    return handleError(error);
  }
}
