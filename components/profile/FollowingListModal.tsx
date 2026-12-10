import React from "react";
import { useFollowModalStore } from "@/store/followListsStore";
import { useGetFollowing } from "@/hooks/follow/useGetFollowing";
import UserListModal from "./UserListModal";

const FollowingListModal = () => {
  const { isFollowingModalOpen, closeFollowingModal, username } =
    useFollowModalStore();
  const { data: following, isLoading, error } = useGetFollowing(username);

  return (
    <UserListModal
      isOpen={isFollowingModalOpen}
      onClose={closeFollowingModal}
      title={`@${username} follows`}
      users={following}
      isLoading={isLoading}
      error={error}
      errorText="Couldn't load who they follow."
      emptyText="Not following anyone yet."
    />
  );
};

export default FollowingListModal;
