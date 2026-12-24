import type { ReadingLinkInput } from "@/lib/reading-links";
import { useMutation, useQueryClient } from "@tanstack/react-query";

const request = async (method: "POST" | "PATCH" | "DELETE", path: string, body?: unknown) => {
  const response = await fetch(`/api/comics/${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.message ?? "Something went wrong. Try again.");
  }
};

const useLinkMutation = <Input>(comicId: string, mutationFn: (input: Input) => Promise<void>) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [comicId] }),
  });
};

/** Adds a link, or saves changes to the one with `linkId`. */
export const useSaveReadingLink = (comicId: string, linkId?: string) =>
  useLinkMutation(comicId, (link: ReadingLinkInput) =>
    linkId
      ? request("PATCH", `${comicId}/reading-links/${linkId}`, link)
      : request("POST", `${comicId}/reading-links`, link),
  );

/** Changes one of the plain urls older comics keep instead of full links. */
export const useSavePlainLink = (comicId: string) =>
  useLinkMutation(comicId, (change: { link: string; url: string }) =>
    request("PATCH", `${comicId}/reading-links`, change),
  );

/** Deletes a link by its id, or a plain one by its url. */
export const useDeleteReadingLink = (comicId: string) =>
  useLinkMutation(comicId, (target: { id: string } | { url: string }) =>
    "id" in target
      ? request("DELETE", `${comicId}/reading-links/${target.id}`)
      : request("DELETE", `${comicId}/reading-links`, { link: target.url }),
  );
