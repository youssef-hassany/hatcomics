import type { RawBadge } from "./badge-types";
import type { ThoughtRelease } from "./Post";

export interface ThoughtPreviewType {
  comic: {
    image: string;
    id: string;
    name: string;
  };
  thoughtId: string;
  thoughtContent: string;
  user: {
    username: string;
    photo: string;
    badges?: RawBadge[];
    fullname: string;
  };
  createdAt: string;
  hasSpoiler: boolean;
  release?: ThoughtRelease | null;
  attachments: string[];
}

export interface ThoughtPreviewResponse {
  comic: {
    image: string;
    id: string;
    name: string;
  };
  id: string;
  content: string;
  user: {
    username: string;
    photo: string;
    badges?: RawBadge[];
    fullname: string;
  };
  createdAt: string;
  hasSpoiler: boolean;
  release?: ThoughtRelease | null;
  attachments: string[];
}
