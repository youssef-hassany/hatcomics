/** Uploads a cover photo for a release form; resolves to its URL. */
export async function uploadReleaseCover(comicId: string, file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const response = await fetch(`/api/comics/${comicId}/release/cover`, { method: "POST", body });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message ?? "Couldn't upload the cover. Try again.");
  }
  return data.data.fileUrl as string;
}
