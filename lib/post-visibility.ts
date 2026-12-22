import type { Prisma } from "@prisma/client";

/** Posts this viewer may open: everything published, plus their own drafts. */
export const visibleTo = (userId: string | null | undefined): Prisma.PostWhereInput => ({
  // An empty id matches nobody, so signed-out viewers only get published posts
  OR: [{ isDraft: false }, { userId: userId || "" }],
});
