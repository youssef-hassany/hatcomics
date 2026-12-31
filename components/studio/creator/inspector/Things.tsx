"use client";

import { useState } from "react";
import { ImageUpscale, Shuffle, Trash2 } from "lucide-react";
import { drawingColors } from "@/lib/studio/creator/art";
import { propCategory } from "@/lib/studio/creator/catalog";
import { NONE, SKIN } from "@/lib/studio/creator/colors";
import { effectChoice } from "@/lib/studio/creator/effects";
import { randomInt } from "@/lib/studio/creator/elements";
import { BRUSHES } from "@/lib/studio/creator/ink";
import { lineFor } from "@/lib/studio/creator/make";
import { PHOTO_FILTERS } from "@/lib/studio/creator/photo";
import { SCENES, TIMES } from "@/lib/studio/creator/scenes";
import { currentPage, edit, update, updateSelected } from "@/lib/studio/creator/store";
import type {
  Arrowhead,
  BrushId,
  DrawingElement,
  EffectElement,
  FillStyle,
  FreedrawElement,
  ImageElement,
  LinearElement,
  PanelElement,
  SceneElement,
  ShapeElement,
  StrokeStyle,
} from "@/lib/studio/creator/types";
import { ColorField, Group, PaperButton, Segmented, Slider, Swatch, Switch } from "../controls";
import { Tile } from "../drawers/parts";
import { ElementSketch } from "../Preview";
import { useArtReady } from "../useArt";
import { SayButtons } from "./People";

const LINES: { value: StrokeStyle; label: string }[] = [
  { value: "solid", label: "Solid" },
  { value: "dashed", label: "Dashed" },
  { value: "dotted", label: "Dotted" },
];

/** Line widths are shown in steps of the page's usual line, so 1 is always "normal". */
const useLine = () => lineFor(currentPage());

// ---------------------------------------------------------------------------
// Drawings
// ---------------------------------------------------------------------------

export function DrawingEditor({ el }: { el: DrawingElement }) {
  const category = propCategory(el.asset);
  const ready = useArtReady(`props-${category}`);
  const [open, setOpen] = useState<string | null>(null);
  const colors = ready ? drawingColors(el) : [];
  const chosen = colors.find((c) => c.original === open) ?? null;
  const line = useLine();
  return (
    <>
      {(category === "animals" || category === "creatures") && <SayButtons el={el} />}
      <Group
        title="Colours"
        action={
          Object.keys(el.colors).length > 0 && (
            <PaperButton className="min-h-7 px-2 text-xs" onClick={() => update<DrawingElement>([el.id], () => ({ colors: {} }))}>
              Reset
            </PaperButton>
          )
        }
      >
        <div className="grid grid-cols-6 gap-1.5">
          {colors.map((c) => (
            <Swatch key={c.original} color={c.current} active={c.original === open} label={`Change ${c.original === "skin" ? "the skin" : c.current}`} onPick={() => setOpen(c.original === open ? null : c.original)} />
          ))}
        </div>
        {chosen ? (
          <div className="mt-3">
            <ColorField
              key={chosen.original}
              label="Change it to"
              value={chosen.current}
              choices={chosen.original === "skin" ? SKIN : undefined}
              onChange={(c) => update<DrawingElement>([el.id], (e) => ({ colors: { ...e.colors, [chosen.original]: c } }), `color-${chosen.original}`)}
              startOpen
            />
          </div>
        ) : (
          <p className="mt-2 text-xs font-medium text-zinc-600">Pick a colour above to change it, or use the paint bucket on the page.</p>
        )}
      </Group>
      <Group title="Outline">
        <div className="space-y-2.5">
          <ColorField label="Colour" none value={el.strokeColor} onChange={(strokeColor) => update<DrawingElement>([el.id], () => ({ strokeColor }), "line")} />
          <Slider label="Width" value={el.strokeWidth / line} min={0} max={4} step={0.1} format={(v) => v.toFixed(1)} onChange={(v) => update<DrawingElement>([el.id], () => ({ strokeWidth: v * line }), "width")} />
        </div>
      </Group>
    </>
  );
}

// ---------------------------------------------------------------------------
// Photos
// ---------------------------------------------------------------------------

