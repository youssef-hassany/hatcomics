import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, requireSignedIn } from "@/lib/api-auth";
import { ServiceError, handleError } from "@/lib/errors";
import { suggestionSchema } from "@/lib/feedback";
import { feedbackService } from "@/services/feedback.service";

/** Suggestions, newest first (admins only). Send back `nextCursor` as ?cursor= for more. */
export async function GET(request: NextRequest) {
  try {
    const guard = await requireAdmin();
    if (!guard.ok) return guard.response;

    const data = await feedbackService.listSuggestions(request.nextUrl.searchParams.get("cursor"));
    return NextResponse.json({ status: "success", data });
  } catch (error) {
    return handleError(error);
  }
}

/** Send a suggestion (any signed-in user). An anonymous one is saved without its sender. */
export async function POST(request: NextRequest) {
  try {
    const guard = await requireSignedIn();
    if (!guard.ok) return guard.response;

    const parsed = suggestionSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new ServiceError(400, parsed.error.issues[0].message);

    const { content, anonymous } = parsed.data;
    await feedbackService.sendSuggestion(anonymous ? null : guard.userId, content);
    return NextResponse.json({ status: "success" }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}
