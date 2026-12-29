"use client";

import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { burstPolygon, cn, display, halftone } from "@/components/ui/comic";

/** Slant of the gutters between panels, and how thick they are. */
const SLANT = 12;
const GUTTER = 4;

/** Ink drawings: black lines on white, so they read on paper and on colour. */
const Art = ({ children }: { children: ReactNode }) => (
  <svg
    viewBox="0 0 32 32"
    className="h-6 w-6 shrink-0 sm:h-8 sm:w-8"
    fill="#fff"
    stroke="#000"
    strokeWidth={2.4}
    strokeLinejoin="round"
    strokeLinecap="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

/** A first issue: where a new reader starts. */
const FirstIssue = (
  <Art>
    <path d="M7 5 25 3l2 24-18 2Z" />
    <text
      x="17"
      y="21.5"
      transform="rotate(-6 17 16)"
      textAnchor="middle"
      fontSize="14"
      fill="#000"
      stroke="none"
      className={display.className}
    >
      #1
    </text>
  </Art>
);

/** An inking nib: comics made by their own creators. */
const PenNib = (
  <Art>
    <path d="M4 28 9 13 19 5l8 8-8 10Z" />
    <path d="M4 28 15 17" />
    <circle cx="16.5" cy="15.5" r="2" fill="#000" />
  </Art>
);

/** A speech bubble with ض, the letter Arabic is named after. */
const ArabicBubble = (
  <Art>
    <path d="M16 3c8 0 13 4.5 13 10.5S24 24 16 24c-1.2 0-2.3-.1-3.4-.3L6 29l1.3-7.3C4.6 19.8 3 17 3 13.5 3 7.5 8 3 16 3Z" />
    <text
      x="16"
      y="17"
      textAnchor="middle"
      fontSize="14"
      fill="#000"
      stroke="none"
      style={{ fontFamily: "var(--font-display-ar)" }}
    >
      ض
    </text>
  </Art>
);

interface PanelProps {
  index: number;
  count: number;
  /** Coloured in. */
  active: boolean;
  /** Colour the panel is printed in when active. */
  fill: string;
  art: ReactNode;
  label: string;
  /** Shorter label for phones, where four panels share the row. */
  shortLabel?: string;
  onClick: () => void;
  /** Set on the panel that opens the typed filters, instead of a pressed state. */
  expands?: { id: string; open: boolean };
}

const Panel = ({ index, count, active, fill, art, label, shortLabel, onClick, expands }: PanelProps) => {
  const first = index === 0;
  const last = index === count - 1;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={expands ? `More filters: ${label}` : label}
      {...(expands
        ? { "aria-expanded": expands.open, "aria-controls": expands.id }
        : { "aria-pressed": active })}
      className={cn(
        display.className,
        "group relative flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 bg-white py-1.5 text-black",
        "sm:flex-auto sm:flex-row sm:gap-2 sm:px-6 sm:py-2",
        "focus-visible:outline focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-orange-600",
      )}
      style={{
        clipPath: `polygon(${first ? 0 : SLANT}px 0, 100% 0, ${last ? "100%" : `calc(100% - ${SLANT}px)`} 100%, 0 100%)`,
        marginLeft: first ? 0 : GUTTER - SLANT,
      }}
    >
      {/* The colour spreads out from the middle, over the halftone dots */}
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-0 transition-[clip-path] duration-300 ease-out motion-reduce:transition-none",
          fill,
          active ? "[clip-path:circle(100%)]" : "[clip-path:circle(0%)]",
        )}
        style={halftone("rgba(0,0,0,0.22)", 8)}
      />
      {!active && (
        <span
          aria-hidden="true"
          className="absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100 motion-reduce:transition-none"
          style={halftone("rgba(0,0,0,0.14)", 8)}
        />
      )}
      <span className="relative">
        {art}
        {/* A tick too, so the state isn't shown by colour alone */}
        {active && !expands && (
          <span
            aria-hidden="true"
            className="absolute -right-2 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-black text-white"
          >
            <Check className="h-2.5 w-2.5" strokeWidth={5} />
          </span>
        )}
      </span>
      <span className="relative text-sm leading-none tracking-wide sm:text-lg sm:leading-none">
        {shortLabel ? (
          <>
            <span className="sm:hidden">{shortLabel}</span>
            <span className="hidden sm:inline">{label}</span>
          </>
        ) : (
          label
        )}
      </span>
    </button>
  );
};

type Toggle = { active: boolean; onChange: (active: boolean) => void };

interface Props {
  beginnerFriendly: Toggle;
  indie: Toggle;
  arabic: Toggle;
  /** The typed filters (publisher, author, character) this strip opens. */
  more: { panelId: string; open: boolean; count: number; onToggle: () => void };
}

/**
 * Comic filters as a strip of panels with slanted gutters. A panel is an ink
 * drawing until it's picked; then its colour is printed in.
 */
export default function ComicFilterStrip({ beginnerFriendly, indie, arabic, more }: Props) {
  const toggles = [
    { label: "Beginner friendly", shortLabel: "Beginner", art: FirstIssue, fill: "bg-sky-400", ...beginnerFriendly },
    { label: "Indie", art: PenNib, fill: "bg-yellow-300", ...indie },
    { label: "Arabic", art: ArabicBubble, fill: "bg-green-400", ...arabic },
  ];
  const count = toggles.length + 1;

  return (
    <div
      role="group"
      aria-label="Show only"
      className="flex w-full border-4 border-black bg-black shadow-[4px_4px_0_0_#ea580c] sm:w-fit"
    >
      {toggles.map(({ onChange, active, ...panel }, index) => (
        <Panel key={panel.label} index={index} count={count} active={active} onClick={() => onChange(!active)} {...panel} />
      ))}
      <Panel
        index={count - 1}
        count={count}
        active={more.count > 0}
        fill="bg-orange-500"
        label="Publisher, author, character"
        shortLabel="More"
        onClick={more.onToggle}
        expands={{ id: more.panelId, open: more.open }}
        art={
          <span
            className="flex h-6 w-6 items-center justify-center bg-black text-base leading-none text-white sm:h-8 sm:w-8 sm:text-xl sm:leading-none"
            style={{ clipPath: burstPolygon(10) }}
            aria-hidden="true"
          >
            {more.count > 0 ? more.count : more.open ? "–" : "+"}
          </span>
        }
      />
    </div>
  );
}
