"use client";

import { useRef, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  Brush,
  ChevronDown,
  ChevronUp,
  Circle,
  Diamond,
  Eraser,
  FlipHorizontal2,
  Hand,
  MousePointer2,
  PaintBucket,
  Plus,
  Scissors,
  Shapes,
  Slash,
  Square,
  SquareDashed,
  Type,
  WandSparkles,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/components/ui/comic";
import { isNone, NONE, QUICK } from "@/lib/studio/creator/colors";
import { BRUSHES, brushOf, outlinePath, strokeOutline } from "@/lib/studio/creator/ink";
import { paintInk } from "@/lib/studio/creator/render";
import { TAP } from "@/lib/studio/creator/screen";
import { setEraser, setInk, setShape, setTool, useCreator, type ToolId } from "@/lib/studio/creator/store";
import type { BrushId, Point } from "@/lib/studio/creator/types";
import { useDismiss } from "./controls";
import { Sketch } from "./Preview";
import { usePhone } from "./useLayout";

type Tool = { id: ToolId; label: string; key: string; Icon: LucideIcon; hint?: string };

const TOOLS: Tool[] = [
  { id: "select", label: "Select", key: "V", Icon: MousePointer2 },
  { id: "draw", label: "Draw", key: "D", Icon: Brush },
  { id: "erase", label: "Eraser", key: "E", Icon: Eraser, hint: "Rubs out what you drew" },
  { id: "fill", label: "Paint", key: "B", Icon: PaintBucket, hint: "Click any area to colour it" },
  { id: "text", label: "Text", key: "T", Icon: Type },
];

const SHAPES: Tool[] = [
  { id: "rectangle", label: "Rectangle", key: "R", Icon: Square },
  { id: "ellipse", label: "Circle", key: "O", Icon: Circle },
  { id: "diamond", label: "Diamond", key: "", Icon: Diamond },
  { id: "line", label: "Line", key: "L", Icon: Slash },
  { id: "arrow", label: "Arrow", key: "A", Icon: ArrowUpRight },
];

const PANEL_TOOLS: Tool[] = [
  { id: "panel", label: "New panel", key: "N", Icon: SquareDashed, hint: "Drag a box anywhere on the page" },
  { id: "cut", label: "Cut", key: "C", Icon: Scissors, hint: "Draw a line across a panel to divide it" },
  { id: "hand", label: "Move", key: "H", Icon: Hand, hint: "Move around the page. Or hold Space" },
];

/** `folded` is for the tool in use when its settings are put away: another click brings them back. */
function ToolButton({ tool, active, folded, onClick, className }: { tool: Tool; active: boolean; folded?: boolean; onClick: () => void; className?: string }) {
  const about = folded ? "Click again for its settings" : tool.hint;
  return (
    <button
      type="button"
      aria-pressed={active}
      title={`${tool.label}${tool.key ? ` (${tool.key})` : ""}${about ? `. ${about}` : ""}`}
      onClick={onClick}
      className={cn(
        "relative flex h-12 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-bold leading-none transition-colors motion-reduce:transition-none @xl:min-w-14 @xl:flex-none",
        "focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-2 focus-visible:outline-yellow-300",
        active ? "bg-orange-600 text-white" : "text-zinc-300 hover:bg-zinc-800 hover:text-white",
        className
      )}
    >
      {folded && <ChevronUp className="absolute inset-x-0 -top-0.5 mx-auto h-3 w-3" strokeWidth={3} aria-hidden="true" />}
      <tool.Icon className="h-5 w-5" aria-hidden="true" />
      <span className="@max-xl:sr-only">{tool.label}</span>
    </button>
  );
}

// ---------------------------------------------------------------------------
// What each tool can be set to
// ---------------------------------------------------------------------------

const box = "max-w-full border-2 border-zinc-700 bg-black p-2.5 text-zinc-100 shadow-[4px_4px_0_0_#ea580c]";

/** A row that slides sideways where it doesn't fit, with room for the frame around the picked colour. */
const slides = "-mx-0.5 overflow-x-auto p-0.5 [scrollbar-width:none]";

/** Colour dots on black, with any other colour behind the plus. */
function Dots({ label, value, onChange, none }: { label: string; value: string; onChange: (c: string) => void; none?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const known = (none && isNone(value)) || QUICK.includes(value);
  const ring = (on: boolean) => cn("h-6 w-6 shrink-0 cursor-pointer border-2", on ? "border-orange-500 outline outline-2 outline-orange-500" : "border-zinc-600 hover:border-zinc-200", "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-yellow-300");
  return (
    <div role="group" aria-label={label} className="flex items-center gap-1.5">
      {none && (
        <button type="button" aria-label="No colour" title="No colour" aria-pressed={isNone(value)} onClick={() => onChange(NONE)} className={cn(ring(isNone(value)), "relative bg-white")}>
          <Slash className="absolute inset-0 m-auto h-4 w-4 text-red-600" aria-hidden="true" />
        </button>
      )}
      {QUICK.map((c) => (
        <button key={c} type="button" aria-label={c} title={c} aria-pressed={c === value} onClick={() => onChange(c)} className={ring(c === value)} style={{ backgroundColor: c }} />
      ))}
      {/* On phones the colours scroll underneath it. */}
      <button type="button" aria-label="Any colour" title="Any colour" onClick={() => input.current?.click()} className={cn(ring(!known), "sticky right-0 flex items-center justify-center bg-black shadow-[-4px_0_0_2px_#000,4px_0_0_2px_#000]")} style={known ? undefined : { backgroundColor: value }}>
        <Plus className={cn("h-3.5 w-3.5", !known && "mix-blend-difference")} aria-hidden="true" />
      </button>
      <input ref={input} type="color" tabIndex={-1} aria-hidden="true" className="sr-only" value={isNone(value) ? "#ea580c" : value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function Range({ label, value, min, max, step = 1, onChange, className }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; className?: string }) {
  return (
    <label className={cn("flex items-center gap-2 text-xs font-bold text-zinc-300", className)}>
      {label}
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-24 min-w-0 flex-1 cursor-pointer accent-orange-600" />
    </label>
  );
}

function Toggle({ label, hint, Icon, on, onChange }: { label: string; hint: string; Icon: LucideIcon; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      title={hint}
      onClick={() => onChange(!on)}
      className={cn(
        "flex h-8 shrink-0 cursor-pointer items-center gap-1.5 border-2 px-2 text-xs font-bold transition-colors motion-reduce:transition-none focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-yellow-300",
        on ? "border-orange-500 text-orange-400" : "border-zinc-700 text-zinc-300 hover:border-zinc-400"
      )}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" /> {label}
    </button>
  );
}

const WAVE: Point[] = Array.from({ length: 40 }, (_, i) => [i / 39, Math.sin((i / 39) * Math.PI * 2) * -0.5]);

/** A line drawn with the brush itself. */
function BrushSketch({ id, on }: { id: BrushId; on: boolean }) {
  const [draw] = useState(() => (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const brush = brushOf(id);
    const points = WAVE.map(([x, y]): Point => [6 + x * (w - 12), h / 2 + y * h * 0.42]);
    const outline = strokeOutline(points, [], { brush: id, width: id === "shade" ? 2.4 : 3, variability: brush.variability, simulatePressure: true, done: true });
    ctx.globalAlpha = id === "shade" ? 0.5 : 1;
    paintInk(ctx, { brush: id, strokeColor: "#ffffff" }, new Path2D(outlinePath(outline)), (c) => c);
  });
  return <Sketch draw={draw} className={cn("h-7 w-full", on ? "opacity-100" : "opacity-70")} />;
}

function DrawOptions({ phone }: { phone: boolean }) {
  const ink = useCreator((s) => s.ink);
  return (
    <div className={cn(box, "space-y-2.5")}>
      <div className="flex gap-1" role="group" aria-label="Brush">
        {BRUSHES.map((b) => (
          <button
            key={b.id}
            type="button"
            title={b.hint}
            aria-pressed={ink.brush === b.id}
            onClick={() => setInk({ brush: b.id })}
            className={cn("min-w-0 flex-1 cursor-pointer px-1 pb-1 text-center text-[11px] font-bold leading-tight", ink.brush === b.id ? "bg-orange-600 text-white" : "text-zinc-300 hover:bg-zinc-800", "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-yellow-300")}
          >
            <BrushSketch id={b.id} on={ink.brush === b.id} />
            {b.label}
          </button>
        ))}
      </div>
      <div className={slides}>
        <Dots label="Ink colour" value={ink.color} onChange={(color) => setInk({ color })} />
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Range label="Size" value={ink.size} min={1} max={40} step={0.5} onChange={(size) => setInk({ size })} className={phone ? "w-full" : undefined} />
        <Range label="Steady hand" value={ink.steady} min={0} max={1} step={0.05} onChange={(steady) => setInk({ steady })} className={phone ? "w-full" : undefined} />
        <Toggle label="Clean shapes" hint="Rough circles, boxes, lines and arrows come out neat. Or hold still at the end of a line" Icon={WandSparkles} on={ink.tidy} onChange={(tidy) => setInk({ tidy })} />
        <Toggle label="Mirror" hint="Draws both sides at once: good for faces and masks" Icon={FlipHorizontal2} on={ink.mirror} onChange={(mirror) => setInk({ mirror })} />
      </div>
    </div>
  );
}

function ShapeOptions({ tool }: { tool: ToolId }) {
  const shape = useCreator((s) => s.shape);
  const open = tool === "line" || tool === "arrow";
  return (
    <div className={cn(box, "space-y-2")}>
      <div className="flex gap-1">
        {SHAPES.map((t) => (
          <ToolButton key={t.id} tool={t} active={t.id === tool} onClick={() => setTool(t.id)} className="h-11" />
        ))}
      </div>
      <Row label="Line">
        <Dots label="Line colour" value={shape.stroke} onChange={(stroke) => setShape({ stroke })} none={!open} />
      </Row>
      {!open && (
        <Row label="Fill">
          <Dots label="Fill colour" value={shape.fill} onChange={(fill) => setShape({ fill })} none />
        </Row>
      )}
      <div className="flex items-center gap-4">
        <Range label="Width" value={shape.width} min={1} max={24} step={0.5} onChange={(width) => setShape({ width })} />
        <Toggle label="Sketchy" hint="Looks drawn by hand" Icon={Brush} on={shape.rough} onChange={(rough) => setShape({ rough })} />
      </div>
    </div>
  );
}

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className={cn(slides, "flex items-center gap-2 text-xs font-bold text-zinc-300")}>
    <span className="w-8 shrink-0">{label}</span>
    {children}
  </div>
);

function EraserOptions() {
  const eraser = useCreator((s) => s.eraser);
  return (
    <div className={cn(box, "flex flex-wrap items-center gap-x-4 gap-y-2")}>
      <Range label="Size" value={eraser.size} min={6} max={140} onChange={(size) => setEraser({ size })} />
      <Toggle label="Whole lines" hint="One touch removes the whole line" Icon={Eraser} on={eraser.whole} onChange={(whole) => setEraser({ whole })} />
      <p className="text-xs font-medium text-zinc-400">Rubs out lines, shapes and paint. Characters and bubbles are safe.</p>
    </div>
  );
}

function FillOptions() {
  const bucket = useCreator((s) => s.bucket);
  return (
    <div className={cn(box, "space-y-2")}>
      <div className={slides}>
        <Dots label="Paint colour" value={bucket} onChange={(c) => useCreator.setState({ bucket: c })} />
      </div>
      <p className="text-xs font-medium text-zinc-400">{TAP} hair, clothes, a bubble, a panel, or any area closed in by your lines.</p>
    </div>
  );
}

const HINTS: Partial<Record<ToolId, string>> = {
  text: `${TAP} where the words go. ${TAP} a bubble to change what it says.`,
  cut: "Drag a line across a panel, at any angle, to divide it.",
  panel: "Drag a box where the new panel goes.",
};

function Options({ tool, phone }: { tool: ToolId; phone: boolean }) {
  if (tool === "draw") return <DrawOptions phone={phone} />;
  if (tool === "erase") return <EraserOptions />;
  if (tool === "fill") return <FillOptions />;
  if (isShape(tool)) return <ShapeOptions tool={tool} />;
  const hint = HINTS[tool];
  return hint ? <p className={cn(box, "px-3 py-1.5 text-sm font-semibold")}>{hint}</p> : null;
}

const isShape = (id: ToolId) => SHAPES.some((t) => t.id === id);

/** Drawing tools, with the settings of the one in use above them. */
export default function Toolbar() {
  const tool = useCreator((s) => s.tool);
  const busy = useCreator((s) => !!s.gesture && !s.typing);
  const phone = usePhone();
  const ref = useRef<HTMLDivElement>(null);
  const shape = SHAPES.find((t) => t.id === tool);
  // Settings cover part of the page, so they can be put away, for each tool on its own.
  const [away, setAway] = useState<ToolId[]>([]);
  const settingsOf = (id: ToolId) => (isShape(id) ? "rectangle" : id);
  const folded = away.includes(settingsOf(tool));
  const fold = (id: ToolId, on: boolean) => setAway((a) => [...a.filter((t) => t !== settingsOf(id)), ...(on ? [settingsOf(id)] : [])]);
  const has = tool !== "select" && tool !== "hand";
  const hint = tool in HINTS;
  // On phones a tap elsewhere is enough, and picking a tool always shows its settings.
  useDismiss(phone && !folded && has, () => fold(tool, true), ref);
  const pick = (id: ToolId) => {
    if (id === tool) return fold(id, !folded);
    if (phone) fold(id, false);
    setTool(id);
  };
  return (
    <div ref={ref} className="@container relative z-10 shrink-0 border-t-2 border-zinc-800 bg-black">
      {!folded && has && (
        <div className={cn("pointer-events-none absolute inset-x-0 bottom-full flex justify-center px-2 pb-2 transition-opacity motion-reduce:transition-none", busy && "opacity-0")}>
          <div className={cn("relative min-w-0", !busy && "pointer-events-auto")}>
            {!phone && !hint && (
              <button
                type="button"
                aria-label="Hide these settings"
                title="Hide these settings. Click the tool again to get them back"
                onClick={() => fold(tool, true)}
                className="absolute bottom-full right-2 -mb-0.5 flex h-6 cursor-pointer items-center gap-1 border-2 border-b-0 border-zinc-700 bg-black px-1.5 text-[11px] font-bold text-zinc-300 transition-colors hover:text-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-yellow-300 motion-reduce:transition-none"
              >
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" /> Hide
              </button>
            )}
            <Options tool={tool} phone={phone} />
          </div>
        </div>
      )}
      <div role="toolbar" aria-label="Drawing tools" className="mx-auto flex max-w-2xl items-center justify-center px-1 py-0.5">
        {TOOLS.map((t) => (
          <ToolButton key={t.id} tool={t} active={t.id === tool} folded={t.id === tool && folded && has} onClick={() => pick(t.id)} />
        ))}
        <ToolButton tool={shape ?? { id: "rectangle", label: "Shapes", key: "R", Icon: Shapes }} active={!!shape} folded={!!shape && folded} onClick={() => pick(shape?.id ?? "rectangle")} />
        <span className="mx-1 h-8 w-0.5 shrink-0 bg-zinc-800" aria-hidden="true" />
        {PANEL_TOOLS.map((t) => (
          <ToolButton key={t.id} tool={t} active={t.id === tool} folded={t.id === tool && folded && has} onClick={() => pick(t.id)} />
        ))}
      </div>
    </div>
  );
}
