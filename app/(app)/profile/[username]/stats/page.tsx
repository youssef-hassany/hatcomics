import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { BookOpen, ChevronLeft } from "lucide-react";
import RatingBreakdown from "@/components/reviews/RatingBreakdown";
import ShareStats from "@/components/stats/ShareStats";
import StatsPeriod from "@/components/stats/StatsPeriod";
import UserPhoto from "@/components/ui/UserPhoto";
import {
  ComicButton,
  ComicPanel,
  EmptyState,
  HalftoneSection,
  SectionHeading,
  StarRating,
  display,
} from "@/components/ui/comic";
import { parsePeriod, periodLabel, plural, statsSentence, type ReadingStats } from "@/lib/reading-stats";
import { pageMetadata } from "@/lib/seo";
import { notFoundMetadata } from "@/lib/share";
import { getReadingStats } from "@/services/reading-stats.service";

type Props = {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ from?: string | string[]; to?: string | string[] }>;
};

async function load({ params, searchParams }: Props) {
  const [{ username }, { from, to }] = await Promise.all([params, searchParams]);
  const period = parsePeriod(from, to);
  const found = await getReadingStats(decodeURIComponent(username), period);
  return found && { ...found, period };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const found = await load(props);
  if (!found) return notFoundMetadata("Profile");
  const { user, stats, period, path, image } = found;
  return pageMetadata({
    title: `${user.fullname}'s reading stats: ${periodLabel(period)}`,
    description: `${statsSentence(`@${user.username}`, stats, period)}. See the rest on HatComics.`,
    path,
    image,
    noIndex: true, // like profiles, kept out of search; the link still gets a preview
  });
}

const SHOWN_CHARACTERS = 10;

const CharacterBars = ({ characters, most }: { characters: ReadingStats["characters"]; most: number }) => (
  <ul className="space-y-4">
    {characters.map(({ name, issues }) => (
      <li key={name}>
        <p className="flex items-baseline justify-between gap-4 text-base font-bold text-zinc-100">
          <span dir="auto" className="min-w-0 truncate">
            {name}
          </span>
          <span className="shrink-0">
            {issues.toLocaleString("en-US")}
            <span className="sr-only"> {issues === 1 ? "issue" : "issues"}</span>
          </span>
        </p>
        <div aria-hidden="true" className="mt-1.5 h-3 bg-zinc-800">
          <div className="h-full bg-yellow-300" style={{ width: `${Math.max(1, (issues / most) * 100)}%` }} />
        </div>
      </li>
    ))}
  </ul>
);

const panelClass = "border-[3px] border-zinc-700 bg-zinc-900 p-4 sm:p-6";
const panelHeading = `${display.className} mb-5 text-3xl tracking-wide text-zinc-100`;

