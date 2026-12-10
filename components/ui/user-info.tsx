import React from "react";
import { ActiveBadge } from "@/types/badge-types";
import BadgeDisplay from "./badge-display";

interface Props {
  fullname: string;
  username: string;
  points: number;
  activeBadge: ActiveBadge;
}

const UserInfo = ({ fullname, username, activeBadge }: Props) => {
  return (
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-1.5">
        <h3 className="font-bold text-base leading-tight truncate">
          {fullname}
        </h3>
        <BadgeDisplay badge={activeBadge} size="sm" />
      </div>
      <p className="text-sm font-medium opacity-60 truncate">@{username}</p>
    </div>
  );
};

export default UserInfo;
