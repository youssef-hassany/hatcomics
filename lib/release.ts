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
