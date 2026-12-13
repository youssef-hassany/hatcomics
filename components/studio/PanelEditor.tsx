"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Expand, RotateCcw, Trash2 } from "lucide-react";
import IconButton from "@/components/ui/IconButton";
import { ComicButton, cn, display } from "@/components/ui/comic";
import { sortPanels, type Box } from "@/lib/studio/panels";

/** Smallest panel you can draw or resize to, as a share of the page. */
const MIN = 0.03;

type Corner = "nw" | "ne" | "sw" | "se";
type Point = { x: number; y: number };
type Drag =
  | { kind: "draw"; start: Point }
  | { kind: "move"; index: number; start: Point; from: Box }
  | { kind: "resize"; index: number; anchor: Point };

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const rectFrom = (a: Point, b: Point): Box => ({
  x: Math.min(a.x, b.x),
  y: Math.min(a.y, b.y),
  w: Math.abs(a.x - b.x),
  h: Math.abs(a.y - b.y),
});

const CORNERS: { corner: Corner; className: string }[] = [
  { corner: "nw", className: "-left-2 -top-2 cursor-nwse-resize" },
  { corner: "ne", className: "-right-2 -top-2 cursor-nesw-resize" },
  { corner: "sw", className: "-left-2 -bottom-2 cursor-nesw-resize" },
  { corner: "se", className: "-right-2 -bottom-2 cursor-nwse-resize" },
];

/** The corner opposite the one being dragged stays put. */
function anchorFor(b: Box, corner: Corner): Point {
  return {
    x: corner.endsWith("w") ? b.x + b.w : b.x,
    y: corner.startsWith("n") ? b.y + b.h : b.y,
  };
}

type Props = {
  src: string;
  page: number;
  /** Panels as the reader currently uses them. */
  initial: Box[];
  rtl: boolean;
  /** This page already has hand-made panels, so "Use detected" can undo them. */
  edited: boolean;
  onSave: (boxes: Box[]) => void;
  onReset: () => void;
  onCancel: () => void;
};

