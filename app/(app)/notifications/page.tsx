"use client";

import { useState, useCallback, useMemo } from "react";
import { useGetNotifications } from "@/hooks/notifications/useGetNotifications";
import { useReadAllNotification } from "@/hooks/notifications/usereadAllNotifications";
import NotificationsSkeleton from "@/components/notifications/NotificationsSkeleton";
import NotificationHeader from "@/components/notifications/NotificationHeader";
import NotificationFilters from "@/components/notifications/NotificationFilters";
import NotificationList from "@/components/notifications/NotificationList";
import PushNotificationToggle from "@/components/notifications/PushNotificationToggle";
import { FormMessage, HalftoneSection } from "@/components/ui/comic";

type FilterType = "all" | "activity" | "announcement";

export default function NotificationsPage() {
  const [filter, setFilter] = useState<FilterType>("all");

  // Fetch notifications using the hook
  const { data: notificationsData, isLoading, error } = useGetNotifications();

  // Mutation hooks for marking as read
  const { mutate: readAll, isPending: isMarkingAllAsRead } =
    useReadAllNotification();

  // Memoize combined notifications
  const allNotifications = useMemo(() => {
    return [
      ...(notificationsData?.individual || []).map((n) => ({
        ...n,
        notifType: "activity" as const,
      })),
      ...(notificationsData?.broadcast || []).map((n) => ({
        ...n,
        notifType: "announcement" as const,
      })),
    ].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [notificationsData]);

  // Memoize filtered notifications
  const filteredNotifications = useMemo(() => {
    return allNotifications.filter((n) => {
      if (filter === "all") return true;
      return n.notifType === filter;
    });
  }, [allNotifications, filter]);

  // Memoize unread count
  const unreadCount = useMemo(() => {
    return allNotifications.filter((n) => !n.isRead).length;
  }, [allNotifications]);

  const handleMarkAllAsRead = useCallback(() => {
    readAll();
  }, [readAll]);

  if (isLoading) {
    return <NotificationsSkeleton />;
  }

  return (
    <div className="min-h-screen bg-[#101014]">
      <NotificationHeader />

      <HalftoneSection variant="ink" width="4xl" className="pb-16 pt-4">
        <PushNotificationToggle />
        {error ? (
          <FormMessage tone="error">
            Couldn&apos;t load your notifications. Refresh the page to try again.
          </FormMessage>
        ) : (
          <>
            <NotificationFilters
              filter={filter}
              onFilterChange={setFilter}
              totalCount={allNotifications.length}
              unreadCount={unreadCount}
              onMarkAllAsRead={handleMarkAllAsRead}
              isMarkingAllAsRead={isMarkingAllAsRead}
            />
            <NotificationList notifications={filteredNotifications} />
          </>
        )}
      </HalftoneSection>
    </div>
  );
}
