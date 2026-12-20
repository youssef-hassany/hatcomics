"use client";

import React from "react";
import { AvatarFrame } from "@/components/avatar-frames";
import { ComicButton, ComicPanel, display } from "@/components/ui/comic";
import { useGetMyBadges } from "@/hooks/badges/useGetMyBadges";
import { useTimeLeft } from "@/hooks/common/useTimeLeft";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import { AVATAR_FRAMES, type AvatarFrameName } from "@/lib/avatar-frames";
import { getBadgeClaim } from "@/lib/badge-claims";
import Countdown from "./Countdown";

/** Links to a badge's claim page. Hidden once the badge is claimed or its time is up. */
const ClaimBanner = ({ name }: { name: AvatarFrameName }) => {
  const endsAt = getBadgeClaim(name)?.endsAt.toISOString() ?? "";
  const msLeft = useTimeLeft(endsAt);
  const { data: user } = useGetLoggedInUser();
  const { data: badges } = useGetMyBadges();

  if (!badges || badges.some((b) => b.badgeDefinition.name === name)) return null;
  if (!msLeft || msLeft <= 0) return null;

  const { title } = AVATAR_FRAMES[name];

  return (
    <ComicPanel
      as="aside"
      fill="ink"
      shadow="orange"
      aria-label={`Claim the ${title} avatar frame`}
      className="mt-10 flex flex-col items-center gap-6 text-center lg:flex-row lg:text-left"
    >
      <div className="m-5 shrink-0">
        <AvatarFrame frame={name}>
          <img
            src={user?.photo || "/placeholder-avatar.png"}
            alt=""
            className="h-20 w-20 rounded-full border-2 border-black bg-zinc-800 object-cover"
          />
        </AvatarFrame>
      </div>
      <div className="lg:flex-1">
        <h2 className={`${display.className} text-3xl leading-none tracking-wide`}>
          {title} avatar frame
        </h2>
        <p className="mt-2 text-base font-medium text-zinc-300">
          Free to claim for a limited time. Wear it around your profile picture.
        </p>
      </div>
      <Countdown msLeft={msLeft} />
      <ComicButton href={`/badges/${name}`}>Claim it</ComicButton>
    </ComicPanel>
  );
};

export default ClaimBanner;
