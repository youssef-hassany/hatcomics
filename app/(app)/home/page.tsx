"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { Compass, Sparkles, Users } from "lucide-react";
import { HalftoneSection, display } from "@/components/ui/comic";
import { PageTabPanel, PageTabs, useTabParam, type PageTab } from "@/components/ui/PageTabs";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import type { HomeTab } from "@/hooks/home/useHomeFeed";
import DiscoverTab from "@/components/home/DiscoverTab";
import HomeFeed from "@/components/home/HomeFeed";

const TABS: readonly PageTab<HomeTab | "discover">[] = [
  { id: "for-you", label: "For you", Icon: Sparkles },
  { id: "following", label: "Following", Icon: Users },
  { id: "discover", label: "Discover", Icon: Compass },
];

const HomeContent = () => {
  const { data: currentUser } = useGetLoggedInUser();
  const [active, selectTab] = useTabParam(TABS);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#101014]">
      {/* Kept short, so the feed starts on the first screen */}
      <HalftoneSection variant="ink" width="7xl" className="px-4 pb-5 pt-5 sm:px-6 md:pt-8">
        <div className="mx-auto max-w-2xl">
          <div className="flex items-baseline justify-between gap-4">
            <h1 className={`${display.className} truncate text-2xl tracking-wide text-zinc-100 sm:text-3xl`}>
              Welcome back, {currentUser?.fullname || "comic fan"}!
            </h1>
            {currentUser?.rank && currentUser.rank > 3 && (
              <Link href="/top-users" className="shrink-0 text-sm font-semibold text-zinc-400 hover:text-zinc-100">
                Your rank{" "}
                <span className={`${display.className} text-xl tracking-wide text-yellow-300`}>
                  #{currentUser.rank}
                </span>
              </Link>
            )}
          </div>
          <PageTabs tabs={TABS} active={active} onChange={selectTab} label="Home" idPrefix="home" className="mt-4" />
        </div>
      </HalftoneSection>

      <PageTabPanel idPrefix="home" active={active}>
        {active === "discover" ? (
          <DiscoverTab />
        ) : (
          <HalftoneSection variant="ink" width="7xl" rule={false} className="px-4 pb-16 pt-7 sm:px-6">
            <div className="mx-auto max-w-2xl">
              <HomeFeed key={active} tab={active} />
            </div>
          </HalftoneSection>
        )}
      </PageTabPanel>
    </div>
  );
};

// useSearchParams needs a Suspense boundary
const HomePage = () => (
  <Suspense fallback={<div className="min-h-screen bg-[#101014]" />}>
    <HomeContent />
  </Suspense>
);

export default HomePage;
