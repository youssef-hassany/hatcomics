"use client";

import { useMemo } from "react";
import { MousePointerClick } from "lucide-react";
import { cn, display } from "@/components/ui/comic";
import { panelsOf } from "@/lib/studio/creator/elements";
import { nameOf } from "@/lib/studio/creator/names";
import { readingOrder } from "@/lib/studio/creator/page-ops";
import { TAP, TOUCH } from "@/lib/studio/creator/screen";
import { edit, pageOf, selectedOf, setDirection, useCreator } from "@/lib/studio/creator/store";
import type { ComicElement, FreedrawElement, LinearElement, PanelElement, ShapeElement } from "@/lib/studio/creator/types";
import { ColorField, Group, Segmented, Switch } from "../controls";
import { Arrange } from "./Arrange";
import { PanelEditor } from "./Panel";
import { CharacterEditor, FigureEditor, MockEditor } from "./People";
import { DrawingEditor, DrawnEditor, EffectEditor, ImageEditor, SceneEditor } from "./Things";
import { BalloonEditor, TextEditor } from "./Words";

const DRAWN = ["rectangle", "ellipse", "diamond", "line", "arrow", "freedraw"];

function One({ el }: { el: ComicElement }) {
  switch (el.type) {
    case "panel":
      return <PanelEditor items={[el]} />;
    case "balloon":
      return <BalloonEditor el={el} />;
    case "text":
      return <TextEditor el={el} />;
    case "character":
      return <CharacterEditor el={el} />;
    case "figure":
      return <FigureEditor el={el} />;
    case "mock":
      return <MockEditor el={el} />;
    case "drawing":
      return <DrawingEditor el={el} />;
    case "image":
      return <ImageEditor el={el} />;
    case "scene":
      return <SceneEditor el={el} />;
    case "effect":
      return <EffectEditor el={el} />;
    default:
      return <DrawnEditor items={[el]} />;
  }
}

const TIPS = [
  [TAP, `picks something. ${TAP} a panel to change its background.`],
  ["Drag the gap", "between two panels to resize both."],
  [`Double-${TAP.toLowerCase()}`, "a bubble to change its words."],
  [TOUCH ? "Press and hold" : "Right-click", "for copy, layers and more."],
];

/** Nothing picked: the page's own settings, and how to begin. */
function Nothing() {
  const page = useCreator(pageOf);
  const direction = useCreator((s) => s.comic?.direction ?? "ltr");
  const guides = useCreator((s) => s.guides);
  return (
    <>
      <Group>
        <p className="flex items-start gap-2 text-sm font-semibold">
          <MousePointerClick className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          Pick something on the page to change it here.
        </p>
        <dl className="mt-3 space-y-1.5 text-sm font-medium text-zinc-700">
          {TIPS.map(([k, v]) => (
            <div key={k}>
              <dt className="inline font-bold text-black">{k}</dt> <dd className="inline">{v}</dd>
            </div>
          ))}
        </dl>
      </Group>
      <Group title="This page">
        <div className="space-y-3">
          <ColorField label="Paper colour" value={page.backgroundColor} onChange={(backgroundColor) => edit((p) => ({ ...p, backgroundColor }), { key: "paper" })} />
          <Switch label="Show blue pencil guides" checked={guides} onChange={(on) => useCreator.setState({ guides: on })} />
        </div>
      </Group>
      <Group title="Reading direction">
        <Segmented
          label="Reading direction"
          value={direction}
          onChange={setDirection}
          options={[
            { value: "ltr", label: "Left to right" },
            { value: "rtl", label: "Right to left" },
          ]}
        />
        <p className="mt-1.5 text-xs font-medium text-zinc-600">Right to left for Arabic and manga. New bubbles and layouts follow it.</p>
      </Group>
    </>
  );
}

/** What can be changed about whatever is selected. */
export default function Inspector() {
  const page = useCreator(pageOf);
  const selection = useCreator((s) => s.selection);
  const rtl = useCreator((s) => s.comic?.direction === "rtl");
  const items = useMemo(() => selectedOf(page, selection), [page, selection]);
  if (!items.length) return <Nothing />;
  const one = items.length === 1 ? items[0] : null;
  const panels = items.filter((e): e is PanelElement => e.type === "panel");
  const title = one
    ? one.type === "panel"
      ? `Panel ${readingOrder(panelsOf(page), rtl).findIndex((p) => p.id === one.id) + 1}`
      : nameOf(one)
    : panels.length === items.length
      ? `${items.length} panels`
      : `${items.length} things`;
  return (
    <>
      <h2 className={cn(display.className, "truncate border-b-2 border-zinc-300 px-4 py-2.5 text-2xl leading-none tracking-wide")}>{title}</h2>
      {one ? <One key={one.id} el={one} /> : panels.length === items.length ? <PanelEditor items={panels} /> : items.every((e) => DRAWN.includes(e.type)) && <DrawnEditor items={items as (ShapeElement | LinearElement | FreedrawElement)[]} />}
      {!panels.length && <Arrange items={items} />}
      {!!panels.length && panels.length < items.length && (
        <Group>
          <p className="text-sm font-medium text-zinc-700">Panels and other things are picked together: you can move, copy or delete them all at once.</p>
        </Group>
      )}
    </>
  );
}
