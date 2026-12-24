import { z } from "zod";

/** Button colours for a reading link, as bright comic fills (black text on all). */
export const READING_LINK_COLORS = {
  orange: { label: "Orange", fill: "bg-orange-500" },
  yellow: { label: "Yellow", fill: "bg-yellow-300" },
  rose: { label: "Rose", fill: "bg-rose-400" },
  cyan: { label: "Cyan", fill: "bg-cyan-300" },
  blue: { label: "Blue", fill: "bg-blue-400" },
  white: { label: "White", fill: "bg-white" },
  green: { label: "Green", fill: "bg-green-400" },
  purple: { label: "Purple", fill: "bg-purple-400" },
  red: { label: "Red", fill: "bg-red-500" },
  lime: { label: "Lime", fill: "bg-lime-300" },
} as const;

export type ReadingLinkColor = keyof typeof READING_LINK_COLORS;

export const isReadingLinkColor = (color: string): color is ReadingLinkColor =>
  Object.hasOwn(READING_LINK_COLORS, color);

export const READING_LINK_LANGUAGES = { en: "English", ar: "Arabic" } as const;

const urlSchema = z
  .string()
  .trim()
  .pipe(z.url({ protocol: /^https?$/, error: "Use a full link that starts with http:// or https://." }));

/** What staff fill in for a reading link. Shared by the form and the API. */
export const readingLinkSchema = z.object({
  url: urlSchema,
  translatorName: z.string().trim().min(1, "Add the translator name."),
  language: z.enum(Object.keys(READING_LINK_LANGUAGES) as (keyof typeof READING_LINK_LANGUAGES)[]),
  color: z.enum(Object.keys(READING_LINK_COLORS) as ReadingLinkColor[]),
});

export type ReadingLinkInput = z.infer<typeof readingLinkSchema>;

/** Older comics keep plain urls in Comic.readingLinks; a url is all there is to change. */
export const plainLinkSchema = z.object({ link: z.string().min(1), url: urlSchema });
