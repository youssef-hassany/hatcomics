import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FeedbackInput, FeedbackStats, InboxMessage, SuggestionInput } from "@/lib/feedback";

/** The two things people send us; also the name of their API. */
export type Inbox = "feedback" | "suggestions";

type InboxPage = { items: InboxMessage[]; nextCursor: string | null; total?: number };

const request = async (path: string, init?: RequestInit) => {
  const response = await fetch(`/api/${path}`, init);
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.message ?? "Something went wrong. Try again.");
  return body?.data;
};

const send = (inbox: Inbox, input: FeedbackInput | SuggestionInput) =>
  request(inbox, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

export const useSendFeedback = () =>
  useMutation({ mutationFn: (input: FeedbackInput) => send("feedback", input) });

export const useSendSuggestion = () =>
  useMutation({ mutationFn: (input: SuggestionInput) => send("suggestions", input) });

/** What people sent, newest first, a page at a time (admins only). */
export const useInbox = (inbox: Inbox) =>
  useInfiniteQuery({
    queryKey: [inbox, "list"],
    queryFn: ({ pageParam }): Promise<InboxPage> =>
      request(pageParam ? `${inbox}?${new URLSearchParams({ cursor: pageParam })}` : inbox),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
    refetchOnWindowFocus: false,
  });

export const useFeedbackStats = () =>
  useQuery({ queryKey: ["feedback", "stats"], queryFn: (): Promise<FeedbackStats> => request("feedback/stats") });

export const useDeleteMessage = (inbox: Inbox) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => request(`${inbox}/${id}`, { method: "DELETE" }),
    // Also when it failed: someone else may have deleted it already
    onSettled: () => queryClient.invalidateQueries({ queryKey: [inbox] }),
  });
};
