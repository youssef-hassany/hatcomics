import { RawBadge } from "./badge-types";

interface ReviewUser {
  id: string;
  username: string;
  fullname: string;
  photo?: string | null;
  points: number;
  role?: string;
  badges?: RawBadge[];
}

// Slim comic as returned by the review endpoints (see lib/review-serializer.ts).
// It used to be the whole Comic row.
export interface ReviewComic {
  id: string;
  name: string;
  image?: string | null;
  publisher: string;
  description?: string;
  createdAt: string | Date;
  updatedAt: string | Date;
}

// Present on release-level reviews, null on title-level reviews.
export interface ReviewRelease {
  id: string;
  title: string;
  releaseType: string;
  issueNumber: string | null;
  volumeNumber: string | null;
  coverImage: string | null;
}

export interface Review {
  id: string;
  user: ReviewUser;
  comic: ReviewComic;
  releaseId: string | null;
  release: ReviewRelease | null;
  scope: "comic" | "release";
  rating: number;
  description?: string | null;
  spoiler: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
  isLikedByCurrentUser: boolean;
  _count?: {
    likes: number;
    comments: number;
    bookmarks?: number;
  };
}
