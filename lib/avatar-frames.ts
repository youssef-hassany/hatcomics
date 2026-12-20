/**
 * Badges that are worn as a border around the avatar instead of an icon next to
 * the name. A badge is a frame when its BadgeDefinition.name is listed here; the
 * artwork is the component registered under the same name in
 * components/avatar-frames/index.tsx.
 */
export const AVATAR_FRAMES = {
  "doctor-doom": {
    title: "Doctor Doom",
    description: "Green hood, gold clasps and the iron mask of Latveria.",
  },
  "adam-warlock": {
    title: "Adam Warlock",
    description: "Golden hair, a high red cape lined with stars, and the Soul Gem.",
  },
  daredevil: {
    title: "Daredevil",
    description: "The horned red cowl, crossed billy clubs and the DD of Hell's Kitchen.",
  },
} as const;

export type AvatarFrameName = keyof typeof AVATAR_FRAMES;

export const AVATAR_FRAME_NAMES = Object.keys(AVATAR_FRAMES) as AvatarFrameName[];

export const isAvatarFrame = (name: string): name is AvatarFrameName =>
  Object.hasOwn(AVATAR_FRAMES, name);
