"use client";

import React from "react";
import { ArrowLeft, CircleAlert } from "lucide-react";
import { ComicButton } from "@/components/ui/comic";
import StatusScreen from "@/components/ui/StatusScreen";
import UserBanToggle from "../user/UserBanToggle";

interface Props {
  isBanned?: boolean;
  userId?: string;
}

const UserBannedMsg = ({ userId, isBanned }: Props) => {
  return (
    <StatusScreen
      icon={<CircleAlert />}
      sticker="Banned!"
      title="Banned account"
      description="This account has been banned for breaking the HatComics rules."
      actions={
        <>
          <ComicButton
            size="sm"
            variant="yellow"
            onClick={() => window.history.back()}
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            Go back
          </ComicButton>
          <UserBanToggle isBanned={isBanned} userId={userId} />
        </>
      }
    />
  );
};

export default UserBannedMsg;
