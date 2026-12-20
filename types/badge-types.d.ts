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

/** A badge in its owner's inventory (GET /api/user/me/badges). */
export type InventoryBadge = RawBadge & {
  id: string;
  addedAt: string;
};
