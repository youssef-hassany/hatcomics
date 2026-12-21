import { EntityType } from "@prisma/client";
import type { ContentType } from "@/types/Common";

/** The notification entity for each kind of content. */
export const ENTITY_TYPES: Record<ContentType, EntityType> = {
  post: EntityType.POST,
  thought: EntityType.POST, // book club thoughts are posts
  review: EntityType.REVIEW,
  roadmap: EntityType.ROADMAP,
  list: EntityType.LIST,
};
