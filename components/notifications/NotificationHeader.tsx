import { memo } from "react";
import { Bell } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";

function NotificationHeader() {
  return (
    <PageHeader
      Icon={Bell}
      title="Notifications"
      description="Likes, comments and replies on your stuff, plus news from the HatComics team."
      width="4xl"
    />
  );
}

export default memo(NotificationHeader);
