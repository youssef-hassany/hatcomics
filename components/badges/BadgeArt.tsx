import React from "react";
import { AvatarFrame } from "@/components/avatar-frames";
import UserPhoto from "@/components/ui/UserPhoto";
import { isAvatarFrame } from "@/lib/avatar-frames";
import type { BadgeOption } from "@/types/badge-types";

interface Props {
  badge: BadgeOption;
  /** Shown inside avatar frames; the placeholder is used without one. */
  photo?: string | null;
}

/** A badge's picture: a frame around an avatar, or the icon shown next to a name. */
const BadgeArt = ({ badge, photo }: Props) =>
  isAvatarFrame(badge.name) ? (
    <AvatarFrame frame={badge.name}>
      <UserPhoto
        photo={photo}
        alt=""
        className="h-24 w-24 rounded-full border-2 border-black bg-zinc-800 object-cover"
      />
    </AvatarFrame>
  ) : (
    <img src={badge.url} alt="" className="h-24 w-24 object-contain" />
  );

export default BadgeArt;
