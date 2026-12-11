"use client";

import { Bell, BellOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/comic";
import { usePushNotifications } from "@/hooks/notifications/usePushNotifications";

const hints = {
  on: "Push is on for this device. You'll get likes, comments, replies and new posts from people you follow even when HatComics is closed.",
  off: "Get likes, comments, replies and new posts from people you follow on this device, even when HatComics is closed.",
  denied: "Notifications are blocked for HatComics in this browser. Allow them in the site settings to turn push on.",
  "ios-install": "On iPhone and iPad, push works only from the home-screen app: tap Share, then Add to Home Screen, then open HatComics from that icon and sign in there.",
  unsupported: "This browser can't receive push notifications. On iPhone and iPad, update to iOS 16.4 or later.",
  insecure: "Push notifications need the site to be opened over HTTPS.",
  "not-configured": "Push notifications aren't set up on this server yet.",
} as const;

export default function PushNotificationToggle() {
  const { status, isPending, error, enable, disable } = usePushNotifications();

  if (status === "loading") return null;

  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-[3px] border-zinc-800 bg-zinc-950 p-4">
      <p className="max-w-xl text-sm text-zinc-300">{hints[status]}</p>

      {(status === "on" || status === "off") && (
        <Button
          type="button"
          variant="secondary"
          onClick={status === "on" ? disable : enable}
          isLoading={isPending}
        >
          {!isPending &&
            (status === "on" ? (
              <BellOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Bell className="h-4 w-4" aria-hidden="true" />
            ))}
          {status === "on" ? "Turn off push" : "Turn on push"}
        </Button>
      )}

      {error && <FormMessage tone="error">{error}</FormMessage>}
    </div>
  );
}
