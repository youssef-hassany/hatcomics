"use client";

import React from "react";
import { Bangers } from "next/font/google";
import { useGetTopUsers } from "@/hooks/user/useGetTopUsers";
import Avatar from "@/components/ui/avatar";
import PointsInfoIcon from "@/components/top-users/PointsInfoIcon";

// Comic lettering for headings, rank numbers and point bubbles
const display = Bangers({ weight: "400", subsets: ["latin"], display: "swap" });

type TopUser = NonNullable<ReturnType<typeof useGetTopUsers>["data"]>[number];

/* Speech bubble used for points. The tail points at the name it belongs to. */
const Bubble = ({
  children,
  tail = "top",
  className = "",
}: {
  children: React.ReactNode;
  tail?: "top" | "left";
  className?: string;
}) => (
  <div
    className={`${display.className} relative rounded-xl border-[3px] border-zinc-950 bg-zinc-100 tracking-wide text-zinc-950 ${className}`}
  >
    <span
      aria-hidden
      className={
        tail === "top"
          ? "absolute -top-[9px] left-6 h-4 w-4 rotate-45 border-l-[3px] border-t-[3px] border-zinc-950 bg-zinc-100"
          : "absolute -left-[9px] top-1/2 h-4 w-4 -translate-y-1/2 rotate-45 border-b-[3px] border-l-[3px] border-zinc-950 bg-zinc-100"
      }
    />
    <span className="relative">{children}</span>
  </div>
);

/* A comic panel for ranks 1 to 3. First place is the only filled panel. */
const TopCard = ({
  user,
  rank,
  className = "",
}: {
  user: TopUser;
  rank: 1 | 2 | 3;
  className?: string;
}) => {
  const first = rank === 1;
  const avatarSize = first ? 112 : 88;

  return (
    <article
      className={`relative flex flex-col items-center border-[3px] border-zinc-100 text-center ${
        first
          ? "bg-orange-500 px-6 pb-8 pt-10 text-zinc-950 shadow-[8px_8px_0_#fafafa] md:px-8 md:pb-12"
          : "bg-zinc-900 px-5 pb-6 pt-8 text-zinc-100 shadow-[6px_6px_0_#3f3f46]"
      } ${className}`}
    >
      <span
        className={`${display.className} absolute -left-3 -top-4 flex h-12 w-12 items-center justify-center border-[3px] border-zinc-950 bg-zinc-100 text-2xl text-zinc-950 md:-left-4 ${
          first ? "md:h-14 md:w-14 md:text-3xl" : ""
        }`}
      >
        #{rank}
      </span>

      <Avatar
        username={user.username}
        url={user.photo}
        width={avatarSize}
        height={avatarSize}
        className={`border-[3px] ${
          first
            ? "h-28 w-28 border-zinc-950"
            : "h-[88px] w-[88px] border-zinc-100"
        }`}
      />

      <h3
        className={`mt-4 max-w-full break-words font-extrabold leading-tight ${
          first ? "text-2xl" : "text-lg"
        }`}
      >
        {user.fullname}
      </h3>
      <p
        className={`text-sm font-medium ${
          first ? "text-zinc-950/70" : "text-zinc-400"
        }`}
      >
        @{user.username}
      </p>

      <Bubble className={`mt-6 px-4 py-1.5 ${first ? "text-3xl" : "text-xl"}`}>
        {user.points.toLocaleString()} pts
      </Bubble>
    </article>
  );
};

const StateScreen = ({
  title,
  message,
}: {
  title: string;
  message: string;
}) => (
  <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-4">
    <div className="max-w-sm border-[3px] border-zinc-100 bg-zinc-900 p-8 text-center shadow-[6px_6px_0_#f97316]">
      <h1
        className={`${display.className} mb-2 text-4xl tracking-wide text-zinc-100`}
      >
        {title}
      </h1>
      <p className="text-zinc-400">{message}</p>
    </div>
  </div>
);

