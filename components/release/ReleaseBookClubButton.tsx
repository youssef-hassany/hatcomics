import { Coffee } from "lucide-react";
import { ComicButton } from "@/components/ui/comic";

/**
 * Opens the comic's book club with this release already picked in the
 * thought form (?release=), scrolled to the form.
 */
export default function ReleaseBookClubButton({
  comicId,
  releaseId,
}: {
  comicId: string;
  releaseId: string;
}) {
  return (
    <ComicButton
      href={`/comics/${comicId}/book-club?release=${encodeURIComponent(releaseId)}#share-thought`}
      size="sm"
      icon={<Coffee className="h-5 w-5" />}
    >
      Talk about it in the book club
    </ComicButton>
  );
}
