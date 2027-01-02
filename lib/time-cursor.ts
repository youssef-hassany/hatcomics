import { ServiceError } from "@/lib/errors";

/*
 * Cursor for lists sorted newest first: a page continues after its last item,
 * known by when it was made and its id (which settles ties).
 */

export const encodeTimeCursor = (at: Date, id: string) => `${at.toISOString()}_${id}`;

export function decodeTimeCursor(cursor: string) {
  const [, at, id] = cursor.match(/^(\d{4}-\d\d-\d\dT[\d:.]+Z)_(\w+)$/) ?? [];
  const date = new Date(at);
  if (!id || Number.isNaN(date.getTime())) throw new ServiceError(400, "Bad cursor");
  return { at: date, id };
}
