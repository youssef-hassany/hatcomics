"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Bell, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ComicPanel, FormMessage, display } from "@/components/ui/comic";
import { usePushNotifications } from "@/hooks/notifications/usePushNotifications";

const DISMISS_KEY = "hc-push-prompt-dismissed-at";
const SNOOZE_DAYS = 14;
const SHOW_AFTER_MS = 5000;
// The notifications page has its own push bar; auth pages are no place for it.
const HIDDEN_ON = ["/notifications", "/sign-in", "/sign-up"];

function recentlyDismissed() {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY));
    return at > 0 && Date.now() - at < SNOOZE_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

/**
 * Card that asks signed-in users to turn on push for this device, a few
 * seconds into a visit. "Not now" hides it for SNOOZE_DAYS.
 */
export default function PushPrompt() {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const { status, isPending, error, enable } = usePushNotifications();
  const [ready, setReady] = useState(false);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    setDismissed(recentlyDismissed());
    const timer = setTimeout(() => setReady(true), SHOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // storage blocked (private mode): just hide for this visit
    }
    setDismissed(true);
  };

  const turnOn = async () => {
    if (await enable()) {
      toast.success("Push notifications are on for this device.");
      setDismissed(true);
    }
  };

  const hiddenHere = HIDDEN_ON.some((p) => pathname.startsWith(p));
  const visible =
    ready &&
    !dismissed &&
    !hiddenHere &&
    (status === "off" || status === "ios-install");

  return (
    <AnimatePresence>
      {visible && (
        <motion.section
          aria-labelledby="push-prompt-title"
          className="fixed inset-x-4 bottom-28 z-40 sm:left-auto sm:right-6 sm:w-96 md:bottom-6"
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
          transition={{ duration: 0.2 }}
        >
          <ComicPanel fill="ink" shadow="orange" padding="sm" className="relative">
            <button
              type="button"
              onClick={dismiss}
              aria-label="Close"
              className="absolute right-2 top-2 p-1 text-zinc-400 hover:text-zinc-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-300"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <h2
              id="push-prompt-title"
              className={`${display.className} flex items-center gap-2 pr-8 text-2xl tracking-wide text-yellow-300`}
            >
              <Bell className="h-5 w-5 text-orange-500" aria-hidden="true" />
              Get notified
            </h2>

            {status === "ios-install" ? (
              <>
                <p className="mt-2 text-sm text-zinc-300">
                  To get notifications on iPhone or iPad, add HatComics to your
                  Home Screen: tap <strong>Share</strong>, then{" "}
                  <strong>Add to Home Screen</strong>. Open HatComics from that
                  icon, sign in, and turn on push from Notifications.
                </p>
                <div className="mt-4 flex justify-end">
                  <Button type="button" variant="secondary" onClick={dismiss}>
                    Got it
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p className="mt-2 text-sm text-zinc-300">
                  Get a notification on this device when someone likes, comments
                  on or replies to your posts and reviews, and when people you
                  follow publish something new.
                </p>
                {error && (
                  <FormMessage tone="error" className="mt-3">
                    {error}
                  </FormMessage>
                )}
                <div className="mt-4 flex flex-wrap justify-end gap-3">
                  <Button type="button" variant="secondary" onClick={dismiss}>
                    Not now
                  </Button>
                  <Button type="button" onClick={turnOn} isLoading={isPending}>
                    Turn on
                  </Button>
                </div>
              </>
            )}
          </ComicPanel>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
