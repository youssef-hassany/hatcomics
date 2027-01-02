import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, requireSignedIn } from "@/lib/api-auth";
import { ServiceError, handleError } from "@/lib/errors";
import { feedbackSchema } from "@/lib/feedback";
import { feedbackService } from "@/services/feedback.service";

/** Feedback, newest first (admins only). Send back `nextCursor` as ?cursor= for more. */
export async function GET(request: NextRequest) {
  try {
    const guard = await requireAdmin();
    if (!guard.ok) return guard.response;

    const data = await feedbackService.listFeedback(request.nextUrl.searchParams.get("cursor"));
    return NextResponse.json({ status: "success", data });
  } catch (error) {
    return handleError(error);
  }
}

/** Send feedback: stars, text or both (any signed-in user). */
export async function POST(request: NextRequest) {
  try {
    const guard = await requireSignedIn();
    if (!guard.ok) return guard.response;

    const parsed = feedbackSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new ServiceError(400, parsed.error.issues[0].message);

    await feedbackService.sendFeedback(guard.userId, parsed.data);
    return NextResponse.json({ status: "success" }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
