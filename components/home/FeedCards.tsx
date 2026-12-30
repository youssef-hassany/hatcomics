import Link from "next/link";
import { List as ListIcon, Star } from "lucide-react";
import Avatar from "@/components/ui/avatar";
import { ComicPanel, cn, display } from "@/components/ui/comic";
import type { ComicPreview } from "@/types/Comic";
import type { FeedList } from "@/types/Feed";

/** A list, laid sideways so its tall cover doesn't fill a phone screen. */
export const ListCard = ({ list }: { list: FeedList }) => (
  <article className="group relative flex gap-4 border-4 border-zinc-100 bg-zinc-900 p-4 shadow-[6px_6px_0_0_#ea580c] transition-transform focus-within:outline focus-within:outline-4 focus-within:outline-offset-2 focus-within:outline-yellow-300 hover:-translate-y-0.5 motion-reduce:transition-none">
    {list.image ? (
      <img
        src={list.image}
        alt=""
        loading="lazy"
        className="aspect-[2/3] w-24 shrink-0 border-[3px] border-black bg-zinc-800 object-cover"
      />
    ) : (
      <span className="flex aspect-[2/3] w-24 shrink-0 items-center justify-center border-[3px] border-black bg-zinc-800">
        <ListIcon className="h-8 w-8 text-zinc-500" aria-hidden="true" />
      </span>
    )}
    <div className="flex min-w-0 flex-1 flex-col">
      {/* The link covers the whole card */}
      <Link href={`/lists/${list.id}`} className="after:absolute after:inset-0 focus-visible:outline-none">
        <h2
          dir="auto"
          className={`${display.className} line-clamp-3 text-2xl leading-tight tracking-wide text-zinc-100 transition-colors group-hover:text-yellow-300 motion-reduce:transition-none`}
        >
          {list.title}
        </h2>
      </Link>
      <p className="mt-1 text-sm font-semibold text-zinc-400">
        {list._count.entries} {list._count.entries === 1 ? "entry" : "entries"}
      </p>
      <div className="relative z-10 mt-auto flex w-fit items-center gap-2 pt-3 text-sm font-medium text-zinc-400">
        <Avatar
          url={list.creator.photo}
          username={list.creator.username}
          badges={list.creator.badges}
          className="h-7 w-7"
        />
        <span className="truncate">@{list.creator.username}</span>
      </div>
    </div>
  </article>
);

/** A cover with its name: small enough for three in a row on a phone. */
const ComicTile = ({ comic, wide }: { comic: ComicPreview; wide: boolean }) => (
  <Link
    href={`/comics/${comic.id}`}
    className={cn(
      "group min-w-0 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-orange-600",
      wide ? "flex items-center gap-4" : "block",
    )}
  >
    <img
      src={comic.image || "/placeholder-comic.jpg"}
      alt=""
      loading="lazy"
      className={cn(
        "aspect-[2/3] border-[3px] border-black bg-zinc-200 object-cover transition-transform group-hover:-translate-y-0.5 motion-reduce:transition-none",
        wide ? "w-24 shrink-0" : "w-full",
      )}
    />
    <span className={cn("block min-w-0", !wide && "mt-2")}>
      <span
        dir="auto"
        className={cn(
          "line-clamp-2 font-bold leading-snug group-hover:text-orange-700",
          wide ? "text-lg" : "text-sm sm:text-base",
        )}
      >
        {comic.name}
      </span>
      {!!comic.averageRating && (
        <span className="mt-0.5 flex items-center gap-1 text-sm font-semibold text-zinc-700">
          <Star className="h-3.5 w-3.5 fill-yellow-400 stroke-black" aria-hidden="true" />
          {comic.averageRating.toFixed(1)}
        </span>
      )}
    </span>
  </Link>
);

/** Up to three comics on a sheet of paper: new ones, recommendations, top rated. */
export const ComicsCard = ({
  title,
  comics,
  action,
}: {
  title: string;
  comics: ComicPreview[];
  action?: { label: string; href: string };
}) => (
  <ComicPanel as="article" fill="white" shadow="orange" padding="none" className="px-4 pb-5 pt-4 sm:px-6">
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className={`${display.className} text-2xl leading-tight tracking-wide`}>{title}</h2>
      {action && (
        <Link href={action.href} className="shrink-0 text-sm font-bold text-orange-700 hover:text-black">
          {action.label}
        </Link>
      )}
    </div>
    <div className={cn("grid gap-3 sm:gap-6", comics.length > 1 && "grid-cols-3")}>
      {comics.slice(0, 3).map((comic) => (
        <ComicTile key={comic.id} comic={comic} wide={comics.length === 1} />
      ))}
    </div>
  </ComicPanel>
);
