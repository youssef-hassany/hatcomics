"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { toast } from "sonner";
import { AvatarFrame } from "@/components/avatar-frames";
import { Button } from "@/components/ui/button";
import UserPhoto from "@/components/ui/UserPhoto";
import { ComicButton, SectionHeading } from "@/components/ui/comic";
import { useApplyBadge } from "@/hooks/badges/useApplyBadge";
import { useClaimBadge } from "@/hooks/badges/useClaimBadge";
import { useGetMyBadges } from "@/hooks/badges/useGetMyBadges";
import { useTimeLeft } from "@/hooks/common/useTimeLeft";
import { useGetLoggedInUser } from "@/hooks/user/useGetLoggedInUser";
import { AVATAR_FRAMES, type AvatarFrameName } from "@/lib/avatar-frames";
import Countdown from "./Countdown";

interface Props {
  name: AvatarFrameName;
  /** ISO time the claim closes. */
  endsAt: string;
  /** The same moment, written out, e.g. "December 22 at 11:59 PM Cairo time". */
  endsAtLabel: string;
  /** The only username that may claim it, or null when anyone can. */
  onlyFor: string | null;
}

const ClaimBadge = ({ name, endsAt, endsAtLabel, onlyFor }: Props) => {
  const router = useRouter();
  const { isLoaded, isSignedIn } = useAuth();
  const { data: user } = useGetLoggedInUser();
  const { data: badges, isLoading: isLoadingBadges } = useGetMyBadges();
  const { mutate: claim, isPending: isClaiming } = useClaimBadge();
  const { mutate: apply, isPending: isApplying } = useApplyBadge();

  const msLeft = useTimeLeft(endsAt);

  const { title, description } = AVATAR_FRAMES[name];
  const owned = badges?.find((b) => b.badgeDefinition.name === name);
  const ended = msLeft !== null && msLeft <= 0;
  const reserved = !!onlyFor && !!user && user.username !== onlyFor;

  const handleClaim = () => {
    if (!isSignedIn) {
      // Clerk brings them back here afterwards. A reserved badge's owner already has an account.
      const authPage = onlyFor ? "/sign-in" : "/sign-up";
      router.push(`${authPage}?redirect_url=${encodeURIComponent(`/badges/${name}`)}`);
      return;
    }
    claim(name, {
      onSuccess: () => toast.success(`${title} is in your badges`),
      onError: (error) => toast.error(error.message),
    });
  };

  const handleWear = () => {
    if (!owned) return;
    apply(
      { id: owned.id, isApplied: true },
      {
        onSuccess: () => toast.success(`You're wearing ${title}`),
        onError: () => toast.error("Couldn't update your badge. Try again."),
      },
    );
  };

  return (
    <div className="grid items-center gap-14 md:grid-cols-2">
      <div className="flex justify-center p-10 md:order-last">
        <AvatarFrame frame={name}>
          <UserPhoto
            photo={user?.photo}
            alt={`The ${title} frame around ${user ? "your" : "an"} avatar`}
            className="h-44 w-44 rounded-full border-2 border-black bg-zinc-800 object-cover sm:h-56 sm:w-56"
          />
        </AvatarFrame>
      </div>

      <div>
        <SectionHeading as="h1" size="lg" tilt subtitle={description}>
          {title} avatar frame
        </SectionHeading>

        <div className="mt-8">
          <Countdown msLeft={msLeft} />
          <p className="mt-3 text-base font-medium text-zinc-400">
            {ended
              ? `Claiming closed on ${endsAtLabel}.`
              : onlyFor
                ? `Reserved for @${onlyFor} until ${endsAtLabel}.`
                : `Free to claim until ${endsAtLabel}.`}
          </p>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-5">
          {owned ? (
            <>
              {!owned.isApplied && (
                <Button type="button" size="md" isLoading={isApplying} onClick={handleWear}>
                  Wear it now
                </Button>
              )}
              {user && (
                <ComicButton variant="outline" href={`/profile/${user.username}`}>
                  Go to my profile
                </ComicButton>
              )}
              <p role="status" className="w-full text-lg font-semibold text-yellow-300">
                {owned.isApplied ? "You're wearing this frame." : "Claimed. It's in your badges."}
              </p>
            </>
          ) : (
            <Button
              type="button"
              size="lg"
              disabled={
                ended || reserved || !isLoaded || isLoadingBadges || (!!isSignedIn && !!onlyFor && !user)
              }
              isLoading={isClaiming}
              onClick={handleClaim}
            >
              {ended ? "Time's up" : reserved ? "Reserved" : "Claim"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ClaimBadge;
