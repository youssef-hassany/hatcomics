import React from "react";
import { useFollowModalStore } from "@/store/followListsStore";
import { useFollowList } from "@/hooks/follow/useFollowList";
import UserListModal from "./UserListModal";

const FollowingListModal = () => {
  const { isFollowingModalOpen, closeFollowingModal, username } =
    useFollowModalStore();
  const { users, isLoading, error, more } = useFollowList("following", username, isFollowingModalOpen);

  return (
    <UserListModal
      isOpen={isFollowingModalOpen}
      onClose={closeFollowingModal}
      title={`@${username} follows`}
      users={users}
      isLoading={isLoading}
      error={error}
      more={more}
      errorText="Couldn't load who they follow."
      emptyText="Not following anyone yet."
    />
  );
};

export default FollowingListModal;
