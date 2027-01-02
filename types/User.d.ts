import { RawBadge } from "./badge-types";

export type Role =
  | "owner"
  | "admin"
  | "content_creator"
  | "translator"
  | "seller"
  | "user";

export interface User {
  id: string;
  fullname: string;
  username: string;
  photo: string;
  points: number;
  role: Role;
  email: string;
  rank?: number;
  isBanned: boolean;
  badges: RawBadge[];
}

export interface UserProfile {
  id: string;
  fullname: string;
  username: string;
  photo: string;
  points: number;
  role: Role;
  email: string;
  isOwnProfile: boolean;
  isFollowed: boolean;
  followersCount: number;
  followingCount: number;
  bio: string;
  isBanned: boolean;
  badges: RawBadge[];
}

export type FollowKind = "followers" | "following";

/** Someone in a list of followers or followed people. */
export type FollowListUser = Pick<
  User,
  "id" | "username" | "fullname" | "photo" | "points" | "role" | "badges"
> & {
  /** Whether the viewer follows them. */
  isFollowed: boolean;
  /** Whether this is the viewer. */
  isOwnProfile: boolean;
  followedAt: string;
};

/** Someone on the leaderboard, with their place on it. */
export type RankedUser = Pick<
  User,
  "id" | "username" | "fullname" | "photo" | "points" | "role" | "badges"
> & { rank: number };
