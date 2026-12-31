"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Combine,
  CopyPlus,
  Ellipsis,
  FlipHorizontal2,
  Group,
  LockOpen,
  MessageCircle,
  SlidersHorizontal,
  SquareSplitHorizontal,
  SquareSplitVertical,
  Trash2,
  Type,
  Ungroup,
  ZoomIn,
  type LucideIcon,
} from "lucide-react";
import { boundsOfAll, canSpeak } from "@/lib/studio/creator/elements";
import { boundsOf, clamp, unionRects } from "@/lib/studio/creator/geometry";
import {
  duplicateSelected,
  fitView,
  flipSelected,
  groupSelected,
  halve,
  joinSelected,
  pageOf,
  removeSelected,
  reorderSelected,
  say,
  selectedOf,
  setSide,
  startTyping,
  ungroupSelected,
  updateSelected,
  useCreator,
} from "@/lib/studio/creator/store";
import { isFixed } from "@/lib/studio/creator/transform";
import type { ComicElement, PanelElement, Point } from "@/lib/studio/creator/types";
import { propCategory } from "@/lib/studio/creator/catalog";
import { BarButton } from "./controls";

const HEIGHT = 40;

type Quick = { label: string; Icon: LucideIcon; run: () => void; text?: string };

/** Can it plausibly talk? Trees and cars can't, whatever the data allows. */
const talks = (el: ComicElement) => canSpeak(el) && el.type !== "image" && (el.type !== "drawing" || ["animals", "creatures"].includes(propCategory(el.asset) ?? ""));

function quickFor(items: ComicElement[], roomy: boolean): Quick[] {
  if (items.every((e) => e.locked)) return [{ label: "Unlock", Icon: LockOpen, text: "Unlock", run: () => updateSelected(() => ({ locked: false })) }];
  const one = items.length === 1 ? items[0] : null;
  const remove: Quick = { label: "Delete (Del)", Icon: Trash2, run: removeSelected };
  if (one?.type === "panel")
    return [
      { label: "Split side by side", Icon: SquareSplitHorizontal, run: () => halve(one as PanelElement, "beside") },
      { label: "Split, stacked", Icon: SquareSplitVertical, run: () => halve(one as PanelElement, "stacked") },
      { label: "Zoom to this panel", Icon: ZoomIn, run: () => fitView(one, 40) },
      remove,
    ];
  if (items.some((e) => e.type === "panel")) return [...(items.every((e) => e.type === "panel") ? [{ label: "Join into one panel", Icon: Combine, text: "Join", run: joinSelected }] : []), remove];
  if (items.every(isFixed)) return [remove];
  return [
    ...(one && (one.type === "balloon" || one.type === "text") ? [{ label: "Change the words (Enter)", Icon: Type, text: "Words", run: () => startTyping(one.id) }] : []),
    ...(one && talks(one) ? [{ label: "Add a speech bubble for them", Icon: MessageCircle, text: "Say", run: () => void say(one) }] : []),
    ...(items.length > 1 ? [items.every((e) => e.groupIds.length) ? { label: "Ungroup", Icon: Ungroup, run: ungroupSelected } : { label: "Group (Ctrl G)", Icon: Group, run: groupSelected }] : []),
    { label: "Mirror", Icon: FlipHorizontal2, run: () => flipSelected(0) },
    ...(roomy
      ? [
          { label: "Forward one step (])", Icon: ArrowUp, run: () => reorderSelected("forward") },
          { label: "Back one step ([)", Icon: ArrowDown, run: () => reorderSelected("backward") },
        ]
      : []),
    { label: "Duplicate (Ctrl D)", Icon: CopyPlus, run: duplicateSelected },
    remove,
  ];
}

/** The usual actions, floating by whatever is selected. The rest is behind "More", and on the smallest phones the layers too. */
export default function QuickBar({ onMenu }: { onMenu: (at: Point) => void }) {
  const page = useCreator(pageOf);
  const selection = useCreator((s) => s.selection);
  const view = useCreator((s) => s.view);
  const viewport = useCreator((s) => s.viewport);
  const quiet = useCreator((s) => s.tool !== "select" || !!s.typing || !!s.gesture);
  const editing = useCreator((s) => s.side === "edit");
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const items = useMemo(() => selectedOf(page, selection), [page, selection]);
  const shown = !quiet && items.length > 0;
  useLayoutEffect(() => {
    if (ref.current) setWidth(ref.current.offsetWidth);
  }, [items, shown]);
  if (!shown) return null;

  const tails = items.flatMap((e) => (e.type === "balloon" && e.tail && !e.angle ? [[e.x + e.tail.tip[0], e.y + e.tail.tip[1]] as Point] : []));
  const b = tails.length ? unionRects([boundsOfAll(items), boundsOf(tails)]) : boundsOfAll(items);
  const top = (b.y - view.y) * view.zoom;
  const bottom = top + b.height * view.zoom;
  // Clear of the turning handle, or of a panel's grip.
  const above = top - HEIGHT - (items.some((e) => e.type === "panel" || isFixed(e)) ? 20 : 44);
  const y = above >= 8 ? above : bottom + 18 + HEIGHT < viewport.height ? bottom + 18 : 8;
  const x = clamp((b.x + b.width / 2 - view.x) * view.zoom, width / 2 + 8, Math.max(width / 2 + 8, viewport.width - width / 2 - 8));

  return (
    <div
      ref={ref}
      data-stage-ui
      role="toolbar"
      aria-label="Quick actions"
      className="absolute z-10 flex items-center border-2 border-zinc-700 bg-black px-0.5 shadow-[3px_3px_0_0_#ea580c]"
      style={{ left: x, top: y, height: HEIGHT, transform: "translateX(-50%)", visibility: width ? undefined : "hidden" }}
    >
      {!editing && (
        <BarButton label="Change how it looks" onClick={() => setSide("edit")}>
          <SlidersHorizontal className="h-4 w-4" /> Edit
        </BarButton>
      )}
      {quickFor(items, viewport.width >= 350).map(({ label, Icon, text, run }) => (
        <BarButton key={label} label={label} onClick={run} className="h-8 min-w-8">
          <Icon className="h-4 w-4" /> {text}
        </BarButton>
      ))}
      <BarButton label="More" onClick={() => onMenu([x + width / 2, y + HEIGHT + 4])} className="h-8 min-w-8">
        <Ellipsis className="h-4 w-4" />
      </BarButton>
    </div>
  );
}
