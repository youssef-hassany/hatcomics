import { sendNotification, setVapidDetails } from "web-push";
import { prisma } from "@/lib/db";

export type PushPayload = {
  title: string;
  body: string;
  /** Page opened when the notification is clicked. */
  url?: string;
  /** Notifications with the same tag replace each other instead of stacking. */
  tag?: string;
};

const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const privateKey = process.env.VAPID_PRIVATE_KEY;
const subject = process.env.VAPID_SUBJECT || "mailto:hatcomicsorg@gmail.com";

/** False when the VAPID keys are missing; sendPush then does nothing. */
export const pushEnabled = Boolean(publicKey && privateKey);
if (pushEnabled) setVapidDetails(subject, publicKey!, privateKey!);

// Push services allow up to 4 KB; keep bodies short.
const clip = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;

const CHUNK = 500;

async function send(userIds: string[] | "all", payload: PushPayload) {
  if (!pushEnabled) return;
  if (userIds !== "all" && userIds.length === 0) return;

  const body = JSON.stringify({
    title: clip(payload.title, 120),
    body: clip(payload.body, 240),
    url: payload.url || "/notifications",
    tag: payload.tag,
  });

  let cursor: string | undefined;
  // Page through subscriptions so a large fan-out never loads them all at once.
  for (;;) {
    const subs = await prisma.pushSubscription.findMany({
      where: userIds === "all" ? {} : { userId: { in: userIds } },
      orderBy: { id: "asc" },
      take: CHUNK,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    });
    if (subs.length === 0) return;

    const results = await Promise.allSettled(
      subs.map((s) =>
        sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          body,
          { TTL: 60 * 60 * 24 },
        ),
      ),
    );

    // 404/410: the browser dropped the subscription (permission revoked,
    // site data cleared, ...). Forget it.
    const gone = subs
      .filter((_, i) => {
        const r = results[i];
        if (r.status === "fulfilled") return false;
        const code = (r.reason as { statusCode?: number })?.statusCode;
        return code === 404 || code === 410;
      })
      .map((s) => s.id);
    if (gone.length) {
      await prisma.pushSubscription.deleteMany({ where: { id: { in: gone } } });
    }

    if (subs.length < CHUNK) return;
    cursor = subs[subs.length - 1].id;
  }
}

/**
 * Send a push to every device of the given users (or everyone with "all").
 * Fire-and-forget: never throws and never delays the caller's response.
 */
export function sendPush(userIds: string[] | "all", payload: PushPayload) {
  if (!pushEnabled) return;
  send(userIds, payload).catch((error) =>
    console.error("Push notification failed:", error),
  );
}
