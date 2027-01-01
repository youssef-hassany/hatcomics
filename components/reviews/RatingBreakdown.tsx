import React from "react";
import { display } from "@/components/ui/comic";
import { RATING_STEPS } from "@/lib/ratings";

/** How many ratings were given at each half star, as a row of columns. `counts` comes from countRatings. */
const RatingBreakdown = ({ counts }: { counts: number[] }) => {
  const most = Math.max(...counts, 1);
  const total = counts.reduce((sum, count) => sum + count, 0);

  return (
    <ol className="flex gap-1 sm:gap-3">
      {RATING_STEPS.map((step, i) => {
        const count = counts[i];
        const share = total ? Math.round((count / total) * 100) : 0;
        return (
          <li
            key={step}
            title={`${step} ${step === 1 ? "star" : "stars"}: ${count} of ${total} (${share}%)`}
            className="group flex min-w-0 flex-1 flex-col items-center"
          >
            <span className="sr-only">
              {step} {step === 1 ? "star" : "stars"}: {count}
            </span>
            <span aria-hidden="true" className="flex h-36 w-full flex-col items-center justify-end">
              <span
                className={`${display.className} text-xl leading-tight tracking-wide ${count ? "text-zinc-100" : "text-zinc-600"}`}
              >
                {count}
              </span>
              <span
                className={`w-full max-w-6 ${count ? "bg-yellow-300 group-hover:bg-yellow-200" : "bg-zinc-700"}`}
                // Leaves room for the number above the tallest column
                style={{ height: count ? `${Math.max(4, (count / most) * 80)}%` : 2 }}
              />
            </span>
            <span
              aria-hidden="true"
              className="mt-2 w-full border-t border-zinc-700 pt-2 text-center text-xs font-bold text-zinc-300 sm:text-sm"
            >
              {step}
            </span>
          </li>
        );
      })}
    </ol>
  );
};

export default RatingBreakdown;
