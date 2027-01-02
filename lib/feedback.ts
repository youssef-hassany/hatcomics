import { z } from "zod";

/** Longest feedback or suggestion. */
export const MESSAGE_MAX = 2000;

const tooLong = `Keep it under ${MESSAGE_MAX} characters.`;

/** What the feedback form sends: stars, text or both. Shared by the form and the API. */
export const feedbackSchema = z
  .object({
    rating: z.number().min(0.5).max(5).multipleOf(0.5).optional(),
    content: z.string().trim().max(MESSAGE_MAX, tooLong).optional(),
  })
  .refine(({ rating, content }) => rating || content, "Pick a star rating or write something.");

/** What the suggestions form sends. */
export const suggestionSchema = z.object({
  content: z.string().trim().min(1, "Write your suggestion.").max(MESSAGE_MAX, tooLong),
  anonymous: z.boolean().default(false),
});

export type FeedbackInput = z.input<typeof feedbackSchema>;
export type SuggestionInput = z.input<typeof suggestionSchema>;

/** One piece of feedback or one suggestion, as the dashboard shows it. */
export interface InboxMessage {
  id: string;
  content: string | null;
  createdAt: string;
  /** Feedback only. */
  rating?: number | null;
  /** Null when it was sent anonymously. */
  user: { username: string; fullname: string; photo: string | null } | null;
}

export interface FeedbackStats {
  total: number;
  /** How many have text. */
  written: number;
  /** How many have stars. */
  rated: number;
  average: number | null;
  /** In the order of RATING_STEPS. */
  ratingCounts: number[];
}
