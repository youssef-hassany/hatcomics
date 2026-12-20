import React from "react";
import Avatar from "../ui/avatar";
import Link from "next/link";
import { display } from "@/components/ui/comic";
import type { RawBadge } from "@/types/badge-types";

interface Props {
  title: string;
  image: string;
  user: {
    fullname: string;
    photo: string;
    username: string;
    badges?: RawBadge[];
  };
  url: string;
}

/** A list on the /lists page: cover, title and creator. */
const ListPreview = ({ image, title, user, url }: Props) => {
  return (
    <Link
      href={url}
      className="group block focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-yellow-300"
    >
      <div className="aspect-[2/3] overflow-hidden border-4 border-zinc-100 bg-zinc-800 shadow-[6px_6px_0_0_#ea580c] transition-transform group-hover:-rotate-1 group-hover:-translate-y-1 motion-reduce:transition-none">
        <img src={image || "/hatcomics.png"} alt="" className="h-full w-full object-cover" />
      </div>
      <h3
        dir="auto"
        className={`${display.className} mt-4 line-clamp-2 text-2xl leading-tight tracking-wide text-zinc-100 transition-colors group-hover:text-yellow-300 motion-reduce:transition-none`}
      >
        {title}
      </h3>
      <div className="mt-1 flex items-center gap-2 text-sm font-medium text-zinc-400">
        <Avatar url={user.photo} username={user.username} badges={user.badges} className="h-6 w-6" />
        <span className="truncate">@{user.username}</span>
      </div>
    </Link>
  );
};

export default ListPreview;
