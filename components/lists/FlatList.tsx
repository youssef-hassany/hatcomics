import React from "react";
import { BookOpen } from "lucide-react";
import { display } from "@/components/ui/comic";

interface ListItem {
  id: string;
  listId: string;
  title: string;
  description: string | null;
  image: string | null;
  order: number | null;
}

/** ListCover: an item's cover, or a placeholder when it has none. */
export const ListCover = ({ item, className = "" }: { item: ListItem; className?: string }) =>
  item.image ? (
    <img src={item.image} alt="" className={`object-cover ${className}`} />
  ) : (
    <div className={`flex items-center justify-center bg-zinc-800 ${className}`}>
      <BookOpen className="h-8 w-8 text-zinc-500" aria-hidden="true" />
    </div>
  );

/** Unranked list: one row per item (the API returns them in the creator's order). */
const FlatList = ({ items }: { items: ListItem[] }) => {
  return (
    <ul className="mx-auto max-w-3xl space-y-4">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex items-center gap-4 border-[3px] border-zinc-700 bg-zinc-900 p-3 shadow-[4px_4px_0_0_#3f3f46]"
        >
          <ListCover item={item} className="h-24 w-16 shrink-0 border-2 border-black sm:h-28 sm:w-[4.5rem]" />
          <div className="min-w-0 flex-1">
            <h3
              dir="auto"
              className={`${display.className} line-clamp-2 text-2xl leading-tight tracking-wide text-zinc-100`}
            >
              {item.title}
            </h3>
            {item.description && (
              <p dir="auto" className="mt-1 line-clamp-2 text-base text-zinc-400">
                {item.description}
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
};

export default FlatList;
