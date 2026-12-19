"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** How long one page turn takes. */
export const FLIP_MS = 750;
/** Start anyway if the next page takes this long to appear. */
const WAIT_MS = 1500;

export type FlipRect = { left: number; top: number; width: number; height: number };

type Props = {
  /** Where the old page is drawn, in px inside the positioned parent. */
  rect: FlipRect;
  /** The page edge it turns around: the spine. */
  origin: "left" | "right";
  /** True once the next page is on screen underneath. */
  play: boolean;
  onDone: () => void;
  /** The old page, drawn to fill `rect`. */
  children: ReactNode;
};

/**
 * The page being left, lifting and turning over its spine like paper to show
 * the next page underneath. It darkens as it turns, shows a paper back, and
 * casts a shadow on the page below. Transform and opacity only, so it stays
 * smooth on phones.
 */
export default function PageFlip({ rect, origin, play, onDone, children }: Props) {
  const turnRef = useRef<HTMLDivElement>(null);
  const frontShade = useRef<HTMLDivElement>(null);
  const backShade = useRef<HTMLDivElement>(null);
  const castRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  useEffect(() => {
    const turn = turnRef.current;
    if (!turn || started.current) return;
    const start = () => {
      if (started.current) return;
      started.current = true;
      const timing = { duration: FLIP_MS, easing: "cubic-bezier(0.45, 0.05, 0.35, 1)", fill: "forwards" as const };
      const angle = origin === "left" ? -180 : 180;
      const flip = turn.animate([{ transform: "rotateY(0deg)" }, { transform: `rotateY(${angle}deg)` }], timing);
      // The front darkens while it faces away from the light; the back lightens as it lands.
      frontShade.current?.animate([{ opacity: 0 }, { opacity: 0.55, offset: 0.5 }, { opacity: 0.55 }], timing);
      backShade.current?.animate([{ opacity: 0.6 }, { opacity: 0.6, offset: 0.5 }, { opacity: 0 }], timing);
      castRef.current?.animate([{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], timing);
      flip.onfinish = () => done.current();
    };
    if (play) {
      start();
      return;
    }
    const wait = window.setTimeout(start, WAIT_MS);
    return () => window.clearTimeout(wait);
  }, [play, origin]);

  const spine = origin === "left" ? "left center" : "right center";
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute"
      style={{ ...rect, perspective: `${Math.round(Math.max(rect.width, rect.height) * 2.5)}px` }}
    >
      {/* Shadow the turning page casts on the next one, along the spine. */}
      <div
        ref={castRef}
        className="absolute inset-y-0 w-1/3"
        style={{
          [origin]: 0,
          opacity: 0,
          background: `linear-gradient(to ${origin === "left" ? "right" : "left"}, rgba(0,0,0,0.5), transparent)`,
        }}
      />
      <div ref={turnRef} className="absolute inset-0" style={{ transformOrigin: spine, transformStyle: "preserve-3d" }}>
        <div className="absolute inset-0 overflow-hidden" style={{ backfaceVisibility: "hidden" }}>
          {children}
          <div ref={frontShade} className="absolute inset-0 bg-black" style={{ opacity: 0 }} />
        </div>
        {/* The back of the sheet. */}
        <div
          className="absolute inset-0"
          style={{
            backfaceVisibility: "hidden",
            transform: "rotateY(180deg)",
            background: "linear-gradient(to right, #d9d4ca, #f1ede4 40%, #e6e1d7)",
          }}
        >
          <div ref={backShade} className="absolute inset-0 bg-black" style={{ opacity: 0.6 }} />
        </div>
      </div>
    </div>
  );
}
