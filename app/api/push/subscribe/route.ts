import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireSignedIn } from "@/lib/api-auth";

const subscriptionSchema = z.object({
  endpoint: z.url(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

// Save this browser's push subscription for the signed-in user.
export async function POST(req: NextRequest) {
  const guard = await requireSignedIn();
  if (!guard.ok) return guard.response;

  const parsed = subscriptionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { status: "error", message: "Invalid push subscription." },
      { status: 400 },
    );
  }

  const { endpoint, keys } = parsed.data;
  try {
    // Upsert on endpoint: if another account used this browser before,
    // the subscription moves to the current user.
    await prisma.pushSubscription.upsert({
      where: { endpoint },
      create: { endpoint, p256dh: keys.p256dh, auth: keys.auth, userId: guard.userId },
      update: { p256dh: keys.p256dh, auth: keys.auth, userId: guard.userId },
    });
    return NextResponse.json({ status: "success" }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { status: "error", message: `Internal Server error: ${error}` },
      { status: 500 },
    );
  }
}

// Remove this browser's subscription: push turned off, or the user signed
// out. No sign-in required, since it also runs after sign-out; the endpoint
// is an unguessable URL only that browser holds, so knowing it is the proof.
export async function DELETE(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const endpoint = typeof body?.endpoint === "string" ? body.endpoint : null;
  if (!endpoint) {
    return NextResponse.json(
      { status: "error", message: "Missing endpoint." },
      { status: 400 },
    );
  }

  await prisma.pushSubscription.deleteMany({
    where: { endpoint },
  });
  return NextResponse.json({ status: "success" }, { status: 200 });
}