const TopUsersPage = () => {
  const { data: users, isLoading, error } = useGetTopUsers();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950">
        <div
          role="status"
          aria-label="Loading"
          className="h-14 w-14 animate-spin rounded-full border-4 border-zinc-700 border-t-orange-500 motion-reduce:animate-none"
        />
      </div>
    );
  }

  if (error) {
    return (
      <StateScreen
        title="Page torn"
        message="We couldn't load the leaderboard. Refresh to try again."
      />
    );
  }

  if (!users || users.length === 0) {
    return (
      <StateScreen
        title="Empty panel"
        message="No heroes on the board yet. Be the first."
      />
    );
  }

  const [first, second, third] = users;
  const remaining = users.slice(3);

  return (
    <div className="relative min-h-screen overflow-hidden bg-zinc-950 px-4 py-10 md:py-16">
      {/* Halftone dots, fading out down the page */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[32rem]"
        style={{
          backgroundImage: "radial-gradient(#3f3f46 1.5px, transparent 1.8px)",
          backgroundSize: "14px 14px",
          WebkitMaskImage: "linear-gradient(to bottom, black, transparent)",
          maskImage: "linear-gradient(to bottom, black, transparent)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-5xl">
        {/* Header */}
        <header className="mb-14 text-center md:mb-20">
          <h1
            className={`${display.className} text-6xl tracking-wide text-zinc-100 [text-shadow:4px_4px_0_#f97316] md:text-8xl md:[text-shadow:6px_6px_0_#f97316]`}
          >
            Top heroes
          </h1>
          <p className="mt-6 inline-block border-[3px] border-zinc-950 bg-amber-300 px-4 py-2 text-sm font-bold text-zinc-950 md:text-base">
            The most dedicated readers on the site
          </p>
        </header>

        {/* Top 3: stacked on mobile, podium on desktop */}
        <section className="mb-16 grid grid-cols-1 gap-10 md:mb-24 md:grid-cols-3 md:items-end md:gap-8">
          {first && <TopCard user={first} rank={1} className="md:order-2" />}
          {second && <TopCard user={second} rank={2} className="md:order-1" />}
          {third && <TopCard user={third} rank={3} className="md:order-3" />}
        </section>

        {/* Everyone else */}
        {remaining.length > 0 && (
          <section className="mx-auto max-w-3xl">
            <div className="mb-8 flex items-center gap-4">
              <h2
                className={`${display.className} text-3xl tracking-wide text-zinc-100 md:text-4xl`}
              >
                Rising heroes
              </h2>
              <span aria-hidden className="h-[3px] flex-1 bg-zinc-700" />
            </div>

            <ol className="space-y-4">
              {remaining.map((user, index) => (
                <li
                  key={user.id}
                  className="flex items-center gap-3 border-[3px] border-zinc-700 bg-zinc-900 p-3 shadow-[4px_4px_0_#3f3f46] transition-[transform,box-shadow,border-color] duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-orange-500 hover:shadow-[6px_6px_0_#f97316] motion-reduce:transition-none md:gap-5 md:p-4"
                >
                  <span
                    className={`${display.className} w-10 shrink-0 text-center text-3xl text-orange-500 md:w-12 md:text-4xl`}
                  >
                    {index + 4}
                  </span>

                  <Avatar
                    username={user.username}
                    url={user.photo}
                    width={52}
                    height={52}
                    className="h-12 w-12 shrink-0 border-[3px] border-zinc-100 md:h-[52px] md:w-[52px]"
                  />

                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-base font-extrabold text-zinc-100 md:text-lg">
                      {user.fullname}
                    </h3>
                    <p className="truncate text-sm text-zinc-400">
                      @{user.username}
                    </p>
                  </div>

                  <Bubble
                    tail="left"
                    className="ml-2 shrink-0 px-3 py-1 text-lg md:text-xl"
                  >
                    {user.points.toLocaleString()} pts
                  </Bubble>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>

      <PointsInfoIcon />
    </div>
  );
};

export default TopUsersPage;
