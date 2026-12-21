"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactNode, useEffect, useState } from "react";
import { Toaster } from "sonner";
import UserBannedProvider from "./UserBannedProvider";
import PushLinkOpener from "./PushLinkOpener";
import PushSignOutCleanup from "./PushSignOutCleanup";

/** True below Tailwind's md breakpoint, where the phone bottom bar shows. */
function useBelowMd() {
  const [below, setBelow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767.98px)");
    const update = () => setBelow(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return below;
}

export default function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  const belowMd = useBelowMd();

  return (
    <>
      <Toaster
        // Above the phone bottom bar (shown below md)
        offset={belowMd ? { bottom: 96 } : undefined}
        mobileOffset={{ bottom: 96 }}
        toastOptions={{
          style: {
            background: "oklch(27.4% 0.006 286.033)",
            color: "oklch(64.6% 0.222 41.116)",
          },
        }}
      />
      <PushSignOutCleanup />
      <PushLinkOpener />
      <QueryClientProvider client={queryClient}>
        <UserBannedProvider>{children}</UserBannedProvider>
      </QueryClientProvider>
    </>
  );
}
