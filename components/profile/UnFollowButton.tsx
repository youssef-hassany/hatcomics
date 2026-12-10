import React from "react";
import { Button } from "../ui/button";
import { Check, X } from "lucide-react";
import { useUnFollowUser } from "@/hooks/follow/useUnfollowUser";

interface Props {
  setIsFollowed: React.Dispatch<React.SetStateAction<boolean | undefined>>;
  userId: string;
}

const UnFollowButton = ({ setIsFollowed, userId }: Props) => {
  const { mutateAsync: unFollowUser } = useUnFollowUser();

  const handleUnFollow = async () => {
    try {
      setIsFollowed(false);
      await unFollowUser(userId);
    } catch (error) {
      setIsFollowed(true);
      console.error(error);
    }
  };

  return (
    <Button
      type="button"
      variant="secondary"
      shadow="orange"
      onClick={handleUnFollow}
      aria-label="Following. Unfollow"
      className="group"
    >
      <Check className="h-5 w-5 group-hover:hidden" aria-hidden="true" />
      <X className="hidden h-5 w-5 group-hover:block" aria-hidden="true" />
      <span className="group-hover:hidden">Following</span>
      <span className="hidden group-hover:inline">Unfollow</span>
    </Button>
  );
};

export default UnFollowButton;
