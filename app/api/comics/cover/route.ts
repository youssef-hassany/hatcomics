import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { uploadImageToR2FromServer } from "@/lib/upload-media";

const MAX_BYTES = 10 * 1024 * 1024;

const bad = (message: string) =>
  NextResponse.json({ status: "error", message }, { status: 400 });

// POST /api/comics/cover  (multipart, field "file"), admins and owners.
// Uploads a cover photo for the add/edit comic form and returns its URL;
// the comic itself is saved by the createComic/updateComic actions.
export async function POST(request: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  try {
    const formData = await request.formData().catch(() => null);
    const file = formData?.get("file");
    if (!(file instanceof File) || file.size === 0) return bad("Choose an image to upload.");
    if (!file.type.startsWith("image/")) return bad("Only image files can be used as a cover.");
    if (file.size > MAX_BYTES) return bad("That image is too big (10 MB max).");

    const { fileUrl } = await uploadImageToR2FromServer(file, "comic-covers");
    return NextResponse.json({ status: "success", data: { fileUrl } }, { status: 201 });
  } catch (error) {
    console.error("Comic cover upload failed:", error);
    return NextResponse.json(
      { status: "error", message: "Couldn't upload the cover. Try again." },
      { status: 500 },
    );
  }
}
