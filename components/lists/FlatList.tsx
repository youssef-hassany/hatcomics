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

/** Unranked list: a grid of covers. */
const FlatList = ({ items }: { items: ListItem[] }) => {
  return (
    <ul className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((item) => (
        <li key={item.id}>
          <ListCover
            item={item}
            className="aspect-[2/3] w-full border-4 border-zinc-100 shadow-[5px_5px_0_0_#ea580c]"
          />
          <h3
            dir="auto"
            className={`${display.className} mt-3 line-clamp-2 text-xl leading-tight tracking-wide text-zinc-100`}
          >
            {item.title}
          </h3>
        </li>
      ))}
    </ul>
  );
};

export default FlatList;
