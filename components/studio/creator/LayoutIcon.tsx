"use client";

import { useMemo } from "react";
import { gutterFor, layoutPolygons, panelArea, type Layout } from "@/lib/studio/creator/panels";

/** Drawn small with thick lines: the gutters have to show. */
export function LayoutIcon({ layout, width, height, rtl }: { layout: Layout; width: number; height: number; rtl: boolean }) {
  const polygons = useMemo(() => layoutPolygons(layout, panelArea(width, height), gutterFor(width, height) * 2.2, rtl), [layout, width, height, rtl]);
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full p-1.5" aria-hidden="true">
      <rect width={width} height={height} fill="#fff" stroke="#a1a1aa" strokeWidth={width * 0.012} />
      {polygons.map((p, i) => (
        <polygon key={i} points={p.map((q) => q.map(Math.round).join(",")).join(" ")} fill="#e4e4e7" stroke="#111" strokeWidth={width * 0.022} strokeLinejoin="miter" className="transition-colors group-hover:fill-white motion-reduce:transition-none" />
      ))}
    </svg>
  );
}
