"use client";

import { Combine, Mountain, Scissors, SquareSplitHorizontal, SquareSplitVertical, WandSparkles } from "lucide-react";
import { childrenOf } from "@/lib/studio/creator/elements";
import { lineFor } from "@/lib/studio/creator/make";
import { TOUCH } from "@/lib/studio/creator/screen";
import { currentPage, halve, joinSelected, setDrawer, setTool, updateSelected } from "@/lib/studio/creator/store";
import type { PanelElement, SceneElement } from "@/lib/studio/creator/types";
import { ColorField, Group, PaperButton, Segmented, Slider } from "../controls";
import { SceneEditor } from "./Things";

export function PanelEditor({ items }: { items: PanelElement[] }) {
  const page = currentPage();
  const line = lineFor(page);
  const el = items[0];
  const one = items.length === 1;
  const scene = one ? childrenOf(page, el.id).find((e): e is SceneElement => e.type === "scene" && e.cover) : undefined;
  return (
    <>
      <Group title="Shape">
        <div className="grid grid-cols-2 gap-1.5">
          {one ? (
            <>
              <p className="col-span-2 text-sm font-semibold">Split it in two</p>
              <PaperButton className="whitespace-nowrap px-1" onClick={() => halve(el, "beside")}>
                <SquareSplitHorizontal className="h-4 w-4" aria-hidden="true" /> Side by side
              </PaperButton>
              <PaperButton onClick={() => halve(el, "stacked")}>
                <SquareSplitVertical className="h-4 w-4" aria-hidden="true" /> Stacked
              </PaperButton>
              <PaperButton onClick={() => setTool("cut")} className="col-span-2">
                <Scissors className="h-4 w-4" aria-hidden="true" /> Cut with a line, any angle
              </PaperButton>
            </>
          ) : (
            <PaperButton onClick={joinSelected} className="col-span-2">
              <Combine className="h-4 w-4" aria-hidden="true" /> Join into one panel
            </PaperButton>
          )}
        </div>
        {one && <p className="mt-2 text-xs font-medium text-zinc-600">Drag a corner or an edge to reshape it. {TOUCH ? "To join it with another, press and hold it, then choose “Pick more panels”." : "Hold Shift and click another panel to join the two."}</p>}
      </Group>
      {one && !scene && (
        <Group title="Fill it">
          <div className="space-y-2.5">
            <PaperButton className="w-full" onClick={() => setDrawer("starters")}>
              <WandSparkles className="h-4 w-4" aria-hidden="true" /> A ready-made scene
            </PaperButton>
            <PaperButton className="w-full" onClick={() => setDrawer("scenes")}>
              <Mountain className="h-4 w-4" aria-hidden="true" /> Only a background
            </PaperButton>
          </div>
        </Group>
      )}
      {scene && <SceneEditor el={scene} inPanel />}
      <Group title="Colour and border">
        <div className="space-y-2.5">
          <ColorField label="Panel colour" none value={el.backgroundColor} onChange={(backgroundColor) => updateSelected(() => ({ backgroundColor }), "fill")} />
          <ColorField label="Border" none value={el.strokeColor} onChange={(strokeColor) => updateSelected(() => ({ strokeColor }), "line")} />
          <Slider label="Border width" value={el.strokeWidth / line} min={0} max={6} step={0.1} format={(v) => v.toFixed(1)} onChange={(v) => updateSelected(() => ({ strokeWidth: v * line }), "width")} />
          <Segmented
            label="Border style"
            value={el.strokeStyle}
            onChange={(strokeStyle) => updateSelected(() => ({ strokeStyle }))}
            options={[
              { value: "solid", label: "Solid" },
              { value: "dashed", label: "Dashed" },
              { value: "dotted", label: "Dotted" },
            ]}
          />
        </div>
      </Group>
    </>
  );
}
