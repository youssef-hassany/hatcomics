"use client";

import { Book, RotateCcw } from "lucide-react";
import { ComicButton } from "@/components/ui/comic";
import ReadlistHeader from "@/components/profile/ReadlistHeader";
import StatusScreen from "@/components/ui/StatusScreen";

const ReadlistPageError = ({ reset }: { error: Error; reset: () => void }) => {
  return (
    <div className="min-h-screen bg-[#101014]">
      <ReadlistHeader />
      <StatusScreen
        fullScreen={false}
        icon={<Book />}
        sticker="Oops!"
        stickerTone="yellow"
        title="Couldn't load the readlist"
        description="Something went wrong while fetching these comics. Try again, and if it keeps happening, let us know."
        actions={
          <ComicButton size="sm" onClick={reset} icon={<RotateCcw className="h-5 w-5" />}>
            Try again
          </ComicButton>
        }
      />
    </div>
  );
};

export default ReadlistPageError;
