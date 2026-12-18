// Pure helpers, safe to import from both server and client code.

const SPECIAL_LABELS: Record<string, string> = {
  tpb: "TPB",
};

// "issue" -> "Issue", "tpb" -> "TPB"
export const formatReleaseType = (type: string) =>
  SPECIAL_LABELS[type.toLowerCase()] ??
  type.charAt(0).toUpperCase() + type.slice(1).toLowerCase();

// "issue" -> "Issues", "omnibus" -> "Omnibuses", "tpb" -> "TPBs"
export const formatReleaseTypePlural = (type: string) => {
  const label = formatReleaseType(type);
  return /(s|x)$/i.test(label) ? `${label}es` : `${label}s`;
};

// "Issue #300", "Volume 3", or just the type when there is no number
export const releaseLabel = (r: {
  releaseType: string;
  issueNumber?: string | null;
  volumeNumber?: string | null;
}) => {
  if (r.issueNumber) return `Issue #${r.issueNumber}`;
  if (r.volumeNumber) return `Volume ${r.volumeNumber}`;
  return formatReleaseType(r.releaseType);
};

type Sortable = {
  issueNumber?: string | null;
  volumeNumber?: string | null;
  title: string;
};

const collator = new Intl.Collator("en", {
  numeric: true,
  sensitivity: "base",
});

const releaseNumber = (r: Sortable) => r.issueNumber ?? r.volumeNumber ?? "";

// Natural order, so "10" comes after "2": 1, 2, ... 10, 1.1, 1A, Annual.
// Releases without a number go last, ordered by title.
export function sortReleases<T extends Sortable>(releases: T[]): T[] {
  return [...releases].sort((a, b) => {
    const an = releaseNumber(a);
    const bn = releaseNumber(b);
    if (an && !bn) return -1;
    if (!an && bn) return 1;
    return collator.compare(an, bn) || collator.compare(a.title, b.title);
  });
}

/** What a book club thought shows about the release it's about. */
export const THOUGHT_RELEASE_SELECT = {
  id: true,
  comicId: true,
  title: true,
  releaseType: true,
  issueNumber: true,
  volumeNumber: true,
} as const;

/** "Issue #13" / "Volume 2", or the title when the release has no number ("Absolute Batman Omnibus"). */
export const thoughtReleaseLabel = (r: {
  title: string;
  releaseType: string;
  issueNumber?: string | null;
  volumeNumber?: string | null;
}) => (r.issueNumber || r.volumeNumber ? releaseLabel(r) : r.title);

/** Release types offered in the add/edit forms (Prisma's ReleaseType enum). */
export const RELEASE_TYPES = [
  { value: "issue", label: "Issue" },
  { value: "volume", label: "Volume" },
  { value: "tpb", label: "TPB" },
  { value: "omnibus", label: "Omnibus" },
];

/** Types numbered with volumeNumber instead of issueNumber. */
export const VOLUME_TYPES = ["volume", "tpb", "omnibus"];
