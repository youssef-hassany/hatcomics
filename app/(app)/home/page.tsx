"use client";

import React, { Suspense, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Compass, Sparkles, Star } from "lucide-react";
import Avatar from "@/components/ui/avatar";
import { ComicPanel, HalftoneSection, SectionHeading, cn, display } from "@/components/ui/comic";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import ForYouTab from "@/components/home/ForYouTab";
import FeaturedTab from "@/components/home/FeaturedTab";
import DiscoverTab from "@/components/home/DiscoverTab";

const TABS = [
  { id: "for-you", label: "For you", Icon: Sparkles },
  { id: "featured", label: "Featured", Icon: Star },
  { id: "discover", label: "Discover", Icon: Compass },
] as const;
type TabId = (typeof TABS)[number]["id"];

const isTab = (v: string | null): v is TabId => TABS.some((t) => t.id === v);

/** The three home tabs; the choice lives in ?tab= so it survives reloads and links. */
const TabBar = ({ active, onChange }: { active: TabId; onChange: (id: TabId) => void }) => {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  // Arrow keys move between tabs (WAI-ARIA tabs pattern)
  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (index + step + TABS.length) % TABS.length;
    onChange(TABS[next].id);
    refs.current[next]?.focus();
  };

  return (
    <div role="tablist" aria-label="Home" className="mt-10 grid grid-cols-3 gap-3 sm:flex sm:gap-4">
      {TABS.map(({ id, label, Icon }, index) => {
        const selected = id === active;
        return (
          <button
            key={id}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            role="tab"
            id={`home-tab-${id}`}
            aria-selected={selected}
            aria-controls={`home-panel-${id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(id)}
            onKeyDown={(e) => onKeyDown(e, index)}
            className={cn(
              display.className,
              "flex cursor-pointer items-center justify-center gap-2 border-4 px-2 py-2 text-lg tracking-wide transition-transform sm:px-6 sm:text-2xl motion-reduce:transition-none",
              "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-yellow-300",
              selected
                ? "border-black bg-yellow-300 text-black shadow-[5px_5px_0_0_#ea580c]"
                : "border-zinc-600 bg-transparent text-zinc-200 hover:-translate-y-0.5 hover:border-zinc-100"
            )}
          >
            <Icon className="hidden h-5 w-5 sm:block" aria-hidden="true" />
            {label}
          </button>
        );
      })}
    </div>
  );
};

const HomeContent = () => {
  const { data: currentUser } = useGetLoggedInUser();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const tabParam = searchParams.get("tab");
  const active: TabId = isTab(tabParam) ? tabParam : "for-you";

  const selectTab = (id: TabId) => {
    const params = new URLSearchParams(searchParams.toString());
    if (id === "for-you") params.delete("tab"); // the default keeps a clean URL
    else params.set("tab", id);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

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

        <TabBar active={active} onChange={selectTab} />
      </HalftoneSection>

      {/* Only the open tab renders, so only its data loads */}
      <div role="tabpanel" id={`home-panel-${active}`} aria-labelledby={`home-tab-${active}`}>
        {active === "for-you" && <ForYouTab />}
        {active === "featured" && <FeaturedTab />}
        {active === "discover" && <DiscoverTab />}
      </div>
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
