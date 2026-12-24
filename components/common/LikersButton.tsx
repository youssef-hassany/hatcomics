"use client";

import React, { useState } from "react";
import { Users } from "lucide-react";
import UserListModal from "@/components/profile/UserListModal";
import { useGetLikers } from "@/hooks/likes/useGetLikers";
import type { LikeTarget } from "@/types/Common";

interface Props {
  contentType: LikeTarget;
  contentId: string;
  /** Current number of likes. The button is hidden when there are none. */
  count: number;
}

/** Sits next to a like button and opens a list of the people who liked it. */
const LikersButton = ({ contentType, contentId, count }: Props) => {
  const [isOpen, setIsOpen] = useState(false);
  // Feeds show many of these, so the modal is only added once it's needed
  const [wasOpened, setWasOpened] = useState(false);
  const { data: users, isLoading, error } = useGetLikers(contentType, contentId, isOpen);

  const open = () => {
    setWasOpened(true);
    setIsOpen(true);
  };

  return (
    <>
      {count > 0 && (
        <button
          type="button"
          onClick={open}
          aria-haspopup="dialog"
          aria-label="See who liked this"
          title="See who liked this"
          className="inline-flex cursor-pointer items-center px-2 py-1 opacity-70 transition-colors hover:text-orange-500 hover:opacity-100 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300 motion-reduce:transition-none"
        >
          <Users className="h-4 w-4" aria-hidden="true" />
        </button>
      )}

      {wasOpened && (
        // Clicks in the modal would otherwise reach cards that open on click
        <span className="contents" onClick={(e) => e.stopPropagation()}>
          <UserListModal
            isOpen={isOpen}
            onClose={() => setIsOpen(false)}
            title="Liked by"
            users={users}
            isLoading={isLoading}
            error={error}
            errorText="Couldn't load likes."
            emptyText="No likes yet."
          />
        </span>
      )}
    </>
  );
};

export default LikersButton;
