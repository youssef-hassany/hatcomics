"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CaptionBox, Starburst, cn, display } from "@/components/ui/comic";

export type HeroCover = {
  name: string;
  src: string;
  /** Comic page. Covers without one are shown but can't be opened. */
  href?: string;
  rating?: number | null;
  reviews?: number;
};

/**
 * Per position (0 = top of the stack): stacked, fanned, and picked.
 * Tailwind v4 maps these to the separate translate/rotate/scale properties.
 */
const positions = [
  { z: 30, stacked: "translate-x-2 rotate-3", fanned: "-translate-y-4 scale-105", picked: "-translate-y-8 scale-110" },
  // Narrower spread on phones so the side covers stay on screen.
  { z: 20, stacked: "", fanned: "-translate-x-16 sm:-translate-x-24 -rotate-12", picked: "-translate-x-20 sm:-translate-x-28 -translate-y-6 -rotate-3 scale-110" },
  { z: 10, stacked: "-translate-x-2 -rotate-3", fanned: "translate-x-16 sm:translate-x-24 rotate-12", picked: "translate-x-20 sm:translate-x-28 -translate-y-6 rotate-3 scale-110" },
];
const PICKED_Z = 40;
const MS = 400;

/**
 * Hero stack of covers. Fans out on hover (mouse) or tap (touch); then each
 * cover can be picked to bring it forward, show its title, and open it.
 */
const HeroCovers = ({ covers }: { covers: HeroCover[] }) => {
  const [fanned, setFanned] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  // Taps also fire pointerenter, so remember what the last pointer was.
  const lastPointer = useRef<string>("mouse");

  const collapse = () => {
    setFanned(false);
    setPicked(null);
  };
  const pick = (i: number) => {
    setFanned(true);
    setPicked(i);
  };

  const current = picked !== null ? covers[picked] : null;

  return (
    <div
      className="relative flex h-96 cursor-pointer items-center justify-center"
      onPointerEnter={(e) => {
        lastPointer.current = e.pointerType;
        if (e.pointerType === "mouse") setFanned(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") collapse();
      }}
      onPointerDown={(e) => {
        lastPointer.current = e.pointerType;
      }}
      onClick={(e) => {
        // Touch: tapping empty space toggles the fan.
        if (lastPointer.current !== "mouse" && e.target === e.currentTarget) {
          if (fanned) collapse();
          else setFanned(true);
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) collapse();
      }}
    >
      {covers.map((cover, i) => {
        const pos = positions[i];
        const isPicked = picked === i;
        const state = !fanned ? pos.stacked : isPicked ? pos.picked : pos.fanned;
        const dimmed = picked !== null && !isPicked;

        const style = {
          // Rise immediately when picked; drop back only after settling,
          // so a cover never snaps under the others mid-move.
          zIndex: isPicked ? PICKED_Z : pos.z,
          transition: `translate ${MS}ms ease-out, rotate ${MS}ms ease-out, scale ${MS}ms ease-out, filter ${MS}ms ease-out, z-index 0s linear ${isPicked ? 0 : MS}ms`,
        };
        const className = cn(
          "absolute block h-60 w-40 border-[3px] border-zinc-100 bg-zinc-100 shadow-[6px_6px_0_0_#ea580c] motion-reduce:!transition-none",
          "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-yellow-300",
          state,
          dimmed && "brightness-50"
        );
        const image = (
          <Image
            src={cover.src}
            alt=""
            width={160}
            height={240}
            className="pointer-events-none h-full w-full object-cover"
            priority
          />
        );

        if (!cover.href) {
          return (
            <div
              key={cover.src}
              style={style}
              className={className}
              onPointerEnter={(e) => e.pointerType === "mouse" && fanned && pick(i)}
              onClick={() => lastPointer.current !== "mouse" && (fanned ? pick(i) : setFanned(true))}
            >
              {image}
            </div>
          );
        }

        return (
          <Link
            key={cover.src}
            href={cover.href}
            aria-label={`${cover.name}: open its comic page`}
            style={style}
            className={className}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse" && fanned) pick(i);
            }}
            onFocus={() => pick(i)}
            onClick={(e) => {
              // Touch: first tap fans, next tap picks, tapping the picked cover opens it.
              if (lastPointer.current !== "mouse" && (!fanned || !isPicked)) {
                e.preventDefault();
                if (!fanned) setFanned(true);
                else pick(i);
              }
            }}
          >
            {image}
          </Link>
        );
      })}

      <Starburst className="absolute -top-2 right-2 z-50 sm:right-10">
        Free<br />to join!
      </Starburst>

      {/* Caption: a hint, or the picked comic's title with a link. */}
      <div className="absolute -bottom-8 left-1/2 z-50 w-max max-w-[90vw] -translate-x-1/2" aria-live="polite">
        {current ? (
          <CaptionBox tone="yellow" size="sm" className="flex items-center gap-3">
            <span className={`${display.className} text-xl tracking-wide`}>{current.name}</span>
            {current.rating != null && (
              <span className="text-sm font-bold">
                ★ {current.rating.toFixed(1)}
                {current.reviews ? ` · ${current.reviews} review${current.reviews === 1 ? "" : "s"}` : ""}
              </span>
            )}
            {current.href && (
              <Link
                href={current.href}
                className="inline-flex items-center gap-1 text-sm font-bold underline decoration-2 underline-offset-2 focus-visible:outline focus-visible:outline-4 focus-visible:outline-black"
              >
                Open <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
          </CaptionBox>
        ) : (
          <CaptionBox tone="ink" size="sm" className="whitespace-nowrap">
            {fanned ? "Pick a cover" : "Hover or tap the covers"}
          </CaptionBox>
        )}
      </div>
    </div>
  );
};

export default HeroCovers;
