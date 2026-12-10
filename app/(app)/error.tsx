"use client";

import { useEffect } from "react";
import { Home, RotateCcw, Zap } from "lucide-react";
import { ComicButton } from "@/components/ui/comic";
import StatusScreen from "@/components/ui/StatusScreen";

/** Catches runtime errors in app pages that don't have their own error screen. */
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusScreen
      icon={<Zap />}
      sticker="Kaboom!"
      title="Something broke"
      description="This page hit an error while loading. Try again, or head back home."
      actions={
        <>
          <ComicButton size="sm" onClick={reset} icon={<RotateCcw className="h-5 w-5" />}>
            Try again
          </ComicButton>
          <ComicButton size="sm" variant="yellow" href="/home" icon={<Home className="h-5 w-5" />}>
            Go home
          </ComicButton>
        </>
      }
    />
  );
}
