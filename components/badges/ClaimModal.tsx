"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AvatarFrame } from "@/components/avatar-frames";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import UserPhoto from "@/components/ui/UserPhoto";
import { ComicButton } from "@/components/ui/comic";
import { useBadgeOffer } from "@/hooks/badges/useBadgeOffer";
import { useDismissed } from "@/hooks/common/useDismissed";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import { AVATAR_FRAMES, type AvatarFrameName } from "@/lib/avatar-frames";
import { getBadgeClaim } from "@/lib/badge-claims";
import Countdown from "./Countdown";

const SHOW_AFTER_MS = 1200;
// The claim page itself, the comic reader, sign-in, and pages with a form being filled in.
const HIDDEN_ON = /^\/(badges|studio|sign-in|sign-up|dashboard)(\/|$)|\/(create|manage|add-[^/]+)(\/|$)/;

interface Props {
  name: AvatarFrameName;
}

/** Tells a signed-in user, once, that a badge can be claimed. Closing it any way counts as seen. */
const ClaimModal = ({ name }: Props) => {
  const [seen, markSeen] = useDismissed(`claim-modal:${name}`);
  // Stays mounted after it's seen, so it can animate out.
  const [started, setStarted] = useState(false);
  const claim = getBadgeClaim(name);
  const live = !!claim && Date.now() < claim.endsAt.getTime();

  useEffect(() => {
    if (!seen && live) setStarted(true);
  }, [seen, live]);

  return started ? <Offer name={name} seen={seen} markSeen={markSeen} /> : null;
};

const Offer = ({ name, seen, markSeen }: Props & { seen: boolean; markSeen: () => void }) => {
  const pathname = usePathname();
  const { msLeft, isOpen } = useBadgeOffer(name);
  const { data: user } = useGetLoggedInUser();
  const { title, description } = AVATAR_FRAMES[name];

  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), SHOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Modal
      isOpen={ready && isOpen && !seen && !HIDDEN_ON.test(pathname)}
      onClose={markSeen}
      title={`Claim the ${title} frame`}
    >
      <div className="flex flex-col items-center gap-5 text-center sm:gap-6">
        <div className="m-6 sm:m-9">
          <AvatarFrame frame={name}>
            <UserPhoto
              photo={user?.photo}
              alt={`The ${title} frame around your avatar`}
              className="h-24 w-24 rounded-full border-2 border-black bg-zinc-800 object-cover sm:h-32 sm:w-32"
            />
          </AvatarFrame>
        </div>
        <p className="max-w-md text-base font-medium sm:text-lg leading-snug">
          {description} It goes around your profile picture across HatComics, and it&apos;s free
          until the timer runs out.
        </p>
        <Countdown msLeft={msLeft} />
        <div className="flex items-center justify-center gap-4 pb-2">
          <Button type="button" variant="secondary" onClick={markSeen}>
            Not now
          </Button>
          <ComicButton size="sm" href={`/badges/${name}`} shadow="light" onClick={markSeen}>
            Claim it
          </ComicButton>
        </div>
      </div>
    </Modal>
  );
};

export default ClaimModal;
