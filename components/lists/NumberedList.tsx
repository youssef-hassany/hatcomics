import React from "react";
import { display } from "@/components/ui/comic";
import { ListCover } from "./FlatList";

interface ListItem {
  id: string;
  listId: string;
  title: string;
  description: string | null;
  image: string | null;
  order: number | null;
}

/** Ranked list: a top-3 podium, then numbered rows. */
const NumberedList = ({ items }: { items: ListItem[] }) => {
  const sortedItems = [...items].sort((a, b) => (a.order || 0) - (b.order || 0));
  const topThree = sortedItems.slice(0, 3);
  const remaining = sortedItems.slice(3);

  const podium = [
    { item: topThree[0], rank: 1 },
    { item: topThree[1], rank: 2 },
    { item: topThree[2], rank: 3 },
  ].filter((p) => p.item);

  return (
    <div className="space-y-16">
      {/* Top 3 */}
      <ol className="grid grid-cols-1 gap-10 sm:grid-cols-3 sm:items-end sm:gap-6">
        {podium.map(({ item, rank }) => {
          const first = rank === 1;
          return (
            <li
              key={item.id}
              className={`relative flex flex-col items-center border-[3px] p-5 text-center ${
                first
                  ? "border-black bg-orange-500 pb-7 pt-8 text-black shadow-[8px_8px_0_0_#fafafa]"
                  : "border-zinc-100 bg-zinc-900 text-zinc-100 shadow-[6px_6px_0_0_#3f3f46]"
              } ${rank === 1 ? "sm:order-2" : rank === 2 ? "sm:order-1" : "sm:order-3"}`}
            >
              <span
                className={`${display.className} absolute -left-3 -top-4 flex h-12 w-12 items-center justify-center border-[3px] border-black bg-yellow-300 text-2xl text-black`}
              >
                #{rank}
              </span>
              <ListCover
                item={item}
                className={`aspect-[2/3] border-[3px] border-black ${first ? "w-32 sm:w-36" : "w-24 sm:w-28"}`}
              />
              <h3
                dir="auto"
                className={`${display.className} mt-4 line-clamp-2 leading-tight tracking-wide ${
                  first ? "text-3xl" : "text-2xl"
                }`}
              >
                {item.title}
              </h3>
            </li>
          );
        })}
      </ol>

      {/* Everything else */}
      {remaining.length > 0 && (
        <ol className="mx-auto max-w-3xl space-y-4">
          {remaining.map((item, i) => (
            <li
              key={item.id}
              className="flex items-center gap-4 border-[3px] border-zinc-700 bg-zinc-900 p-3 shadow-[4px_4px_0_0_#3f3f46]"
            >
              <span
                className={`${display.className} w-10 shrink-0 text-center text-3xl text-orange-500`}
              >
                {item.order ?? i + 4}
              </span>
              <ListCover item={item} className="h-20 w-14 shrink-0 border-2 border-black" />
              <div className="min-w-0 flex-1">
                <h3 dir="auto" className="truncate text-lg font-bold text-zinc-100">
                  {item.title}
                </h3>
                {item.description && (
                  <p dir="auto" className="truncate text-sm text-zinc-400">
                    {item.description}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
};

export default NumberedList;
