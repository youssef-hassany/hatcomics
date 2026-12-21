import type { QueryClient } from "@tanstack/react-query";
import type { NotificationsData } from "@/types/Notification";

const LIST = ["notifications"];
const COUNT = ["notifications-count"];

/** Shared by the read mutations, so the last one to finish does the refetch. */
export const READ_MUTATION = ["read-notifications"];

/**
 * Shows notifications as read before the server has saved it: one by id, or
 * all of them. Returns a function that puts the previous state back.
 */
export async function markReadInCache(queryClient: QueryClient, id?: string) {
  // A fetch already on its way would bring the unread state back.
  await Promise.all([
    queryClient.cancelQueries({ queryKey: LIST }),
    queryClient.cancelQueries({ queryKey: COUNT }),
  ]);
  const list = queryClient.getQueryData<NotificationsData>(LIST);
  const count = queryClient.getQueryData<number>(COUNT);

  let marked = 0;
  const read = <T extends { id: string; isRead: boolean }>(items: T[]) =>
    items.map((n) => {
      if (n.isRead || (id && n.id !== id)) return n;
      marked++;
      return { ...n, isRead: true };
    });

  if (list) {
    queryClient.setQueryData<NotificationsData>(LIST, {
      individual: read(list.individual),
      broadcast: read(list.broadcast),
    });
  }
  if (count !== undefined) {
    queryClient.setQueryData<number>(COUNT, id ? Math.max(0, count - marked) : 0);
  }

  return () => {
    queryClient.setQueryData(LIST, list);
    queryClient.setQueryData(COUNT, count);
  };
}

/** Matches the screen to the server, once no other read is still being saved. */
export function refetchAfterRead(queryClient: QueryClient) {
  if (queryClient.isMutating({ mutationKey: READ_MUTATION }) > 1) return;
  queryClient.invalidateQueries({ queryKey: LIST });
  queryClient.invalidateQueries({ queryKey: COUNT });
}
