import { isAvatarFrame, type AvatarFrameName } from "./avatar-frames";

/**
 * Frames that can be claimed at /badges/<name> until `endsAt`: by anyone signed
 * in, or only by the user whose exact username is in `onlyFor`.
 * The claim API enforces the deadline; the page's timer only displays it.
 */
const BADGE_CLAIMS: Partial<Record<AvatarFrameName, { endsAt: string; onlyFor?: string }>> = {
  // All at 11:59 PM Cairo time
  "doctor-doom": { endsAt: "2026-12-22T23:59:00+02:00" },
  "adam-warlock": { endsAt: "2026-12-25T23:59:00+02:00", onlyFor: "Themadtitan67" },
  // Thanks to @sstark for reporting the missing-users problem
  daredevil: { endsAt: "2026-12-31T23:59:00+02:00", onlyFor: "sstark" },
};

export function getBadgeClaim(name: string) {
  if (!isAvatarFrame(name)) return null;
  const claim = BADGE_CLAIMS[name];
  return claim ? { name, endsAt: new Date(claim.endsAt), onlyFor: claim.onlyFor ?? null } : null;
}
