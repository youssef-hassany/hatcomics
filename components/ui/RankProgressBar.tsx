"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { TIER_LISTS } from "@/lib/tier-lists";
import { Lock } from "lucide-react";
import { ComicBadge, display } from "@/components/ui/comic";

interface Props {
  points: number;
}

interface TooltipState {
  tierId: number;
  x: number;
  y: number;
}

const RankProgressBar = ({ points }: Props) => {
  const currentTier = [...TIER_LISTS]
    .reverse()
    .find((t) => points >= t.minPoints)!;

  const nextTier =
    TIER_LISTS[TIER_LISTS.findIndex((t) => t.id === currentTier.id) + 1];

  const progressPct = nextTier
    ? Math.min(
        100,
        ((points - currentTier.minPoints) /
          (nextTier.minPoints - currentTier.minPoints)) *
          100,
      )
    : 100;

  const [animatedPct, setAnimatedPct] = useState(0);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const timeout = setTimeout(() => setAnimatedPct(progressPct), 120);
    return () => clearTimeout(timeout);
  }, [progressPct]);

  const isMaxTier = !nextTier;

  const handleMouseEnter = (
    e: React.MouseEvent<HTMLDivElement>,
    tierId: number,
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltip({
      tierId,
      x: rect.left + rect.width / 2,
      y: rect.top,
    });
  };

  const handleMouseLeave = () => setTooltip(null);

  const tooltipTier = tooltip
    ? TIER_LISTS.find((t) => t.id === tooltip.tierId)
    : null;
  const tooltipAchieved = tooltipTier ? points >= tooltipTier.minPoints : false;

  return (
    <div className="w-full space-y-5 scrollbar-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-wider text-zinc-400">
            Rank progress
          </p>
          <div className="flex items-center gap-2">
            <span className={`${display.className} text-2xl leading-none tracking-wide text-yellow-300 sm:text-3xl`}>
              {currentTier.name}
            </span>
            {currentTier.renderBadge("md")}
          </div>
        </div>

        {isMaxTier ? (
          <div className="text-right">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Max rank
            </span>
            <p className="text-base font-bold text-orange-500">
              {points.toLocaleString()} pts
            </p>
          </div>
        ) : (
          <div className="text-right">
            <span className="text-sm text-zinc-400">
              {(nextTier.minPoints - points).toLocaleString()} pts to{" "}
            </span>
            <span className="text-sm font-bold text-zinc-100">
              {nextTier.name}
            </span>
            <p className="mt-0.5 text-base font-bold text-orange-500">
              {points.toLocaleString()} / {nextTier.minPoints.toLocaleString()}
            </p>
          </div>
        )}
      </div>

      {/* ── Main progress track ── */}
      <div className="relative">
        <div
          className="h-4 w-full overflow-hidden border-2 border-black bg-zinc-800 shadow-[3px_3px_0_0_#000]"
          role="progressbar"
          aria-label={isMaxTier ? "Max rank reached" : `Progress to ${nextTier.name}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progressPct)}
        >
          <div
            className="h-full border-r-2 border-black bg-orange-500 transition-[width] duration-700 ease-out motion-reduce:transition-none"
            style={{ width: `${animatedPct}%` }}
          />
        </div>
      </div>

      {/* ── Tier milestone track ── */}
      {/* outer: clips horizontally but NOT vertically, so ping rings aren't cut */}
      <div className="overflow-x-auto overflow-y-visible pb-1">
        <div
          className="relative flex items-start"
          style={{ minWidth: `${TIER_LISTS.length * 52}px` }}
        >
          {/* Connecting line inside the inner div so it matches the full width */}
          <div className="pointer-events-none absolute left-0 right-0 top-6 h-0.5 bg-zinc-700" />

          {TIER_LISTS.map((tier) => {
            const achieved = points >= tier.minPoints;
            const isCurrent = tier.id === currentTier.id;
            const isHovered = tooltip?.tierId === tier.id;

            return (
              <div
                key={tier.id}
                className="flex flex-col items-center gap-1.5 cursor-default relative"
                style={{ flex: 1, minWidth: 52 }}
                onMouseEnter={(e) => handleMouseEnter(e, tier.id)}
                onMouseLeave={handleMouseLeave}
              >
                {/* Extra padding top so ping ring isn't clipped */}
                <div className="pt-1 pb-1">
                  <div
                    className={`
                      relative z-10 flex items-center justify-center w-10 h-10 rounded-full
                      border-2 transition-transform duration-150 motion-reduce:transition-none
                      ${
                        isCurrent
                          ? "border-black bg-yellow-300 scale-110 shadow-[3px_3px_0_0_#ea580c]"
                          : achieved
                            ? "border-zinc-400 bg-zinc-800"
                            : "border-zinc-700 bg-zinc-900"
                      }
                      ${isHovered && !isCurrent ? "scale-105" : ""}
                    `}
                  >
                    {achieved ? (
                      tier.renderBadge("sm")
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-zinc-600" />
                    )}
                  </div>
                </div>

                {/* Tier name + pts */}
                <div
                  className={`text-center transition-all duration-200 ${
                    isHovered || isCurrent
                      ? "opacity-100"
                      : "opacity-0 md:opacity-60"
                  }`}
                >
                  <p
                    className={`text-[11px] font-bold leading-tight whitespace-nowrap ${
                      isCurrent
                        ? "text-yellow-300"
                        : achieved
                          ? "text-zinc-300"
                          : "text-zinc-600"
                    }`}
                  >
                    {tier.name}
                  </p>
                  <p
                    className={`text-[9px] leading-tight ${
                      achieved ? "text-zinc-500" : "text-zinc-700"
                    }`}
                  >
                    {tier.minPoints.toLocaleString()}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Portal tooltip — renders outside any overflow container ── */}
      {mounted &&
        tooltip &&
        tooltipTier &&
        createPortal(
          <div
            className="fixed z-9999 pointer-events-none"
            style={{
              left: tooltip.x,
              top: tooltip.y - 8,
              transform: "translate(-50%, -100%)",
            }}
          >
            <div className="min-w-32.5 border-[3px] border-black bg-white px-3 py-2 text-center text-black shadow-[4px_4px_0_0_#ea580c]">
              <div className="flex items-center justify-center gap-1.5 mb-1">
                {tooltipTier.renderBadge("sm")}
                <span className="text-sm font-bold">
                  {tooltipTier.name}
                </span>
              </div>
              <p className="text-xs leading-snug text-zinc-700">
                {tooltipTier.description}
              </p>
              <p
                className={`mt-1 text-xs font-bold ${
                  tooltipAchieved ? "text-green-700" : "text-zinc-600"
                }`}
              >
                {tooltipAchieved
                  ? "✓ Achieved"
                  : `${tooltipTier.minPoints.toLocaleString()} pts needed`}
              </p>
            </div>
            {/* Arrow */}
            <div className="flex justify-center -mt-px">
              <div className="-mt-[5px] h-2.5 w-2.5 rotate-45 border-b-[3px] border-r-[3px] border-black bg-white" />
            </div>
          </div>,
          document.body,
        )}

      {/* Current tier description */}
      <div className="flex items-center gap-3 border-2 border-dashed border-zinc-700 px-4 py-3">
        <div className="shrink-0">{currentTier.renderBadge("lg")}</div>
        <div>
          <p className="mb-1 text-base font-bold leading-none text-zinc-100">
            {currentTier.name}
          </p>
          <p className="text-sm leading-snug text-zinc-400">
            {currentTier.description}
          </p>
        </div>
        {isMaxTier && (
          <div className="ml-auto shrink-0">
            <ComicBadge tone="yellow">Max!</ComicBadge>
          </div>
        )}
      </div>
    </div>
  );
};

export default RankProgressBar;
