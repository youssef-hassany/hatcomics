import { memo } from "react";
import { Bell } from "lucide-react";
import type {
  IndividualNotification,
  BroadcastNotification,
} from "@/types/Notification";
import NotificationItem from "./NotificationItem";
import { EmptyState } from "@/components/ui/comic";

type NotificationListProps = {
  notifications: Array<
    (IndividualNotification | BroadcastNotification) & {
      notifType: "activity" | "announcement";
    }
  >;
};

function NotificationList({ notifications }: NotificationListProps) {
  if (notifications.length === 0) {
    return (
      <EmptyState
        icon={<Bell />}
        title="All quiet"
        description="Nothing here yet. When someone likes, comments on or replies to your stuff, you'll see it here."
      />
    );
  }

  return (
    <div className="space-y-3">
      {notifications.map((notification) => (
        <NotificationItem key={notification.id} notification={notification} />
      ))}
    </div>
  );
}

export default memo(NotificationList);
