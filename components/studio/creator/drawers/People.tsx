"use client";

import { useMemo, useState } from "react";
import { Dices } from "lucide-react";
import { CAST, HEAD_CAST, people, randomLook, type Look } from "@/lib/studio/creator/art";
import { POSES } from "@/lib/studio/creator/figure";
import { buildItem, type LibraryItem } from "@/lib/studio/creator/library";
import { looksOf } from "@/lib/studio/creator/make";
import type { Build, CharacterElement, FigureElement } from "@/lib/studio/creator/types";
import { PaperButton, Segmented } from "../controls";
import { ElementSketch } from "../Preview";
import { useArtReady } from "../useArt";
import { Grid, SAMPLE, Section, Tile, useAdd, useAllElements } from "./parts";

type Tab = "people" | "portraits" | "posable";

const LookTile = ({ look, castId, label, bare, shape = "aspect-[4/5]" }: { look: Look; castId?: string; label: string; bare?: boolean; shape?: string }) => {
  const item: LibraryItem = { kind: "character", look, castId };
  return (
    <Tile item={item} label={label} bare={bare} shape={shape}>
      <ElementSketch id={JSON.stringify(look)} make={() => buildItem(item, SAMPLE, null)} pad={4} />
    </Tile>
  );
};

const GROUPS = [
  { id: "bust", title: "Close up", shape: "aspect-[4/5]" },
  { id: "standing", title: "Standing", shape: "aspect-[1/2]" },
  { id: "sitting", title: "Sitting", shape: "aspect-[4/5]" },
] as const;

/** Everyone already in the comic, once for each look. */
function CastRow({ kit }: { kit: "peep" | "head" }) {
  const elements = useAllElements();
  const cast = useMemo(() => {
    const seen = new Map<string, CharacterElement>();
    for (const e of elements) if (e.type === "character" && e.kit === kit && !seen.has(looksOf(e))) seen.set(looksOf(e), e);
    return [...seen.values()];
  }, [elements, kit]);
  if (!cast.length) return null;
  return (
    <Section title="In this comic" note="Add them again: same person, new panel. Then change the face or pose.">
      <Grid cols={3}>
        {cast.map((e, i) => (
          <LookTile key={e.id} castId={e.castId} look={{ name: "", kit: e.kit, parts: e.parts, colors: e.colors }} label={`Person ${i + 1}`} />
        ))}
      </Grid>
    </Section>
  );
}

function PeopleTab() {
  const ready = useArtReady("people");
  const add = useAdd();
  const [who, setWho] = useState<Look>(CAST[0]);
  const [open, setOpen] = useState<(typeof GROUPS)[number]["id"]>("bust");
  const group = GROUPS.find((g) => g.id === open)!;
  const bodies = ready ? Object.entries(people()?.bodies ?? {}).filter(([, b]) => b.group === open) : [];
  const surprise = () => {
    const look = randomLook("peep", open);
    if (look) add({ kind: "character", look });
  };
  return (
    <>
      <CastRow kit="peep" />
      <Section title="Ready to use">
        <Grid cols={3}>
          {CAST.map((l) => (
            <LookTile key={l.name} look={l} label={l.name} />
          ))}
        </Grid>
      </Section>
      <Section
        title="Poses"
        action={
          <PaperButton onClick={surprise} disabled={!ready} className="min-h-7 px-2 text-xs">
            <Dices className="h-4 w-4" aria-hidden="true" /> Random person
          </PaperButton>
        }
      >
        <div className="mb-2.5 flex gap-2">
          <Segmented label="Framing" value={open} onChange={setOpen} options={GROUPS.map((g) => ({ value: g.id, label: g.title }))} className="flex-1" />
        </div>
        <label className="mb-2.5 flex items-center gap-2 text-sm font-semibold">
          Shown as
          <select
            value={who.name}
            onChange={(e) => setWho(CAST.find((c) => c.name === e.target.value) ?? CAST[0])}
            className="min-w-0 flex-1 cursor-pointer border-2 border-black bg-white px-2 py-1 font-semibold text-black focus:outline-none focus:ring-[3px] focus:ring-orange-500 [@media(pointer:coarse)]:text-base"
          >
            {CAST.map((c) => (
              <option key={c.name}>{c.name}</option>
            ))}
          </select>
        </label>
        <Grid cols={3}>
          {bodies.map(([id, b]) => (
            <LookTile key={id} look={{ ...who, parts: { ...who.parts, body: id } }} label={b.label} shape={group.shape} />
          ))}
        </Grid>
      </Section>
    </>
  );
}

function PortraitsTab() {
  const ready = useArtReady("heads");
  const add = useAdd();
  return (
    <>
      <CastRow kit="head" />
      <Section
        title="Portraits"
        note="Big heads for close-ups. Every eye, eyebrow, mouth and hairstyle can be swapped."
        action={
          <PaperButton
            disabled={!ready}
            onClick={() => {
              const look = randomLook("head");
              if (look) add({ kind: "character", look });
            }}
            className="min-h-7 px-2 text-xs"
          >
            <Dices className="h-4 w-4" aria-hidden="true" /> Random
          </PaperButton>
        }
      >
        <Grid cols={2}>
          {HEAD_CAST.map((l) => (
            <LookTile key={l.name} look={l} label={l.name} shape="aspect-[4/5]" />
          ))}
        </Grid>
      </Section>
    </>
  );
}

const OUTFITS: { value: FigureElement["outfit"]; label: string }[] = [
  { value: "clothes", label: "Clothes" },
  { value: "dress", label: "Dress" },
  { value: "hero", label: "Hero" },
];

function PosableTab() {
  useArtReady("people");
  const [build, setBuild] = useState<Build>("woman");
  const [outfit, setOutfit] = useState<FigureElement["outfit"]>("clothes");
  return (
    <>
      <Section note="Pick a pose, then drag the yellow joints: pull a hand and the elbow bends with it.">
        <div className="space-y-2">
          <Segmented
            label="Build"
            value={build}
            onChange={setBuild}
            options={[
              { value: "man", label: "Man" },
              { value: "woman", label: "Woman" },
              { value: "child", label: "Child" },
            ]}
          />
          <Segmented label="Outfit" value={outfit} onChange={setOutfit} options={OUTFITS} />
        </div>
      </Section>
      <Section>
        <Grid cols={3}>
          {POSES.map((p) => {
            const item: LibraryItem = { kind: "figure", pose: p.id, build, outfit };
            return (
              <Tile key={p.id} item={item} label={p.label} shape="aspect-[5/6]">
                <ElementSketch id={JSON.stringify(item)} make={() => buildItem(item, SAMPLE, null)} />
              </Tile>
            );
          })}
        </Grid>
      </Section>
    </>
  );
}

export function PeopleDrawer() {
  const [tab, setTab] = useState<Tab>("people");
  return (
    <>
      <div className="px-3.5 pt-3">
        <Segmented
          label="Kind of character"
          value={tab}
          onChange={setTab}
          options={[
            { value: "people", label: "People" },
            { value: "portraits", label: "Portraits" },
            { value: "posable", label: "Posable" },
          ]}
        />
      </div>
      {tab === "people" ? <PeopleTab /> : tab === "portraits" ? <PortraitsTab /> : <PosableTab />}
    </>
  );
}
