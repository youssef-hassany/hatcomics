"use client";

import React from "react";
import { X } from "lucide-react";
import { AvatarFrame } from "@/components/avatar-frames";
import IconButton from "@/components/ui/IconButton";
import UserPhoto from "@/components/ui/UserPhoto";
import { ComicButton, ComicPanel, display } from "@/components/ui/comic";
import { useBadgeOffer } from "@/hooks/badges/useBadgeOffer";
import { useDismissed } from "@/hooks/common/useDismissed";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import { AVATAR_FRAMES, type AvatarFrameName } from "@/lib/avatar-frames";
import Countdown from "./Countdown";

/** Links to a badge's claim page. Hidden once it's dismissed, claimed or its time is up. */
const ClaimBanner = ({ name }: { name: AvatarFrameName }) => {
  const { msLeft, isOpen } = useBadgeOffer(name);
  const { data: user } = useGetLoggedInUser();
  const [dismissed, dismiss] = useDismissed(`claim-banner:${name}`);

  if (!isOpen || dismissed) return null;

  const { title } = AVATAR_FRAMES[name];

  return (
    <ComicPanel
      as="aside"
      fill="ink"
      shadow="orange"
      aria-label={`Claim the ${title} avatar frame`}
      className="relative mt-10 flex flex-col items-center gap-6 text-center lg:flex-row lg:pr-16 lg:text-left"
    >
      <IconButton
        label={`Dismiss the ${title} banner`}
        onClick={dismiss}
        className="absolute right-2 top-2"
      >
        <X className="h-5 w-5" aria-hidden="true" />
      </IconButton>
      <div className="m-5 shrink-0">
        <AvatarFrame frame={name}>
          <UserPhoto
            photo={user?.photo}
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
