import Image from "next/image";
import Link from "next/link";
import React from "react";

interface Props {
  username: string;
  width?: number;
  height?: number;
  className?: string;
  url: string;
}

const Avatar = ({
  width = 40,
  height = 40,
  url,
  username,
  className,
}: Props) => {
  return (
    <Link
      href={`/profile/${username}`}
      className="flex-shrink-0 rounded-full focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300"
    >
      <Image
        src={url}
        height={height}
        width={width}
        alt={username}
        className={`rounded-full cursor-pointer object-cover border-2 border-black bg-zinc-800 ${
          className || ""
        }`}
      />
    </Link>
  );
};

export default Avatar;
