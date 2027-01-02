import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { handleError } from "@/lib/errors";
import { feedbackService } from "@/services/feedback.service";

/** How much feedback there is, and its ratings (admins only). */
export async function GET() {
  try {
    const guard = await requireAdmin();
    if (!guard.ok) return guard.response;

    return NextResponse.json({ status: "success", data: await feedbackService.getStats() });
  } catch (error) {
    return handleError(error);
  }
}
