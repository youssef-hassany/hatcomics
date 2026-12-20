import { z } from "zod";

export const ANNOUNCEMENT_TITLE_MAX = 80;
// Push messages are cut at 240 characters (lib/push.ts).
export const ANNOUNCEMENT_CONTENT_MAX = 240;

/** What an admin fills in to notify everyone. Shared by the form and the API. */
export const announcementSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Add a title.")
    .max(ANNOUNCEMENT_TITLE_MAX, `Keep the title under ${ANNOUNCEMENT_TITLE_MAX} characters.`),
  content: z
    .string()
    .trim()
    .min(1, "Write a message.")
    .max(ANNOUNCEMENT_CONTENT_MAX, `Keep the message under ${ANNOUNCEMENT_CONTENT_MAX} characters.`),
  url: z
    .string()
    .trim()
    .regex(/^\/(?![/\\])\S*$/, "Use a HatComics page that starts with /, like /badges/doctor-doom."),
});

export type AnnouncementInput = z.infer<typeof announcementSchema>;

export interface SentAnnouncement extends AnnouncementInput {
  id: string;
  createdAt: string;
}

export interface AnnouncementsData {
  sent: SentAnnouncement[];
  /** People with push turned on for at least one device. */
  pushUsers: number;
  /** False when the server has no VAPID keys, so nothing can be pushed. */
  pushEnabled: boolean;
}