export function ImageEditor({ el }: { el: ImageElement }) {
  const fill = () => {
    const page = currentPage();
    const panel = page.elements.find((e): e is PanelElement => e.type === "panel" && e.id === el.frameId);
    const box = panel ?? { x: 0, y: 0, width: page.width, height: page.height };
    const k = Math.max(box.width / el.width, box.height / el.height);
    const width = el.width * k;
    const height = el.height * k;
    update<ImageElement>([el.id], () => ({ angle: 0, width, height, x: box.x + (box.width - width) / 2, y: box.y + (box.height - height) / 2, clip: true }));
  };
  return (
    <>
      <Group title="Turn it into">
        <div className="grid grid-cols-3 gap-1.5 @lg:grid-cols-6">
          {PHOTO_FILTERS.map((f) => (
            <Tile key={f.id} label={f.label} shape="aspect-square" active={el.filter === f.id} onClick={() => update<ImageElement>([el.id], () => ({ filter: f.id, ...(f.id === "trace" ? { guide: true } : el.filter === "trace" ? { guide: false } : {}) }))}>
              <ElementSketch id={`${el.fileId}${f.id}`} pad={2} make={() => ({ ...el, filter: f.id, angle: 0, opacity: 100, guide: false, strokeWidth: 0 })} />
            </Tile>
          ))}
        </div>
        <p className="mt-2 text-xs font-medium text-zinc-600">Lines to trace come out pale blue. Draw over them: they aren&rsquo;t in the finished comic.</p>
      </Group>
      <Group>
        <PaperButton className="w-full" onClick={fill}>
          <ImageUpscale className="h-4 w-4" aria-hidden="true" /> {el.frameId ? "Fill the panel" : "Fill the page"}
        </PaperButton>
      </Group>
    </>
  );
}

// ---------------------------------------------------------------------------
// Backgrounds
// ---------------------------------------------------------------------------

export function SceneEditor({ el, inPanel }: { el: SceneElement; inPanel?: boolean }) {
  const set = (patch: Partial<SceneElement>, key?: string) => update<SceneElement>([el.id], () => patch, key);
  const line = useLine();
  return (
    <Group
      title={inPanel ? "Background" : "Place"}
      action={
        <span className="flex gap-1.5">
          <PaperButton className="min-h-7 px-2 text-xs" onClick={() => set({ seed: randomInt() })}>
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" /> Shuffle
          </PaperButton>
          {inPanel && (
            <PaperButton aria-label="Remove the background" title="Remove the background" className="min-h-7 px-1.5" onClick={() => edit((p) => ({ ...p, elements: p.elements.filter((e) => e.id !== el.id) }))}>
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </PaperButton>
          )}
        </span>
      }
    >
      <div className="space-y-2.5">
        <Segmented label="Time of day" value={el.time} onChange={(time) => set({ time })} options={TIMES.map((t) => ({ value: t.id, label: t.label }))} />
        <div className="grid grid-cols-4 gap-1.5 @lg:grid-cols-8">
          {SCENES.map((s) => (
            <Tile key={s.id} label={s.label} hint={s.hint} bare active={s.id === el.scene} onClick={() => set({ scene: s.id })}>
              <ElementSketch id={`${s.id}${el.time}`} pad={0} make={() => ({ ...el, scene: s.id, x: 0, y: 0, width: 520, height: 390, angle: 0, opacity: 100, strokeWidth: 5, seed: 12 })} />
            </Tile>
          ))}
        </div>
        <Slider label="Line width" value={el.strokeWidth / line} min={0} max={3} step={0.1} format={(v) => v.toFixed(1)} onChange={(v) => set({ strokeWidth: v * line }, "width")} />
      </div>
    </Group>
  );
}

// ---------------------------------------------------------------------------
// Effects
// ---------------------------------------------------------------------------

export function EffectEditor({ el }: { el: EffectElement }) {
  const set = (patch: Partial<EffectElement>, key?: string) => update<EffectElement>([el.id], () => patch, key);
  const choice = effectChoice(el.effect);
  return (
    <Group
      action={
        <PaperButton className="min-h-7 px-2 text-xs" onClick={() => set({ seed: randomInt() })}>
          <Shuffle className="h-3.5 w-3.5" aria-hidden="true" /> Shuffle
        </PaperButton>
      }
      title="Effect"
    >
      <div className="space-y-2.5">
        {choice.aim && <p className="text-sm font-medium text-zinc-700">Drag the yellow cross on the page to aim it.</p>}
        <Slider label="How much" value={el.density} min={0.05} max={1} step={0.05} format={(v) => `${Math.round(v * 100)}%`} onChange={(density) => set({ density }, "density")} />
        <ColorField label="Colour" none value={el.strokeColor} onChange={(strokeColor) => set({ strokeColor }, "line")} />
        <ColorField label="Second colour" none value={el.backgroundColor} onChange={(backgroundColor) => set({ backgroundColor }, "fill")} />
      </div>
    </Group>
  );
}

