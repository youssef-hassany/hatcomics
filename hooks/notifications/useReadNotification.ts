import { useMutation, useQueryClient } from "@tanstack/react-query";
import { READ_MUTATION, markReadInCache, refetchAfterRead } from "./optimisticRead";

interface Params {
  notificationId: string | undefined;
  notificationType: "user" | "broadcast";
}

const readNotification = async (params: Params) => {
  const { notificationId, notificationType } = params;

  if (!notificationId) return;

  try {
    const response = await fetch(`/api/notifications/${notificationId}`, {
      method: "PATCH",
      keepalive: true, // finishes even if the notification leaves the site
      body: JSON.stringify({ notificationType }),
    });
    if (!response.ok) {
      throw new Error("Error loading notifications");
    }
  } catch (error) {
    console.error(error);
    throw error;
  }
};

export const useReadNotification = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: READ_MUTATION,
    mutationFn: readNotification,
    onMutate: ({ notificationId }) =>
      notificationId ? markReadInCache(queryClient, notificationId) : undefined,
    onError: (_error, _params, undo) => undo?.(),
    onSettled: () => refetchAfterRead(queryClient),
  });
};
