"use client";

import { useRouter } from "next/navigation";
import ReleaseManageActions, { type EditableRelease } from "./ReleaseManageActions";

/** Edit/Delete on the release page: refresh after an edit, leave after a delete. */
export default function ReleasePageActions({
  comicId,
  release,
  comicImage,
}: {
  comicId: string;
  release: EditableRelease;
  comicImage?: string | null;
}) {
  const router = useRouter();
  return (
    <ReleaseManageActions
      comicId={comicId}
      release={release}
      comicImage={comicImage}
      onSaved={() => router.refresh()}
      onDeleted={() => router.replace(`/comics/${comicId}`)}
    />
  );
}