// ---------------------------------------------------------------------------
// Shapes, lines and brush strokes
// ---------------------------------------------------------------------------

type Drawn = ShapeElement | LinearElement | FreedrawElement;

const FILLS: { value: FillStyle; label: string }[] = [
  { value: "solid", label: "Solid" },
  { value: "hachure", label: "Lines" },
  { value: "cross-hatch", label: "Cross" },
  { value: "dots", label: "Dots" },
];

const HEADS: { value: string; label: string }[] = [
  { value: "none", label: "None" },
  { value: "arrow", label: "Arrow" },
  { value: "triangle", label: "Solid" },
  { value: "dot", label: "Dot" },
];

/** For one drawn thing, or several at once. */
export function DrawnEditor({ items }: { items: Drawn[] }) {
  const el = items[0];
  const set = (patch: Record<string, unknown>, key?: string) => updateSelected(() => patch, key);
  const line = useLine();
  const closed = items.every((e) => e.type === "rectangle" || e.type === "ellipse" || e.type === "diamond" || ((e.type === "line" || e.type === "arrow") && e.polygon));
  const strokes = items.every((e) => e.type === "freedraw");
  const ends = items.every((e) => (e.type === "line" || e.type === "arrow") && !e.polygon);
  return (
    <>
      <Group title={closed ? "Fill and line" : "Line"}>
        <div className="space-y-2.5">
          <ColorField label="Line" none={closed} value={el.strokeColor} onChange={(strokeColor) => set({ strokeColor }, "line")} />
          {closed && <ColorField label="Fill" none value={el.backgroundColor} onChange={(backgroundColor) => set({ backgroundColor }, "fill")} />}
          {closed && el.backgroundColor !== NONE && <Segmented label="Fill style" value={el.fillStyle} options={FILLS} onChange={(fillStyle) => set({ fillStyle })} />}
          <Slider label="Line width" value={el.strokeWidth / line} min={closed ? 0 : 0.2} max={strokes ? 14 : 6} step={0.1} format={(v) => v.toFixed(1)} onChange={(v) => set({ strokeWidth: v * line }, "width")} />
          {!strokes && <Segmented label="Line style" value={el.strokeStyle} options={LINES} onChange={(strokeStyle) => set({ strokeStyle })} />}
        </div>
      </Group>
      {strokes ? (
        <Group title="Brush">
          <Segmented<BrushId> label="Brush" value={(el as FreedrawElement).brush} options={BRUSHES.map((b) => ({ value: b.id, label: b.label, title: b.hint }))} onChange={(brush) => set({ brush, opacity: BRUSHES.find((b) => b.id === brush)!.opacity })} />
        </Group>
      ) : (
        <Group title="Hand-drawn look">
          <div className="space-y-2.5">
            <Segmented
              label="Hand-drawn look"
              value={el.roughness}
              onChange={(roughness) => set({ roughness })}
              options={[
                { value: 0, label: "Clean" },
                { value: 1, label: "Sketchy" },
                { value: 2, label: "Rough" },
              ]}
            />
            {items.every((e) => e.type === "rectangle") && <Switch label="Round corners" checked={!!el.roundness} onChange={(on) => set({ roundness: on ? { type: 3 } : null })} />}
          </div>
        </Group>
      )}
      {ends && (
        <Group title="Ends">
          <div className="space-y-2">
            {(["startArrowhead", "endArrowhead"] as const).map((end) => (
              <div key={end} className="flex items-center gap-2 text-sm font-semibold">
                <span className="w-10 shrink-0">{end === "startArrowhead" ? "Start" : "End"}</span>
                <Segmented
                  label={end === "startArrowhead" ? "Start" : "End"}
                  value={(el as LinearElement)[end] ?? "none"}
                  options={HEADS}
                  onChange={(v) => set({ [end]: v === "none" ? null : (v as Arrowhead) })}
                  className="flex-1"
                />
              </div>
            ))}
          </div>
        </Group>
      )}
    </>
  );
}
