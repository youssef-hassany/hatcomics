export type RankBadge = {
  kind: "rank";
  tierId: number;
};

export type SpecialBadge = {
  kind: "special";
  url: string;
  title: string;
};

export type ActiveBadge = RankBadge | SpecialBadge;

export type RawBadge = {
  isApplied: boolean;
  badgeDefinition: {
    name: string;
    title: string;
    url: string;
  };
};

/** A badge that can be given (GET /api/badges). */
export type BadgeOption = RawBadge["badgeDefinition"];

/** Someone an admin can give badges to (GET /api/user/management). */
export type BadgeRecipient = {
  id: string;
  username: string;
  fullname: string;
  photo: string | null;
  /** Every badge they have, worn or not. */
  badges: RawBadge[];
};

/** A badge in its owner's inventory (GET /api/user/me/badges). */
export type InventoryBadge = RawBadge & {
  id: string;
  addedAt: string;
};
