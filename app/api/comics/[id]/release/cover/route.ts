import { handleError } from "@/lib/errors";
import { releaseService } from "@/services/release.service";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

// POST /api/comics/:id/release/cover  (multipart, field "file")
// Uploads a release cover for the add/edit forms (admins and owners) and
// returns its URL; the release itself is saved by the usual create/update.
export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { status: "error", message: "Unauthorized" },
        { status: 401 },
      );
    }
    const formData = await request.formData().catch(() => null);
    const data = await releaseService.uploadCover(userId, formData?.get("file"));
    return NextResponse.json({ status: "success", data }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
