"use client";

import React from "react";
import { Newspaper, Stars, UserPlus, Users, type LucideIcon } from "lucide-react";
import { ComicPanel, HalftoneSection, Skeleton, display } from "@/components/ui/comic";
import { useGetStats } from "@/hooks/stats/useGetStats";

/** "2 more joined than yesterday" */
const comparedToYesterday = (today: number, yesterday: number) => {
  const difference = today - yesterday;
  if (difference === 0) return "Same as yesterday";
  return `${Math.abs(difference).toLocaleString()} ${difference > 0 ? "more" : "fewer"} joined than yesterday`;
};

/** Dashboard tab: how many users, reviews and posts the site has, and who joined today. */
const StatsPanel = () => {
  const { data: stats, isLoading } = useGetStats();

  const tiles: {
    label: string;
    value?: number;
    /** Small print under the number. */
    note?: string;
    Icon: LucideIcon;
    fill: "yellow" | "white" | "orange" | "sky";
  }[] = [
    { label: "Users", value: stats?.usersNum, Icon: Users, fill: "yellow" },
    {
      label: "Joined today",
      value: stats?.joinedToday,
      note: stats && comparedToYesterday(stats.joinedToday, stats.joinedYesterday),
      Icon: UserPlus,
      fill: "white",
    },
    { label: "Reviews", value: stats?.reviewsNum, Icon: Stars, fill: "orange" },
    { label: "Posts", value: stats?.postsNum, Icon: Newspaper, fill: "sky" },
  ];

  return (
    <HalftoneSection variant="ink" width="5xl" className="pb-16 pt-10">
      <ul className="grid gap-8 sm:grid-cols-2">
        {tiles.map(({ label, value, note, Icon, fill }) => (
          <li key={label}>
            <ComicPanel fill={fill} shadow="light" padding="md" className="h-full text-black">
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
              {note && <p className="mt-2 text-sm font-semibold text-zinc-600">{note}</p>}
            </ComicPanel>
          </li>
        ))}
      </ul>
    </HalftoneSection>
  );
};

export default StatsPanel;
