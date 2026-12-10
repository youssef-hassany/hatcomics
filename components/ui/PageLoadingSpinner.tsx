import React from "react";
import { display, halftone } from "@/components/ui/comic";

/** Full-page loading screen: a spinning ink-and-orange panel with a caption. */
const PageLoadingSpinner = () => {
  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center gap-8 bg-[#101014]"
      style={halftone("rgba(255,255,255,0.07)", 16)}
      role="status"
      aria-live="polite"
    >
      <div className="h-14 w-14 animate-spin border-4 border-zinc-100 bg-orange-600 shadow-[4px_4px_0_0_#000] [animation-duration:1.4s] motion-reduce:animate-none" />
      <p
        className={`${display.className} border-4 border-black bg-yellow-300 px-4 py-1 text-2xl tracking-wide text-black shadow-[4px_4px_0_0_#ea580c] -rotate-2`}
      >
        Loading…
      </p>
    </div>
  );
};

export default PageLoadingSpinner;
