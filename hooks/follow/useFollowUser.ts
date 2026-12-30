import { useMutation, useQueryClient } from "@tanstack/react-query";
import { forgetHomeFeed } from "@/hooks/home/homeFeedCache";
import { toast } from "sonner";

export const useFollowUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["follow"],
    onSuccess: () => forgetHomeFeed(queryClient),
    mutationFn: async (followingId: string) => {
      try {
        await fetch(`/api/follow/${followingId}`, {
          method: "POST",
        });
      } catch (error) {
        console.error(error);
        toast.error("Faild to follow user, please try again");
      }
    },
  });
};