const Stats = ({ stats }: { stats: ReadingStats }) => {
  const tiles = [
    { label: stats.issues === 1 ? "Issue read" : "Issues read", value: stats.issues.toLocaleString("en-US"), fill: "yellow" },
    { label: stats.titles === 1 ? "Comic read" : "Comics read", value: stats.titles.toLocaleString("en-US"), fill: "orange" },
    { label: stats.characters.length === 1 ? "Character" : "Characters", value: stats.characters.length.toLocaleString("en-US"), fill: "sky" },
    { label: "Average rating", value: stats.average?.toFixed(1) ?? "–", fill: "white" },
  ] as const;
  const shown = stats.characters.slice(0, SHOWN_CHARACTERS);
  const rest = stats.characters.slice(SHOWN_CHARACTERS);
  const most = stats.characters[0]?.issues ?? 1;

  return (
    <div className="space-y-10">
      <ul className="grid grid-cols-2 gap-5 sm:gap-6 lg:grid-cols-4">
        {tiles.map(({ label, value, fill }) => (
          <li key={label}>
            <ComicPanel fill={fill} shadow="light" padding="none" className="h-full p-4 text-black sm:p-5">
              <p className={`${display.className} text-5xl leading-none sm:text-6xl`}>{value}</p>
              <p className="mt-2 text-sm font-bold sm:text-base">{label}</p>
            </ComicPanel>
          </li>
        ))}
      </ul>

      {stats.editions > 0 && (
        <p className="text-lg font-semibold text-zinc-200">
          Plus {plural(stats.editions, "collected edition")} (volumes, TPBs and omnibuses).
        </p>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {shown.length > 0 && (
          <section aria-labelledby="characters-heading" className={panelClass}>
            <h2 id="characters-heading" className={panelHeading}>
              Issues per character
            </h2>
            <CharacterBars characters={shown} most={most} />
            {rest.length > 0 && (
              <details className="mt-5">
                <summary className="mb-4 cursor-pointer font-bold text-orange-500 hover:text-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-yellow-300">
                  Show {plural(rest.length, "more character")}
                </summary>
                <CharacterBars characters={rest} most={most} />
              </details>
            )}
          </section>
        )}

        <section aria-labelledby="ratings-heading" className={`${panelClass} self-start`}>
          <h2 id="ratings-heading" className={panelHeading}>
            Ratings by star
          </h2>
          <RatingBreakdown counts={stats.ratingCounts} />
          <p className="mt-4 text-base font-medium text-zinc-400">{plural(stats.ratings, "rating")} given</p>
        </section>
      </div>

      <section aria-labelledby="top-heading">
        <h2 id="top-heading" className={panelHeading}>
          Highest rated
        </h2>
        <ul className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
          {stats.topRated.map(({ title, image, rating, path }) => (
            <li key={path}>
              <Link
                href={path}
                className="group block focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-yellow-300"
              >
                <div className="aspect-[2/3] border-[3px] border-zinc-100 bg-zinc-800 shadow-[5px_5px_0_0_#ea580c]">
                  {image && <img src={image} alt="" loading="lazy" className="h-full w-full object-cover" />}
                </div>
                <p dir="auto" className="mb-1 mt-4 line-clamp-2 font-bold text-zinc-100 group-hover:text-yellow-300">
                  {title}
                </p>
                <StarRating value={rating} size={18} />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};

/** /profile/[username]/stats: what someone has read, for any stretch of months. Open to signed-out visitors. */
const ReadingStatsPage = async (props: Props) => {
  const found = await load(props);
  if (!found) notFound();
  const { user, stats, since, period, path, image } = found;
  const { userId } = await auth();
  const isOwn = userId === user.id;

  const lastMonth = new Date().toISOString().slice(0, 7);
  const firstMonth = `${(since ?? new Date()).toISOString().slice(0, 4)}-01`;
  const label = periodLabel(period);

  return (
    <HalftoneSection variant="ink" width="5xl" className="min-h-screen pb-16 pt-16 md:pt-12">
      <Link
        href={`/profile/${encodeURIComponent(user.username)}`}
        className="mb-8 inline-flex items-center gap-1 text-base font-bold text-orange-500 transition-colors hover:text-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-yellow-300"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />@{user.username}
      </Link>

      <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-5">
        <UserPhoto
          photo={user.photo}
          className="h-16 w-16 shrink-0 -rotate-2 border-[3px] border-zinc-100 object-cover shadow-[4px_4px_0_0_#ea580c] sm:h-20 sm:w-20"
        />
        <div className="min-w-0 flex-1 basis-56">
          <SectionHeading as="h1" size="md" className="break-words">
            <span dir="auto">{user.fullname}</span>
          </SectionHeading>
          <p className="mt-2 text-lg font-semibold text-zinc-300">Reading stats · {label}</p>
        </div>
        {stats.ratings > 0 && (
          <ShareStats
            image={`${image}&shape=tall`}
            path={path}
            text={`${statsSentence(isOwn ? "I" : `@${user.username}`, stats, period)} on HatComics.`}
            filename={`hatcomics-${user.username}-${label.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.jpg`}
          />
        )}
      </div>

      <StatsPeriod period={period} firstMonth={firstMonth} lastMonth={lastMonth}>
        {stats.ratings > 0 ? (
          <Stats stats={stats} />
        ) : (
          <EmptyState
            icon={<BookOpen />}
            title="Nothing here yet"
            description={
              since
                ? `${isOwn ? "You didn't" : `@${user.username} didn't`} rate any comics in this period. Pick another one.`
                : isOwn
                  ? "Rate the comics you've read and your stats will show up here."
                  : `When @${user.username} rates comics, their stats will show up here.`
            }
            action={
              isOwn && !since ? (
                <ComicButton size="sm" href="/comics">
                  Browse comics
                </ComicButton>
              ) : undefined
            }
          />
        )}
      </StatsPeriod>

      <p className="mt-12 max-w-2xl text-base font-medium text-zinc-400">
        Counted from ratings. Rating a whole comic counts all its issues, rating one issue counts that issue, and
        nothing counts twice. Volumes, TPBs and omnibuses are counted on their own.
      </p>
    </HalftoneSection>
  );
};

export default ReadingStatsPage;
