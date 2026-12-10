"use client";

import React from "react";
import { Shield, Home, ArrowLeft } from "lucide-react";
import { ComicButton } from "@/components/ui/comic";
import StatusScreen from "@/components/ui/StatusScreen";

const NotAuthorized = () => {
  return (
    <StatusScreen
      icon={<Shield />}
      sticker="Halt!"
      title="Access denied"
      description="Your account doesn't have permission to see this page. If you think it should, contact an admin."
      actions={
        <>
          <ComicButton size="sm" href="/" icon={<Home className="h-5 w-5" />}>
            Go to home
          </ComicButton>
          <ComicButton
            size="sm"
            variant="yellow"
            onClick={() => window.history.back()}
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            Go back
          </ComicButton>
        </>
      }
    />
  );
};

export default NotAuthorized;
