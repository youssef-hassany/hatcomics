"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, Plus, Scissors, Trash2 } from "lucide-react";
import { cn } from "@/components/ui/comic";
import { boundsOf } from "@/lib/studio/creator/geometry";
import { layoutsFor, panelShape } from "@/lib/studio/creator/panels";
import {
  addPage,
  deletePage,
  duplicatePage,
  edit,
  goToPage,
  movePage,
  setDirection,
  setDrawer,
  setLayout,
  setTool,
  useCreator,
} from "@/lib/studio/creator/store";
import type { Point } from "@/lib/studio/creator/types";
import { ColorField, focusRing, PaperButton, Segmented } from "../controls";
import { LayoutIcon } from "../LayoutIcon";
import { PageSketch } from "../Preview";
import { usePhone } from "../useLayout";
import { Grid, Section, Tile, useCalmComic, usePage } from "./parts";

const SHAPES: { id: "box" | "slant" | "cut" | "round" | "burst"; label: string }[] = [
  { id: "box", label: "Box" },
  { id: "slant", label: "Slanted" },
  { id: "cut", label: "Cut corners" },
  { id: "round", label: "Round" },
  { id: "burst", label: "Burst" },
];

export function PanelsDrawer() {
  const page = usePage();
  const rtl = useCreator((s) => s.comic?.direction === "rtl");
  const phone = usePhone();
  const layouts = layoutsFor(page.width, page.height);
  return (
    <>
      <Section title="Page layouts" note="Change it whenever you like: what's in the panels moves along.">
        <Grid cols={page.width > page.height * 1.3 ? 2 : 3}>
          {layouts.map((l) => (
            <Tile
              key={l.id}
              label={l.label}
              shape=""
              onClick={() => {
                setLayout(l);
                if (phone) setDrawer(null);
              }}
            >
              <span className="block w-full" style={{ aspectRatio: `${page.width} / ${page.height}`, maxHeight: 170 }}>
                <LayoutIcon layout={l} width={page.width} height={page.height} rtl={rtl} />
              </span>
            </Tile>
          ))}
        </Grid>
      </Section>
      <Section title="Divide a panel" note="Draw a line across a panel to cut it in two, at any angle. Drag the gap between panels to resize them together.">
        <PaperButton
          className="w-full"
          onClick={() => {
            setTool("cut");
            if (phone) setDrawer(null);
          }}
        >
          <Scissors className="h-4 w-4" aria-hidden="true" /> Cut a panel
        </PaperButton>
      </Section>
      <Section title="Add one panel" note="On top of the others, for close-ups and details.">
        <Grid cols={3}>
          {SHAPES.map((s) => {
            const pts: Point[] = panelShape(s.id, { x: 6, y: 6, width: 88, height: 63 });
            const b = boundsOf(pts);
            return (
              <Tile key={s.id} item={{ kind: "panel", shape: s.id }} label={s.label}>
                <svg viewBox="0 0 100 75" className="h-full w-full p-1.5" aria-hidden="true">
                  <polygon points={pts.map(([x, y]) => `${x - b.x + 6},${y - b.y + 6}`).join(" ")} fill="#fff" stroke="#111" strokeWidth={3.5} />
                </svg>
              </Tile>
            );
          })}
        </Grid>
      </Section>
    </>
  );
}

export function PagesDrawer() {
  const comic = useCalmComic();
  const pageId = useCreator((s) => s.pageId);
  const page = usePage();
  const rtl = comic?.direction === "rtl";
  const [picking, setPicking] = useState(false);
  const phone = usePhone();
  if (!comic) return null;
  const at = comic.pages.findIndex((p) => p.id === pageId);
  return (
    <>
      <Section>
        <PaperButton className="w-full" aria-expanded={picking} active={picking} onClick={() => setPicking((p) => !p)}>
          <Plus className="h-4 w-4" aria-hidden="true" /> Add a page after this one
        </PaperButton>
        {picking && (
          <div className="mt-2.5 grid grid-cols-4 gap-1.5 @lg:grid-cols-8">
            {[null, ...layoutsFor(page.width, page.height)].map((l) => (
              <button
                key={l?.id ?? "blank"}
                type="button"
                title={l?.label ?? "No panels"}
                aria-label={l?.label ?? "No panels"}
                onClick={() => {
                  addPage(l);
                  setPicking(false);
                  if (phone) setDrawer(null);
                }}
                className={cn("group cursor-pointer border-2 border-black bg-white hover:bg-yellow-200", focusRing)}
                style={{ aspectRatio: `${page.width} / ${page.height}` }}
              >
                {l ? <LayoutIcon layout={l} width={page.width} height={page.height} rtl={rtl} /> : <span className="text-xs font-bold">Blank</span>}
              </button>
            ))}
          </div>
        )}
      </Section>
      <Section>
        <ol className="grid grid-cols-2 gap-3 @lg:grid-cols-4">
          {comic.pages.map((p, i) => (
            <li key={p.id} className="min-w-0">
              <button
                type="button"
                aria-current={p.id === pageId ? "page" : undefined}
                aria-label={`Page ${i + 1}`}
                onClick={() => goToPage(p.id)}
                className={cn("block w-full cursor-pointer border-2 border-black bg-white", p.id === pageId ? "outline outline-4 outline-orange-500" : "hover:outline hover:outline-4 hover:outline-yellow-300", focusRing)}
                style={{ aspectRatio: `${p.width} / ${p.height}` }}
              >
                <PageSketch page={p} />
              </button>
              <div className="mt-1.5 flex h-7 items-center justify-between text-sm font-bold">
                <span aria-hidden="true">{i + 1}</span>
                {p.id === pageId && (
                  <span className="flex">
                    <SmallAction label="Move earlier" disabled={i === 0} onClick={() => movePage(p.id, -1)}>
                      <ArrowUp className="h-4 w-4" />
                    </SmallAction>
                    <SmallAction label="Move later" disabled={i === comic.pages.length - 1} onClick={() => movePage(p.id, 1)}>
                      <ArrowDown className="h-4 w-4" />
                    </SmallAction>
                    <SmallAction label="Duplicate page" onClick={() => duplicatePage(p.id)}>
                      <Copy className="h-4 w-4" />
                    </SmallAction>
                    <SmallAction label="Delete page" onClick={() => deletePage(p.id)}>
                      <Trash2 className="h-4 w-4" />
                    </SmallAction>
                  </span>
                )}
              </div>
            </li>
          ))}
        </ol>
      </Section>
      <Section title={`Page ${at + 1}`}>
        <div className="space-y-3">
          <ColorField label="Paper colour" value={page.backgroundColor} onChange={(backgroundColor) => edit((p) => ({ ...p, backgroundColor }), { key: "paper" })} />
          <div>
            <p className="mb-1 text-sm font-semibold">Reading direction, whole comic</p>
            <Segmented
              label="Reading direction"
              value={comic.direction}
              onChange={setDirection}
              options={[
                { value: "ltr", label: "Left to right" },
                { value: "rtl", label: "Right to left" },
              ]}
            />
          </div>
        </div>
      </Section>
    </>
  );
}

const SmallAction = ({ label, children, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) => (
  <button type="button" aria-label={label} title={label} className={cn("cursor-pointer p-1 opacity-60 hover:opacity-100 disabled:pointer-events-none disabled:opacity-20", focusRing)} {...rest}>
    {children}
  </button>
);
