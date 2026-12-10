import { Home, SearchX } from "lucide-react";
import { ComicButton } from "@/components/ui/comic";
import StatusScreen from "@/components/ui/StatusScreen";

export default function NotFound() {
  return (
    <StatusScreen
      icon={<SearchX />}
      sticker="404!"
      stickerTone="yellow"
      title="Page not found"
      description="This page doesn't exist, or it was moved. Check the link, or start again from home."
      showSupport={false}
      actions={
        <ComicButton size="sm" href="/" icon={<Home className="h-5 w-5" />}>
          Go home
        </ComicButton>
      }
    />
  );
}
