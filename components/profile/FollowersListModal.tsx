import React from "react";
import { useFollowModalStore } from "@/store/followListsStore";
import { useFollowList } from "@/hooks/follow/useFollowList";
import UserListModal from "./UserListModal";

const FollowersListModal = () => {
  const { isFollowersModalOpen, closeFollowersModal, username } =
    useFollowModalStore();
  const { users, isLoading, error, more } = useFollowList("followers", username, isFollowersModalOpen);

  return (
    <UserListModal
      isOpen={isFollowersModalOpen}
      onClose={closeFollowersModal}
      title={`@${username}'s followers`}
      users={users}
      isLoading={isLoading}
      error={error}
      more={more}
      errorText="Couldn't load followers."
      emptyText="No followers yet."
    />
  );
};

export default FollowersListModal;