/** Draw, move, resize and delete the panels of one page. */
export default function PanelEditor({ src, page, initial, rtl, edited, onSave, onReset, onCancel }: Props) {
  const [boxes, setBoxes] = useState<Box[]>(initial);
  const [selected, setSelected] = useState<number | null>(null);
  const [drawing, setDrawing] = useState<Box | null>(null);
  const drag = useRef<Drag | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => rootRef.current?.focus(), []);

  // Reading order shown live as numbers, so you can see the result of each change.
  const order = useMemo(() => {
    const sorted = sortPanels(boxes, rtl);
    return boxes.map((b) => sorted.indexOf(b) + 1);
  }, [boxes, rtl]);

  const pointAt = (e: React.PointerEvent): Point => {
    const r = overlayRef.current!.getBoundingClientRect();
    return { x: clamp((e.clientX - r.left) / r.width), y: clamp((e.clientY - r.top) / r.height) };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const p = pointAt(e);
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-index]");
    const index = el ? Number(el.dataset.index) : null;
    const corner = (e.target as HTMLElement).dataset.corner as Corner | undefined;

    if (index !== null && corner) {
      drag.current = { kind: "resize", index, anchor: anchorFor(boxes[index], corner) };
    } else if (index !== null) {
      drag.current = { kind: "move", index, start: p, from: boxes[index] };
    } else {
      drag.current = { kind: "draw", start: p };
    }
    setSelected(index);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = pointAt(e);
    if (d.kind === "draw") {
      setDrawing(rectFrom(d.start, p));
    } else if (d.kind === "move") {
      const x = Math.min(1 - d.from.w, Math.max(0, d.from.x + p.x - d.start.x));
      const y = Math.min(1 - d.from.h, Math.max(0, d.from.y + p.y - d.start.y));
      setBoxes((bs) => bs.map((b, i) => (i === d.index ? { ...b, x, y } : b)));
    } else {
      const r = rectFrom(d.anchor, p);
      if (r.w < MIN || r.h < MIN) return;
      setBoxes((bs) => bs.map((b, i) => (i === d.index ? r : b)));
    }
  };

  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.kind === "draw") {
      if (drawing && drawing.w >= MIN && drawing.h >= MIN) {
        setBoxes((bs) => [...bs, drawing]);
        setSelected(boxes.length);
      }
      setDrawing(null);
    }
  };

  const remove = () => {
    if (selected === null) return;
    setBoxes((bs) => bs.filter((_, i) => i !== selected));
    setSelected(null);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    // Keep keys away from the reader underneath.
    e.stopPropagation();
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      remove();
    } else if (e.key === "Escape") {
      e.preventDefault();
      if (selected !== null) setSelected(null);
      else onCancel();
    }
  };

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      role="region"
      aria-label={`Edit panels on page ${page}`}
      className="absolute inset-0 z-30 flex flex-col bg-[#0b0b0d] outline-none"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b-2 border-zinc-800 bg-black px-3 py-2 text-zinc-100">
        <div className="min-w-0 flex-1">
          <h2 className={`${display.className} text-xl tracking-wide`}>Edit panels · page {page}</h2>
          <p className="text-sm text-zinc-400">
            Drag on the page to draw a panel. Drag a panel to move it, or its corners to resize. Numbers
            show the reading order. No panels = show the whole page.
          </p>
        </div>
        <IconButton label="Delete selected panel (Delete)" text="Delete" onClick={remove} disabled={selected === null}>
          <Trash2 className="h-5 w-5" />
        </IconButton>
        <IconButton
          label="Remove all panels and show the whole page"
          text="Whole page"
          onClick={() => {
            setBoxes([]);
            setSelected(null);
          }}
          disabled={boxes.length === 0}
        >
          <Expand className="h-5 w-5" />
        </IconButton>
        {edited && (
          <IconButton label="Throw away your panels for this page and use the detected ones" text="Use detected" onClick={onReset}>
            <RotateCcw className="h-5 w-5" />
          </IconButton>
        )}
        <ComicButton variant="outline" size="sm" onClick={onCancel}>
          Cancel
        </ComicButton>
        <ComicButton size="sm" shadow="light" onClick={() => onSave(boxes)}>
          Save
        </ComicButton>
      </div>

      <div className="flex flex-1 items-center justify-center overflow-hidden p-4">
        <div className="relative">
          {/* Blob URL from the user's own file; next/image can't optimise it. */}
          <img
            src={src}
            alt={`Page ${page}`}
            draggable={false}
            className="block max-h-[calc(100dvh-8rem)] max-w-full select-none"
          />
          <div
            ref={overlayRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            className="absolute inset-0 cursor-crosshair touch-none"
          >
            {boxes.map((b, i) => (
              <div
                key={i}
                data-index={i}
                className={cn(
                  "absolute cursor-move",
                  i === selected
                    ? "border-4 border-orange-500 bg-orange-500/15"
                    : "border-2 border-yellow-300 bg-yellow-300/10 hover:bg-yellow-300/20"
                )}
                style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }}
              >
                <span
                  className={`${display.className} absolute left-0 top-0 bg-black px-1.5 text-lg leading-6 text-yellow-300`}
                >
                  {order[i]}
                </span>
                {i === selected &&
                  CORNERS.map(({ corner, className }) => (
                    <span
                      key={corner}
                      data-corner={corner}
                      className={cn("absolute h-4 w-4 border-2 border-black bg-white pointer-coarse:h-6 pointer-coarse:w-6", className)}
                    />
                  ))}
              </div>
            ))}
            {drawing && (
              <div
                className="pointer-events-none absolute border-2 border-dashed border-orange-500 bg-orange-500/10"
                style={{
                  left: `${drawing.x * 100}%`,
                  top: `${drawing.y * 100}%`,
                  width: `${drawing.w * 100}%`,
                  height: `${drawing.h * 100}%`,
                }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
