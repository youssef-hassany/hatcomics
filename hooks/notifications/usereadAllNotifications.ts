import { useMutation, useQueryClient } from "@tanstack/react-query";
import { READ_MUTATION, markReadInCache, refetchAfterRead } from "./optimisticRead";

const readAllNotifications = async () => {
  const response = await fetch("/api/notifications/read-all", {
    method: "PATCH",
  });

  if (!response.ok) {
    throw new Error("Failed to mark all notifications as read");
  }
};

export const useReadAllNotification = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: READ_MUTATION,
    mutationFn: readAllNotifications,
    onMutate: () => markReadInCache(queryClient),
    onError: (_error, _params, undo) => undo?.(),
    onSettled: () => refetchAfterRead(queryClient),
  });
};
