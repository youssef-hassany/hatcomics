"use client";

import React from "react";
import { Newspaper, Stars, Users } from "lucide-react";
import { ComicPanel, HalftoneSection, Skeleton, display } from "@/components/ui/comic";
import { useGetStats } from "@/hooks/stats/useGetStats";

/** Dashboard tab: how many users, reviews and posts the site has. */
const StatsPanel = () => {
  const { data: stats, isLoading } = useGetStats();

  const tiles = [
    { label: "Users", value: stats?.usersNum, Icon: Users, fill: "yellow" as const },
    { label: "Reviews", value: stats?.reviewsNum, Icon: Stars, fill: "orange" as const },
    { label: "Posts", value: stats?.postsNum, Icon: Newspaper, fill: "sky" as const },
  ];

  return (
    <HalftoneSection variant="ink" width="5xl" className="pb-16 pt-10">
      <ul className="grid gap-8 sm:grid-cols-3">
        {tiles.map(({ label, value, Icon, fill }) => (
          <li key={label}>
            <ComicPanel fill={fill} shadow="light" padding="md" className="text-black">
              <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider">
                <Icon className="h-5 w-5" aria-hidden="true" />
                {label}
              </p>
              {isLoading ? (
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
  );
};

export default StatsPanel;
