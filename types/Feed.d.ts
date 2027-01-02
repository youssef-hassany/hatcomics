import type { ThoughtPreviewResponse } from "./BookClub";
import type { ComicPreview } from "./Comic";
import type { PostPreview } from "./Post";
import type { Review } from "./Review";
import type { RoadmapPreviewType } from "./Roadmap";
import type { User } from "./User";

export type FeedReader = Pick<User, "id" | "fullname" | "username" | "photo" | "points" | "role" | "badges">;

export interface FeedList {
  id: string;
  title: string;
  image: string | null;
  creator: FeedReader;
  _count: { entries: number; likes: number; comments: number };
}

type Item<Type extends string, Data> = { type: Type; id: string; at: string; data: Data };
/** One card for several things; `data` holds the first few of `count`. */
type Group<Type extends string, Data> = Item<Type, Data[]> & { count: number };

/** A card of the home feed (GET /api/home/feed). */
export type FeedItem =
  | Item<"review", Review>
  | Item<"thought", ThoughtPreviewResponse>
  | Item<"post", PostPreview>
  | Item<"roadmap", RoadmapPreviewType>
  | Item<"list", FeedList>
  | Group<"ratings", Review>
  | Group<"thoughts", ThoughtPreviewResponse>
  | Group<"comics", ComicPreview>;

export interface FeedPage {
  items: FeedItem[];
  nextCursor: string | null;
  followsNobody: boolean;
}
