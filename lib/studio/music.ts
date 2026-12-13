// Built-in reading music. Every track is by Kevin MacLeod (incompetech.com),
// licensed CC BY 4.0: the credit must stay visible wherever a track plays.

/** Where the track files are served from: R2's studio-music/ folder (set in next.config.ts). */
export const MUSIC_BASE = (process.env.STUDIO_MUSIC_URL ?? "").replace(/\/$/, "");

export type Track = { id: string; title: string; file: string; artist: string; license: string; licenseUrl: string };
export type Mood = { id: string; label: string; tracks: Track[] };

const macleod = (id: string, title: string): Track => ({
  id,
  title,
  file: `${MUSIC_BASE}/${id}.m4a`,
  artist: "Kevin MacLeod (incompetech.com)",
  license: "CC BY 4.0",
  licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
});

export const MOODS: Mood[] = [
  {
    id: "epic",
    label: "Epic",
    tracks: [macleod("five-armies", "Five Armies"), macleod("final-battle-of-the-dark-wizards", "Final Battle of the Dark Wizards")],
  },
  { id: "action", label: "Action", tracks: [macleod("volatile-reaction", "Volatile Reaction")] },
  { id: "sad", label: "Sad", tracks: [macleod("dark-times", "Dark Times")] },
];

export const ALL_TRACKS = MOODS.flatMap((m) => m.tracks);

