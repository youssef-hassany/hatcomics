import type { AnnouncementInput, AnnouncementsData } from "@/lib/announcements";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

const queryKey = ["announcements"];

const getAnnouncements = async () => {
  const response = await fetch("/api/announcements");
  if (!response.ok) throw new Error("Failed to load announcements");
  const { data } = await response.json();
  return data as AnnouncementsData;
};

const sendAnnouncement = async (input: AnnouncementInput) => {
  const response = await fetch("/api/announcements", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message ?? "Couldn't send the notification.");
  }
};

export const useGetAnnouncements = () => useQuery({ queryKey, queryFn: getAnnouncements });

export const useSendAnnouncement = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: sendAnnouncement,
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });
};
