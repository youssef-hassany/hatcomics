import Image from "next/image";
import Link from "next/link";
import React from "react";
import { AvatarFrame } from "@/components/avatar-frames";
import { resolveAvatarFrame } from "@/lib/active-badge-resolver";
import type { RawBadge } from "@/types/badge-types";

interface Props {
  username: string;
  width?: number;
  height?: number;
  className?: string;
  url: string;
  /** The user's badges; an applied avatar frame is drawn around the photo. */
  badges?: RawBadge[];
}

const Avatar = ({
  width = 40,
  height = 40,
  url,
  username,
  className,
  badges,
}: Props) => {
  return (
    <Link
      href={`/profile/${username}`}
      className="flex-shrink-0 rounded-full focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300"
    >
      <AvatarFrame frame={resolveAvatarFrame(badges)}>
        <Image
          src={url}
          height={height}
          width={width}
          alt={username}
          className={`rounded-full cursor-pointer object-cover border-2 border-black bg-zinc-800 ${
            className || ""
          }`}
        />
      </AvatarFrame>
    </Link>
  );
};

export default Avatar;
