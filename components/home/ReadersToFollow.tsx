"use client";

import { useState } from "react";
import FollowHandler from "@/components/profile/FollowHandler";
import Avatar from "@/components/ui/avatar";
import UserInfo from "@/components/ui/user-info";
import { ComicPanel, display } from "@/components/ui/comic";
import { resolveActiveBadge } from "@/lib/active-badge-resolver";
import type { FeedReader } from "@/types/Feed";

const ReaderRow = ({ reader }: { reader: FeedReader }) => {
  const [isFollowed, setIsFollowed] = useState<boolean | undefined>(false);
  return (
    <li className="flex items-center gap-3">
      <Avatar url={reader.photo} username={reader.username} badges={reader.badges} className="h-11 w-11" />
      <UserInfo
        fullname={reader.fullname}
        username={reader.username}
        points={reader.points}
        activeBadge={resolveActiveBadge(reader.points, reader.badges)}
      />
      <FollowHandler isFollowed={!!isFollowed} setIsFollowed={setIsFollowed} userId={reader.id} />
    </li>
  );
};

/** Readers with the most points that you don't follow yet. */
export default function ReadersToFollow({ readers }: { readers: FeedReader[] }) {
  return (
    <ComicPanel as="section" fill="ink" shadow="orange" padding="none" className="px-4 pb-5 pt-4 sm:px-6">
      <h2 className={`${display.className} mb-4 text-2xl leading-tight tracking-wide`}>Readers to follow</h2>
      <ul className="space-y-4">
        {readers.map((reader) => (
          <ReaderRow key={reader.id} reader={reader} />
        ))}
      </ul>
    </ComicPanel>
  );
}
