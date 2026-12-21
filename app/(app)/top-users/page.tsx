"use client";

import React, { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import { useGetTopUsers } from "@/hooks/user/useGetTopUsers";
import Avatar from "@/components/ui/avatar";
import PointsInfoIcon from "@/components/top-users/PointsInfoIcon";
import PageLoadingSpinner from "@/components/ui/PageLoadingSpinner";
import StatusScreen from "@/components/ui/StatusScreen";
import { CloudOff, Search, Trophy } from "lucide-react";
import { Input } from "@/components/ui/Input";
import {
  CaptionBox,
  ComicButton,
  HalftoneSection,
  SectionHeading,
  display,
} from "@/components/ui/comic";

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
      className={`relative flex flex-col items-center border-[3px] border-zinc-100 text-center focus-within:outline focus-within:outline-4 focus-within:outline-offset-4 focus-within:outline-yellow-300 ${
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
        badges={user.badges}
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
        <Link
          href={`/profile/${user.username}`}
          className="focus-visible:outline-none after:absolute after:inset-0"
        >
          {user.fullname}
        </Link>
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

/* One row of the ranked list. The whole row opens the profile. */
const UserRow = ({ user, rank }: { user: TopUser; rank: number }) => (
  <li className="relative flex items-center gap-3 border-[3px] border-zinc-700 bg-zinc-900 p-3 shadow-[4px_4px_0_#3f3f46] transition-[transform,box-shadow,border-color] duration-150 focus-within:border-orange-500 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-orange-500 hover:shadow-[6px_6px_0_#ea580c] motion-reduce:transition-none md:gap-5 md:p-4">
    <span
      className={`${display.className} w-10 shrink-0 text-center text-3xl text-orange-500 md:w-12 md:text-4xl`}
    >
      {rank}
    </span>

    <Avatar
      username={user.username}
      badges={user.badges}
      url={user.photo}
      width={52}
      height={52}
      className="h-12 w-12 shrink-0 border-[3px] border-zinc-100 md:h-[52px] md:w-[52px]"
    />

    <div className="min-w-0 flex-1">
      <h3 className="truncate text-base font-extrabold text-zinc-100 md:text-lg">
        <Link
          href={`/profile/${user.username}`}
          className="focus-visible:outline-none after:absolute after:inset-0"
        >
          {user.fullname}
        </Link>
      </h3>
      <p className="truncate text-sm text-zinc-400">@{user.username}</p>
    </div>

    <Bubble tail="left" className="ml-2 shrink-0 px-3 py-1 text-lg md:text-xl">
      {user.points.toLocaleString()} pts
    </Bubble>
  </li>
);

const TopUsersPage = () => {
  const { data: users, isLoading, error } = useGetTopUsers();
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);

  // Search by name or username; each match keeps its place on the board
  const matches = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase().replace(/^@/, "");
    if (!q || !users) return null;
    return users
      .map((user, index) => ({ user, rank: index + 1 }))
      .filter(
        ({ user }) =>
          user.username.toLowerCase().includes(q) ||
          user.fullname?.toLowerCase().includes(q),
      );
  }, [users, deferredQuery]);

  if (isLoading) return <PageLoadingSpinner />;

  if (error) {
    return (
      <StatusScreen
        icon={<CloudOff />}
        sticker="Torn!"
        stickerTone="yellow"
        title="Page torn"
        description="We couldn't load the leaderboard. Refresh to try again."
        showSupport={false}
      />
    );
  }

  if (!users || users.length === 0) {
    return (
      <StatusScreen
        icon={<Trophy />}
        sticker="Empty!"
        stickerTone="yellow"
        title="Empty panel"
        description="No heroes on the board yet. Write a review or a post and be the first."
        showSupport={false}
        actions={
          <ComicButton size="sm" href="/posts/create">
            Write a post
          </ComicButton>
        }
      />
    );
  }

  const [first, second, third] = users;
  const remaining = users.slice(3);

  return (
    <div className="min-h-screen bg-[#101014]">
      <HalftoneSection
        variant="ink"
        width="5xl"
        rule={false}
        className="pb-16 pt-16 md:pb-24 md:pt-14"
      >
        {/* Header */}
        <header className="mb-10 flex flex-col items-center text-center md:mb-14">
          <SectionHeading as="h1" size="hero" align="center">
            Top heroes
          </SectionHeading>
          <CaptionBox
            tone="yellow"
            size="sm"
            tilt="left"
            className="mt-6 not-italic"
          >
            The most dedicated readers on the site
          </CaptionBox>
        </header>

        {/* Find someone */}
        <div className="mx-auto mb-14 max-w-xl md:mb-20">
          <Input
            type="search"
            aria-label="Search users by name or username"
            placeholder="Find a reader by name or @username"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>

        {matches ? (
          <section aria-live="polite" className="mx-auto max-w-3xl">
            {matches.length > 0 ? (
              <>
                <p className="mb-6 text-base font-semibold text-zinc-400">
                  {matches.length} {matches.length === 1 ? "reader" : "readers"}{" "}
                  found
                </p>
                <ol className="space-y-4">
                  {matches.map(({ user, rank }) => (
                    <UserRow key={user.id} user={user} rank={rank} />
                  ))}
                </ol>
              </>
            ) : (
              <p className="text-center text-lg text-zinc-400">
                No one matches &ldquo;{query.trim()}&rdquo;. Check the spelling,
                or try part of the name.
              </p>
            )}
          </section>
        ) : (
          <>
            {/* Top 3: stacked on mobile, podium on desktop */}
            <section className="mb-16 grid grid-cols-1 gap-10 md:mb-24 md:grid-cols-3 md:items-end md:gap-8">
              {first && (
                <TopCard user={first} rank={1} className="md:order-2" />
              )}
              {second && (
                <TopCard user={second} rank={2} className="md:order-1" />
              )}
              {third && (
                <TopCard user={third} rank={3} className="md:order-3" />
              )}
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
                    <UserRow key={user.id} user={user} rank={index + 4} />
                  ))}
                </ol>
              </section>
            )}
          </>
        )}
      </HalftoneSection>

      <PointsInfoIcon />
    </div>
  );
};

export default TopUsersPage;
