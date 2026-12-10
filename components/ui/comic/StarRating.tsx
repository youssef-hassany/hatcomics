"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "./utils";

type Props = {
  value: number;
  max?: number;
  size?: number;
  /** Pass to make the rating clickable (e.g. in a review form). */
  onChange?: (value: number) => void;
  /** With onChange: let the left half of each star pick a half rating (e.g. 3.5). */
  allowHalf?: boolean;
  disabled?: boolean;
  className?: string;
};

/** Value rounded to the nearest half star, for display. */
const toHalf = (v: number) => Math.round(v * 2) / 2;

function StarIcon({ fill, size }: { fill: "full" | "half" | "empty"; size: number }) {
  const outline = (
    <Star
      width={size}
      height={size}
      strokeWidth={2.5}
      className={fill === "empty" ? "fill-transparent stroke-zinc-500" : "fill-transparent stroke-black"}
    />
  );
  if (fill === "empty") return outline;
  return (
    <span className="relative block" style={{ width: size, height: size }}>
      {fill === "half" && <span className="absolute inset-0">{outline}</span>}
      <span
        className="absolute inset-0 overflow-hidden"
        style={{ width: fill === "half" ? size / 2 : size }}
      >
        <Star width={size} height={size} strokeWidth={2.5} className="fill-yellow-400 stroke-black" />
      </span>
    </span>
  );
}

/** Read-only by default (shows half stars). Pass onChange to make it an input. */
export function StarRating({
  value,
  max = 5,
  size = 22,
  onChange,
  allowHalf = false,
  disabled = false,
  className,
}: Props) {
  const [hovered, setHovered] = useState(0);
  const shown = toHalf(onChange && hovered ? hovered : value);
  const stars = Array.from({ length: max }, (_, i) => i + 1);
  const fillFor = (n: number) => (n <= shown ? "full" : n - 0.5 === shown ? "half" : "empty");

  if (!onChange) {
    return (
      <div
        className={cn("inline-flex items-center gap-0.5", className)}
        role="img"
        aria-label={`Rated ${value} out of ${max}`}
      >
        {stars.map((n) => (
          <span key={n}>
            <StarIcon fill={fillFor(n)} size={size} />
          </span>
        ))}
      </div>
    );
  }

  const hitClass =
    "h-full cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-300 disabled:cursor-not-allowed";

  return (
    <div
      className={cn("inline-flex items-center gap-0.5", className)}
      role="radiogroup"
      aria-label="Rating"
      onMouseLeave={() => setHovered(0)}
    >
      {stars.map((n) => (
        <span
          key={n}
          className="relative p-0.5 transition-transform hover:-translate-y-0.5 motion-reduce:transition-none"
        >
          <StarIcon fill={fillFor(n)} size={size} />
          <span className="absolute inset-0 flex">
            {allowHalf && (
              <button
                type="button"
                role="radio"
                aria-checked={value === n - 0.5}
                aria-label={`${n - 0.5} stars`}
                disabled={disabled}
                onClick={() => onChange(n - 0.5)}
                onMouseEnter={() => setHovered(n - 0.5)}
                className={cn(hitClass, "w-1/2")}
              />
            )}
            <button
              type="button"
              role="radio"
              aria-checked={value === n}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              disabled={disabled}
              onClick={() => onChange(n)}
              onMouseEnter={() => setHovered(n)}
              className={cn(hitClass, allowHalf ? "w-1/2" : "w-full")}
            />
          </span>
        </span>
      ))}
    </div>
  );
}
