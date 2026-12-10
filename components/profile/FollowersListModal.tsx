import React from "react";
import { useFollowModalStore } from "@/store/followListsStore";
import { useGetFollowers } from "@/hooks/follow/useGetFollowers";
import UserListModal from "./UserListModal";

const FollowersListModal = () => {
  const { isFollowersModalOpen, closeFollowersModal, username } =
    useFollowModalStore();
  const { data: followers, isLoading, error } = useGetFollowers(username);

  return (
    <UserListModal
      isOpen={isFollowersModalOpen}
      onClose={closeFollowersModal}
      title={`@${username}'s followers`}
      users={followers}
      isLoading={isLoading}
      error={error}
      errorText="Couldn't load followers."
      emptyText="No followers yet."
    />
  );
};

export default FollowersListModal;
