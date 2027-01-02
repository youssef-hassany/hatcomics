"use client";

import React from "react";
import { MessageSquare, PenLine, Star, type LucideIcon } from "lucide-react";
import InboxList from "@/components/dashboard/InboxList";
import RatingBreakdown from "@/components/reviews/RatingBreakdown";
import { ComicPanel, FormMessage, HalftoneSection, Skeleton, display } from "@/components/ui/comic";
import { useFeedbackStats } from "@/hooks/feedback/useFeedback";

const heading = `${display.className} text-3xl tracking-wide`;

const Stats = () => {
  const { data: stats, isPending, isError } = useFeedbackStats();
  if (isError) return <FormMessage tone="error">Couldn&apos;t load the numbers. Refresh the page to try again.</FormMessage>;

  const tiles: { label: string; value?: string; note?: string; Icon: LucideIcon; fill: "yellow" | "white" | "sky" }[] = [
    {
      label: "Average rating",
      value: stats?.average?.toFixed(1),
      note: stats && (stats.rated ? "out of 5" : "No ratings yet"),
      Icon: Star,
      fill: "yellow",
    },
    { label: "Feedback sent", value: stats?.total.toLocaleString(), Icon: MessageSquare, fill: "white" },
    { label: "With a message", value: stats?.written.toLocaleString(), Icon: PenLine, fill: "sky" },
  ];

  return (
    <>
      <ul className="grid gap-6 sm:grid-cols-3">
        {tiles.map(({ label, value, note, Icon, fill }) => (
          <li key={label}>
            <ComicPanel fill={fill} shadow="light" padding="md" className="h-full text-black">
              <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider">
                <Icon className="h-5 w-5" aria-hidden="true" />
                {label}
              </p>
              {isPending ? (
                <Skeleton onLight className="mt-3 h-12 w-20" />
              ) : (
                <p className={`${display.className} mt-2 text-5xl leading-none`}>{value ?? "–"}</p>
              )}
              {note && <p className="mt-2 text-sm font-semibold text-zinc-600">{note}</p>}
            </ComicPanel>
          </li>
        ))}
      </ul>

      {!!stats?.rated && (
        <section
          aria-labelledby="feedback-ratings-heading"
          className="mt-10 border-[3px] border-zinc-700 bg-zinc-900 p-4 sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4">
            <h2 id="feedback-ratings-heading" className={`${display.className} text-2xl tracking-wide text-zinc-100`}>
              Ratings by star
            </h2>
            <p className="text-base font-medium text-zinc-400">
              {stats.rated.toLocaleString()} {stats.rated === 1 ? "rating" : "ratings"}
            </p>
          </div>
          <RatingBreakdown counts={stats.ratingCounts} />
        </section>
      )}
    </>
  );
};

/** Dashboard tab: how people rate the site, and what they wrote. */
const FeedbackPanel = () => (
  <HalftoneSection variant="ink" width="5xl" className="pb-16 pt-10">
    <Stats />
    <section aria-labelledby="feedback-list-heading" className="mt-14">
      <h2 id="feedback-list-heading" className={`${heading} mb-4`}>
        What people sent
      </h2>
      <InboxList
        inbox="feedback"
        noun="feedback"
        Icon={MessageSquare}
        emptyTitle="No feedback yet"
        emptyText="What people send from the Feedback page shows up here."
      />
    </section>
  </HalftoneSection>
);

export default FeedbackPanel;
