"use client";

import NotAuthorized from "@/components/common/NotAuthorized";
import PageHeader from "@/components/ui/PageHeader";
import PageLoadingSpinner from "@/components/ui/PageLoadingSpinner";
import { useGetStats } from "@/hooks/stats/useGetStats";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import { BarChart3, Newspaper, Stars, Users } from "lucide-react";
import { ComicPanel, HalftoneSection, Skeleton, display } from "@/components/ui/comic";
import React from "react";

const StatsPage = () => {
  const { data: user, isLoading } = useGetLoggedInUser();
  const { data: stats, isLoading: statsLoading } = useGetStats();

  if (isLoading) return <PageLoadingSpinner />;

  if (user?.role !== "owner" && user?.role !== "admin") {
    return <NotAuthorized />;
  }

  const tiles = [
    { label: "Users", value: stats?.usersNum, Icon: Users, fill: "yellow" as const },
    { label: "Reviews", value: stats?.reviewsNum, Icon: Stars, fill: "orange" as const },
    { label: "Posts", value: stats?.postsNum, Icon: Newspaper, fill: "sky" as const },
  ];

  return (
    <div className="min-h-screen bg-[#101014]">
      <PageHeader
        Icon={BarChart3}
        title={`Hey, ${user.username}`}
        description="Today's HatComics numbers."
        width="5xl"
      />
      <HalftoneSection variant="ink" width="5xl" className="pb-16 pt-6">
        <ul className="grid gap-8 sm:grid-cols-3">
          {tiles.map(({ label, value, Icon, fill }) => (
            <li key={label}>
              <ComicPanel fill={fill} shadow="light" padding="md" className="text-black">
                <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {label}
                </p>
                {statsLoading ? (
                  <Skeleton onLight className="mt-3 h-14 w-24" />
                ) : (
                  <p className={`${display.className} mt-2 text-6xl leading-none`}>
                    {value?.toLocaleString() ?? "–"}
                  </p>
                )}
              </ComicPanel>
            </li>
          ))}
        </ul>
      </HalftoneSection>
    </div>
  );
};

export default StatsPage;
