"use client";

import React from "react";
import { Award, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { AvatarFrame } from "@/components/avatar-frames";
import { Button } from "@/components/ui/button";
import UserPhoto from "@/components/ui/UserPhoto";
import { ComicPanel, EmptyState, Skeleton, display } from "@/components/ui/comic";
import { useApplyBadge } from "@/hooks/badges/useApplyBadge";
import { useGetMyBadges } from "@/hooks/badges/useGetMyBadges";
import { AVATAR_FRAMES, isAvatarFrame } from "@/lib/avatar-frames";
import type { InventoryBadge } from "@/types/badge-types";
import type { User } from "@/types/User";

const grid = "grid gap-8 sm:grid-cols-2 lg:grid-cols-3";

/** The signed-in user's badges, each with a button to wear it or take it off. */
const BadgeInventory = ({ user }: { user: User }) => {
  const { data: badges, isPending, isError, refetch } = useGetMyBadges();
  const { mutate, isPending: isSaving, variables } = useApplyBadge();

  if (isPending) {
    return (
      <div className={grid}>
        {[1, 2, 3].map((el) => (
          <Skeleton key={el} className="h-80" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <EmptyState
        icon={<Award />}
        title="Couldn't load your badges"
        description="Check your connection and try again."
        action={
          <Button type="button" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
        }
      />
    );
  }

  if (!badges.length) {
    return (
      <EmptyState
        icon={<Award />}
        title="No badges yet"
        description="Badges you're given will show up here, ready to wear."
      />
    );
  }

  const toggle = (badge: InventoryBadge) =>
    mutate(
      { id: badge.id, isApplied: !badge.isApplied },
      { onError: () => toast.error("Couldn't update your badge. Try again.") },
    );

  return (
    <div className={grid}>
      {badges.map((badge) => {
        const { name, title, url } = badge.badgeDefinition;
        const frame = isAvatarFrame(name) ? name : null;

        return (
          <ComicPanel
            key={badge.id}
            as="article"
            fill="ink"
            shadow={badge.isApplied ? "orange" : "none"}
            className="flex flex-col items-center text-center"
          >
            <div className="flex h-40 items-center justify-center">
              {frame ? (
                <AvatarFrame frame={frame}>
                  <UserPhoto
                    photo={user.photo}
                    alt=""
                    className="h-24 w-24 rounded-full border-2 border-black bg-zinc-800 object-cover"
                  />
                </AvatarFrame>
              ) : (
                <img src={url} alt="" className="h-24 w-24 object-contain" />
              )}
            </div>
            <h3 className={`${display.className} mt-4 text-2xl tracking-wide`}>{title}</h3>
            <p className="mb-5 mt-1 text-sm font-medium text-zinc-400">
              {frame ? AVATAR_FRAMES[frame].description : "Shown next to your name."}
            </p>
            <Button
              type="button"
              className="mt-auto"
              variant={badge.isApplied ? "secondary" : "primary"}
              aria-label={badge.isApplied ? `Take off ${title}` : `Wear ${title}`}
              disabled={isSaving}
              isLoading={isSaving && variables?.id === badge.id}
              onClick={() => toggle(badge)}
            >
              {badge.isApplied ? "Take off" : "Wear"}
            </Button>
          </ComicPanel>
        );
      })}
    </div>
  );
};

export default BadgeInventory;
