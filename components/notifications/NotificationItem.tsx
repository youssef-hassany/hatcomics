import { memo } from "react";
import { Heart, MessageCircle, Reply, Bell, Megaphone } from "lucide-react";
import { getTimeAgo } from "@/lib/date";
import type {
  IndividualNotification,
  BroadcastNotification,
} from "@/types/Notification";
import Link from "next/link";
import UserPhoto from "@/components/ui/UserPhoto";
import { useReadNotification } from "@/hooks/notifications/useReadNotification";

type NotificationItemProps = {
  notification: (IndividualNotification | BroadcastNotification) & {
    notifType: "activity" | "announcement";
  };
};

const getActionIcon = (type: string) => {
  if (type.includes("like") || type.includes("LIKE")) {
    return <Heart className="h-5 w-5" aria-hidden="true" />;
  }
  if (type.includes("comment") || type.includes("COMMENT")) {
    return <MessageCircle className="h-5 w-5" aria-hidden="true" />;
  }
  if (type.includes("reply") || type.includes("REPLY")) {
    return <Reply className="h-5 w-5" aria-hidden="true" />;
  }
  return <Bell className="h-5 w-5" aria-hidden="true" />;
};

function NotificationItem({ notification }: NotificationItemProps) {
  const isIndividual = "actor" in notification;

  const { mutate: readNotification } = useReadNotification();

  const handleMarkAsRead = () => {
    if (notification.isRead) return;
    readNotification({
      notificationId: notification.id,
      notificationType:
        notification.notifType === "activity" ? "user" : "broadcast",
    });
  };

  const broadcast = notification as BroadcastNotification;
  const individual = notification as IndividualNotification;
  const isSystem =
    !isIndividual && ["ADMIN_ANNOUNCEMENT", "SYSTEM_UPDATE"].includes(broadcast.type);

  return (
    <Link
      href={notification.url}
      onClick={handleMarkAsRead}
      className={`flex gap-4 border-[3px] p-4 transition-colors focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300 motion-reduce:transition-none ${
        notification.isRead
          ? "border-zinc-800 bg-zinc-950 hover:border-zinc-600"
          : "border-zinc-100 bg-zinc-900 shadow-[4px_4px_0_0_#ea580c] hover:border-yellow-300"
      }`}
    >
      {/* Icon / avatar */}
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden border-2 border-black ${
          isSystem ? "bg-orange-600 text-black" : "bg-zinc-800 text-orange-500"
        }`}
      >
        {isIndividual ? (
          individual.actor.photo ? (
            <UserPhoto photo={individual.actor.photo} alt="" className="h-full w-full object-cover" />
          ) : (
            getActionIcon(individual.type)
          )
        ) : isSystem ? (
          <Megaphone className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Bell className="h-5 w-5" aria-hidden="true" />
        )}
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1">
        {isIndividual ? (
          <p dir="auto" className="text-base text-zinc-300">
            <span className="font-bold text-zinc-100">{individual.actor.username}</span>
            {individual.batchCount > 1 && <> and {individual.batchCount - 1} others</>}{" "}
            {individual.message}
          </p>
        ) : (
          <>
            <div className="mb-1 flex flex-wrap items-center gap-2">
              {isSystem && (
                <span className="border-2 border-black bg-orange-600 px-1.5 text-xs font-bold uppercase tracking-wider text-black">
                  HatComics
                </span>
              )}
              <p dir="auto" className="font-bold text-zinc-100">
                {broadcast.title}
              </p>
            </div>
            <p dir="auto" className="text-base text-zinc-300">
              {broadcast.content}
            </p>
          </>
        )}
        <p className="mt-1 text-sm text-zinc-500">{getTimeAgo(notification.createdAt)}</p>
      </div>

      {!notification.isRead && (
        <span className="mt-1 h-3 w-3 shrink-0 border-2 border-black bg-yellow-300" aria-label="Unread" />
      )}
    </Link>
  );
}

export default memo(NotificationItem);
