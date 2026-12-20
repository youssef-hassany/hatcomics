"use client";

import React, { Suspense } from "react";
import { Compass, Sparkles, Star } from "lucide-react";
import Avatar from "@/components/ui/avatar";
import { ComicPanel, HalftoneSection, SectionHeading, display } from "@/components/ui/comic";
import { PageTabPanel, PageTabs, useTabParam, type PageTab } from "@/components/ui/PageTabs";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import ForYouTab from "@/components/home/ForYouTab";
import ClaimBanner from "@/components/badges/ClaimBanner";
import FeaturedTab from "@/components/home/FeaturedTab";
import DiscoverTab from "@/components/home/DiscoverTab";

type TabId = "for-you" | "featured" | "discover";
const TABS: readonly PageTab<TabId>[] = [
  { id: "for-you", label: "For you", Icon: Sparkles },
  { id: "featured", label: "Featured", Icon: Star },
  { id: "discover", label: "Discover", Icon: Compass },
];

const HomeContent = () => {
  const { data: currentUser } = useGetLoggedInUser();
  const [active, selectTab] = useTabParam(TABS);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#101014]">
      {/* Welcome */}
      <HalftoneSection variant="ink" width="7xl" className="pb-10 pt-16 md:pt-12">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            as="h1"
            size="md"
            tilt
            subtitle="What your mutuals are reading, what the community loves, and where to find more."
          >
            Welcome back, {currentUser?.fullname || "comic fan"}!
          </SectionHeading>

          {currentUser?.rank && currentUser.rank > 3 && (
            <ComicPanel
              fill="ink"
              shadow="orange"
              shadowSize="sm"
              padding="none"
              className="flex shrink-0 items-center gap-3 px-4 py-3"
            >
              <Avatar
                url={currentUser.photo || "/placeholder-avatar.png"}
                username={currentUser.username}
                badges={currentUser.badges}
                className="h-10 w-10"
              />
              <div>
                <p className="text-sm font-semibold text-zinc-400">Your rank</p>
                <p className={`${display.className} text-3xl leading-none tracking-wide text-yellow-300`}>
                  #{currentUser.rank}
                </p>
              </div>
            </ComicPanel>
          )}
        </div>

        <ClaimBanner name="doctor-doom" />

        <PageTabs tabs={TABS} active={active} onChange={selectTab} label="Home" idPrefix="home" className="mt-10" />
      </HalftoneSection>

      {/* Only the open tab renders, so only its data loads */}
      <PageTabPanel idPrefix="home" active={active}>
        {active === "for-you" && <ForYouTab />}
        {active === "featured" && <FeaturedTab />}
        {active === "discover" && <DiscoverTab />}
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
