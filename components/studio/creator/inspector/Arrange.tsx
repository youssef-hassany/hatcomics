"use client";

import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  FlipHorizontal2,
  FlipVertical2,
  Group as GroupIcon,
  Ungroup,
  type LucideIcon,
} from "lucide-react";
import {
  alignSelected,
  flipSelected,
  groupSelected,
  reorderSelected,
  ungroupSelected,
  updateSelected,
  type Align,
} from "@/lib/studio/creator/store";
import { isFixed } from "@/lib/studio/creator/transform";
import type { ComicElement } from "@/lib/studio/creator/types";
import { cn } from "@/components/ui/comic";
import { focusRing, Group, PaperButton, Slider, Switch } from "../controls";

function Tool({ label, Icon, onClick }: { label: string; Icon: LucideIcon; onClick: () => void }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={cn("flex h-9 cursor-pointer items-center justify-center border-2 border-black bg-white text-black hover:bg-yellow-100", focusRing)}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}

const ALIGNS: { id: Align; label: string; Icon: LucideIcon }[] = [
  { id: "left", label: "Left", Icon: AlignStartVertical },
  { id: "center", label: "Centre", Icon: AlignCenterVertical },
  { id: "right", label: "Right", Icon: AlignEndVertical },
  { id: "top", label: "Top", Icon: AlignStartHorizontal },
  { id: "middle", label: "Middle", Icon: AlignCenterHorizontal },
  { id: "bottom", label: "Bottom", Icon: AlignEndHorizontal },
];

const GUIDES = new Set(["character", "figure", "mock", "drawing", "image", "freedraw", "line", "arrow", "rectangle", "ellipse", "diamond", "effect", "scene"]);

/** Order, position, opacity and the switches everything has. */
export function Arrange({ items }: { items: ComicElement[] }) {
  const one = items.length === 1 ? items[0] : null;
  const fixed = items.every(isFixed);
  const locked = items.every((e) => e.locked);
  const inPanel = items.every((e) => e.frameId);
  const grouped = items.some((e) => e.groupIds.length);
  return (
    <>
      {!fixed && (
        <Group title="Arrange">
          <div className="grid grid-cols-6 gap-1.5">
            <Tool label="To the front" Icon={ArrowUpToLine} onClick={() => reorderSelected("front")} />
            <Tool label="Forward one step" Icon={ArrowUp} onClick={() => reorderSelected("forward")} />
            <Tool label="Back one step" Icon={ArrowDown} onClick={() => reorderSelected("backward")} />
            <Tool label="To the back" Icon={ArrowDownToLine} onClick={() => reorderSelected("back")} />
            <Tool label="Mirror" Icon={FlipHorizontal2} onClick={() => flipSelected(0)} />
            <Tool label="Upside down" Icon={FlipVertical2} onClick={() => flipSelected(1)} />
            {ALIGNS.map((a) => (
              <Tool key={a.id} label={one ? `${a.label} of the ${inPanel ? "panel" : "page"}` : `Line up: ${a.label.toLowerCase()}`} Icon={a.Icon} onClick={() => alignSelected(a.id)} />
            ))}
          </div>
          {(items.length > 1 || grouped) && (
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              {items.length > 1 && (
                <PaperButton onClick={groupSelected}>
                  <GroupIcon className="h-4 w-4" aria-hidden="true" /> Group
                </PaperButton>
              )}
              {grouped && (
                <PaperButton onClick={ungroupSelected}>
                  <Ungroup className="h-4 w-4" aria-hidden="true" /> Ungroup
                </PaperButton>
              )}
            </div>
          )}
        </Group>
      )}
      <Group>
        <div className="space-y-3">
          <Slider label="Opacity" value={items[0].opacity} min={5} max={100} step={5} format={(v) => `${v}%`} onChange={(opacity) => updateSelected(() => ({ opacity }), "opacity")} />
          {inPanel && !fixed && (
            <Switch
              label="Let it stick out of the panel"
              hint="For a fist or a foot that breaks the border."
              checked={items.every((e) => !e.clip)}
              onChange={(on) => updateSelected(() => ({ clip: !on }))}
            />
          )}
          <Switch label="Locked in place" hint="It can’t be moved, changed or rubbed out by accident." checked={locked} onChange={(on) => updateSelected(() => ({ locked: on }))} />
          {items.every((e) => GUIDES.has(e.type)) && (
            <Switch
              label="Blue pencil guide"
              hint="Only for drawing over. It isn’t in the finished comic."
              checked={items.every((e) => e.guide)}
              onChange={(guide) => updateSelected(() => ({ guide }))}
            />
          )}
        </div>
      </Group>
    </>
  );
}
