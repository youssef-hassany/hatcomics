import { NextRequest, NextResponse } from "next/server";
import { announcementSchema } from "@/lib/announcements";
import { requireAdmin } from "@/lib/api-auth";
import { prisma } from "@/lib/db";
import { pushEnabled } from "@/lib/push";
import { notificationService } from "@/services/notification.service";

const serverError = (error: unknown) => {
  console.error("/api/announcements error:", error);
  return NextResponse.json(
    { status: "error", message: "Internal server error" },
    { status: 500 },
  );
};

/** The latest announcements and how many people a push would reach (admins only). */
export async function GET() {
  try {
    const guard = await requireAdmin();
    if (!guard.ok) return guard.response;

    const [sent, pushUsers] = await Promise.all([
      prisma.broadcastNotification.findMany({
        where: { type: "ADMIN_ANNOUNCEMENT" },
        select: { id: true, title: true, content: true, url: true, createdAt: true },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      prisma.user.count({ where: { pushSubscriptions: { some: {} } } }),
    ]);

    return NextResponse.json({ status: "success", data: { sent, pushUsers, pushEnabled } });
  } catch (error) {
    return serverError(error);
  }
}

/** Notify every user, in the app and by push (admins only). */
export async function POST(request: NextRequest) {
  try {
    const guard = await requireAdmin();
    if (!guard.ok) return guard.response;

    const parsed = announcementSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { status: "error", message: parsed.error.issues[0].message },
        { status: 400 },
      );
    }

    const { title, content, url } = parsed.data;
    await notificationService.createAdminAnnouncement(title, content, url);

    return NextResponse.json({ status: "success" }, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}
