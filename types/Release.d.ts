export interface Release {
  id: string;
  comicId: string;
  releaseType: string; // enum value from Prisma, e.g. "issue" | "volume"
  title: string;
  issueNumber: string | null;
  volumeNumber: string | null;
  releaseDate: string | null; // ISO string after JSON serialization
  coverImage: string | null;
  pageCount: number | null;
  averageRating: number | null;
  totalReviews: number;
  description?: string | null; // not included in list responses
}

// Single-release response (inline panel)
export interface ReleaseDetail extends Release {
  isReviewed: boolean; // the viewer already reviewed this release
}
