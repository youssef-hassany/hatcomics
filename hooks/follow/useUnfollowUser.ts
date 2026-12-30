import { useMutation, useQueryClient } from "@tanstack/react-query";
import { forgetHomeFeed } from "@/hooks/home/homeFeedCache";
import { toast } from "sonner";

export const useUnFollowUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["un-follow"],
    onSuccess: () => forgetHomeFeed(queryClient),
    mutationFn: async (followingId: string) => {
      try {
        await fetch(`/api/follow/${followingId}`, {
          method: "DELETE",
        });
      } catch (error) {
        console.error(error);
        toast.error("Faild to remove follow from user, please try again");
      }
    },
  });
};
