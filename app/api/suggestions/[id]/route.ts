import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { handleError } from "@/lib/errors";
import { feedbackService } from "@/services/feedback.service";

/** Delete a suggestion (admins only). */
export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const guard = await requireAdmin();
    if (!guard.ok) return guard.response;

    await feedbackService.deleteSuggestion((await params).id);
    return NextResponse.json({ status: "success" });
  } catch (error) {
    return handleError(error);
  }
}
