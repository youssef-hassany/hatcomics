"use client";

import React, { useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ComicChip, ComicSelect } from "@/components/ui/comic";
import { monthLabel, parsePeriod, periodQuery, yearPeriod, type Period } from "@/lib/reading-stats";

interface Props {
  period: Period;
  /** First month that can be picked, e.g. "2025-08". */
  firstMonth: string;
  /** The current month. */
  lastMonth: string;
  /** The stats themselves, dimmed while another period loads. */
  children: React.ReactNode;
}

/** Newest first. */
function monthsBetween(first: string, last: string) {
  const months: string[] = [];
  let [year, month] = last.split("-").map(Number);
  for (;;) {
    const value = `${year}-${String(month).padStart(2, "0")}`;
    if (value < first) return months;
    months.push(value);
    if (--month === 0) [year, month] = [year - 1, 12];
  }
}

/** Picks which months the stats cover: all time, a whole year, or from one month to another. */
const StatsPeriod = ({ period, firstMonth, lastMonth, children }: Props) => {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const show = (next: Period) =>
    startTransition(() => router.push(`${pathname}${periodQuery(next)}`, { scroll: false }));

  const lastYear = Number(lastMonth.slice(0, 4));
  const firstYear = Number(firstMonth.slice(0, 4));
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => lastYear - i);
  const isYear = (year: number) => period.from === `${year}-01` && period.to === `${year}-12`;

  // A link can ask for months outside the usual ones; keep those pickable too
  const ends = [firstMonth, lastMonth, period.from, period.to].filter((month) => month !== undefined).sort();
  const months = monthsBetween(ends[0], ends[ends.length - 1]);
  const options = months.map((month) => (
    <option key={month} value={month}>
      {monthLabel(month)}
    </option>
  ));

  return (
    <>
      <div className="mb-10 space-y-5">
        <div role="group" aria-label="Period" className="flex flex-wrap gap-3">
          <ComicChip active={!period.from && !period.to} disabled={isPending} onClick={() => show({})}>
            All time
          </ComicChip>
          {years.map((year) => (
            <ComicChip key={year} active={isYear(year)} disabled={isPending} onClick={() => show(yearPeriod(year))}>
              {year}
            </ComicChip>
          ))}
        </div>
        <div className="grid max-w-xl grid-cols-2 gap-4">
          <ComicSelect
            label="From"
            className="max-sm:pl-3 max-sm:text-base"
            value={period.from ?? ""}
            disabled={isPending}
            onChange={(e) => show(parsePeriod(e.target.value, period.to))}
          >
            <option value="">The start</option>
            {options}
          </ComicSelect>
          <ComicSelect
            label="To"
            className="max-sm:pl-3 max-sm:text-base"
            value={period.to ?? ""}
            disabled={isPending}
            onChange={(e) => show(parsePeriod(period.from, e.target.value))}
          >
            <option value="">Now</option>
            {options}
          </ComicSelect>
        </div>
      </div>
      <div aria-busy={isPending} className={`transition-opacity motion-reduce:transition-none ${isPending ? "opacity-50" : ""}`}>
        {children}
      </div>
    </>
  );
};

export default StatsPeriod;
