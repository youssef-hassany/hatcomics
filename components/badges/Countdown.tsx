import React from "react";
import { display } from "@/components/ui/comic";

const pad = (n: number) => String(n).padStart(2, "0");

/** Days, hours, minutes and seconds left. Pass null until the time is known (server render). */
const Countdown = ({ msLeft }: { msLeft: number | null }) => {
  const total = msLeft === null ? null : Math.ceil(Math.max(0, msLeft) / 1000);
  const parts = [
    { label: "Days", value: total && Math.floor(total / 86400) },
    { label: "Hours", value: total && Math.floor(total / 3600) % 24 },
    { label: "Minutes", value: total && Math.floor(total / 60) % 60 },
    { label: "Seconds", value: total && total % 60 },
  ];

  return (
    <div role="timer" aria-label="Time left to claim" className="flex w-full max-w-80 gap-2 sm:w-auto sm:max-w-none sm:gap-3">
      {parts.map(({ label, value }) => (
        <div
          key={label}
          className="min-w-0 flex-1 border-[3px] border-zinc-100 bg-zinc-900 py-2 text-center sm:w-24 sm:flex-none sm:py-3"
        >
          <span
            className={`${display.className} block text-4xl leading-none tracking-wide tabular-nums text-yellow-300 sm:text-5xl`}
          >
            {value === null ? "--" : pad(value)}
          </span>
          <span className="mt-1 block text-[10px] font-bold uppercase tracking-wide sm:text-xs sm:tracking-wider text-zinc-400">
            {label}
          </span>
        </div>
      ))}
    </div>
  );
};

export default Countdown;
