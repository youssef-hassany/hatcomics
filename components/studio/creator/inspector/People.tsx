"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Ban, MessageCircle, Shuffle, Users } from "lucide-react";
import {
  characterBox,
  characterSlots,
  colorOf,
  DEFAULT_COLORS,
  EMPTY_SLOTS,
  EXPRESSIONS,
  expressionParts,
  partChoices,
  randomLook,
  SLOT_LABELS,
} from "@/lib/studio/creator/art";
import { HAIR, SKIN } from "@/lib/studio/creator/colors";
import { applyBuild, applyPose, FIGURE_COLORS, figureSlots, newFigure, POSES } from "@/lib/studio/creator/figure";
import { headFor, looksOf } from "@/lib/studio/creator/make";
import { MOCK_ANGLES } from "@/lib/studio/creator/mock";
import { headRect } from "@/lib/studio/creator/elements";
import { changeParts, say, undo, update, updateCast, useCreator } from "@/lib/studio/creator/store";
import type { Build, CharacterElement, ComicElement, FigureElement, Limb, MockElement } from "@/lib/studio/creator/types";
import { ColorField, Group, PaperButton, Segmented, Slider, Switch } from "../controls";
import { Tile } from "../drawers/parts";
import { ElementSketch } from "../Preview";
import { useArtReady } from "../useArt";

const choicesFor = (slot: string) => (slot === "skin" ? SKIN : slot === "hair" ? HAIR : undefined);

/** Their next bubble, already pointing at them. */
export function SayButtons({ el }: { el: ComicElement }) {
  return (
    <Group>
      <div className="grid grid-cols-3 gap-1.5">
        {(
          [
            ["speech", "Say"],
            ["thought", "Think"],
            ["shout", "Shout"],
          ] as const
        ).map(([kind, label]) => (
          <PaperButton key={kind} onClick={() => void say(el, kind)}>
            <MessageCircle className="h-4 w-4" aria-hidden="true" /> {label}
          </PaperButton>
        ))}
      </div>
    </Group>
  );
}

// ---------------------------------------------------------------------------
// People and portraits
// ---------------------------------------------------------------------------

/** The same person with something swapped, sized for a tile. */
function variant(el: CharacterElement, parts: CharacterElement["parts"]): CharacterElement | null {
  const box = characterBox({ kit: el.kit, parts });
  return box && { ...el, parts, x: 0, y: 0, width: box[2] - box[0], height: box[3] - box[1], angle: 0, opacity: 100, guide: false };
}

/** Tiles for faces show the face, however big the hair. */
const face = (el: ComicElement) => {
  const r = headRect(el, true);
  return r && { x: r.x - r.width * 0.08, y: r.y, width: r.width * 1.16, height: r.height * 1.08 };
};
const ON_FACE = new Set(["face", "beard", "glasses", "eyes", "brows", "mouth", "nose", "freckles"]);

const PEEP_TABS = [
  { slot: "body", label: "Pose" },
  { slot: "hair", label: "Hair" },
  { slot: "face", label: "Face" },
  { slot: "beard", label: "Beard" },
  { slot: "glasses", label: "Glasses" },
];

const HEAD_TABS = [
  { slot: "hair", label: "Hair" },
  { slot: "eyes", label: "Eyes" },
  { slot: "brows", label: "Eyebrows" },
  { slot: "mouth", label: "Mouth" },
  { slot: "nose", label: "Nose" },
  { slot: "beard", label: "Beard" },
  { slot: "glasses", label: "Glasses" },
  { slot: "earrings", label: "Earrings" },
  { slot: "freckles", label: "Freckles" },
  { slot: "head", label: "Head shape" },
  { slot: "top", label: "Clothes" },
];

const GROUPS = [
  { value: "bust", label: "Close up" },
  { value: "standing", label: "Standing" },
  { value: "sitting", label: "Sitting" },
];

export function CharacterEditor({ el }: { el: CharacterElement }) {
  const ready = useArtReady(el.kit === "head" ? "heads" : "people");
  const tabs = el.kit === "peep" ? PEEP_TABS : HEAD_TABS;
  const [picked, setSlot] = useState("body");
  const slot = tabs.some((t) => t.slot === picked) ? picked : tabs[0].slot;
  const choices = ready ? (partChoices(el.kit, slot) ?? []) : [];
  const [framing, setFraming] = useState<string | null>(null);
  const group = framing ?? choices.find((c) => c.id === el.parts.body)?.group ?? "bust";
  const list = slot === "body" ? choices.filter((c) => c.group === group) : choices;
  const comic = useCreator((s) => s.comic);
  /** The same person in other panels, looking different. */
  const copies = useMemo(() => comic?.pages.reduce((n, p) => n + p.elements.filter((e) => e.type === "character" && e.castId === el.castId && looksOf(e) !== looksOf(el)).length, 0) ?? 0, [comic, el]);
  /** Tiles show only the head, except when picking a pose or clothes. */
  const bare = { ...el.parts, ...(el.kit === "peep" ? { body: null } : { top: slot === "top" ? (el.parts.top ?? null) : null }) };
  // Redraw the tiles when anything else about the person changes.
  const look = JSON.stringify([el.parts, el.colors, el.scale]);

  const shuffle = () => {
    const next = randomLook(el.kit);
    if (!next) return;
    const { body, face, eyes, brows, mouth, ...rest } = next.parts;
    void [body, face, eyes, brows, mouth]; // the pose and the feeling stay
    changeParts([el.id], rest, next.colors);
  };

  return (
    <>
      <SayButtons el={el} />
      <Group title="Feeling">
        <div className="grid grid-cols-4 gap-1.5 @lg:grid-cols-8">
          {ready &&
            EXPRESSIONS.map((e) => {
              const parts = expressionParts(el.kit, e);
              const on = Object.entries(parts).every(([k, v]) => el.parts[k] === v);
              return (
                <Tile key={e.id} label={e.label} bare active={on} shape="aspect-square" onClick={() => changeParts([el.id], parts)}>
                  <ElementSketch id={`${e.id}${look}`} pad={2} focus={face} make={() => variant(el, { ...bare, ...(el.kit === "head" ? { top: null } : {}), ...parts })} />
                </Tile>
              );
            })}
        </div>
      </Group>
      <Group
        title="Look"
        action={
          <PaperButton className="min-h-7 px-2 text-xs" onClick={shuffle} disabled={!ready}>
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" /> Surprise me
          </PaperButton>
        }
      >
        <div className="mb-2.5 flex flex-wrap gap-1.5" role="group" aria-label="What to change">
          {tabs.map((t) => (
            <PaperButton key={t.slot} active={t.slot === slot} onClick={() => setSlot(t.slot)} className="min-h-7 px-2 text-xs">
              {t.label}
            </PaperButton>
          ))}
        </div>
        {slot === "body" && <Segmented label="Framing" value={group} onChange={setFraming} options={GROUPS} className="mb-2.5" />}
        <div className="grid grid-cols-4 gap-1.5 @lg:grid-cols-8">
          {EMPTY_SLOTS.includes(slot) && (
            <Tile label="None" bare shape="aspect-square" active={!el.parts[slot]} onClick={() => changeParts([el.id], { [slot]: null })}>
              <span className="flex h-full items-center justify-center">
                <Ban className="h-5 w-5 opacity-50" aria-hidden="true" />
              </span>
            </Tile>
          )}
          {list.map((c) => (
            <Tile
              key={c.id}
              label={/^\d+$/.test(c.label) ? `${tabs.find((t) => t.slot === slot)!.label} ${c.label}` : c.label}
              bare
              active={el.parts[slot] === c.id}
              shape={slot === "body" && group === "standing" ? "aspect-[1/2]" : slot === "body" ? "aspect-[4/5]" : "aspect-square"}
              onClick={() => changeParts([el.id], { [slot]: c.id })}
            >
              <ElementSketch id={`${slot}${c.id}${look}`} pad={ON_FACE.has(slot) ? 2 : 3} focus={ON_FACE.has(slot) ? face : undefined} make={() => variant(el, { ...(slot === "body" ? el.parts : bare), [slot]: c.id })} />
            </Tile>
          ))}
        </div>
      </Group>
      <Group title="Colours">
        <div className="space-y-2">
          {ready &&
            characterSlots(el).map((s) => (
              <ColorField key={s} label={SLOT_LABELS[s] ?? s} value={colorOf(el, s)} choices={choicesFor(s)} onChange={(c) => update<CharacterElement>([el.id], (e) => ({ colors: { ...e.colors, [s]: c } }), `color-${s}`)} />
            ))}
        </div>
      </Group>
      {copies > 0 && (
        <Group title="Same person elsewhere">
          <PaperButton
            className="w-full"
            onClick={() => {
              const n = updateCast(el);
              toast(`Changed in ${n} other ${n === 1 ? "place" : "places"}.`, { action: { label: "Undo", onClick: undo } });
            }}
          >
            <Users className="h-4 w-4" aria-hidden="true" /> Change {copies === 1 ? "the other one" : `the other ${copies}`} to match
          </PaperButton>
          <p className="mt-1.5 text-xs font-medium text-zinc-600">They get this hair and these colours, and keep their own pose and feeling.</p>
        </Group>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Posable figures
// ---------------------------------------------------------------------------

const BUILDS: { value: Build; label: string }[] = [
  { value: "man", label: "Man" },
  { value: "woman", label: "Woman" },
  { value: "child", label: "Child" },
];

const LIMBS: { id: Limb; label: string }[] = [
  { id: "armL", label: "Left arm" },
  { id: "armR", label: "Right arm" },
  { id: "legL", label: "Left leg" },
  { id: "legR", label: "Right leg" },
];

export function FigureEditor({ el }: { el: FigureElement }) {
  const ready = useArtReady("people");
  const set = (patch: Partial<FigureElement>, key?: string) => update<FigureElement>([el.id], () => patch, key);
  const [slot, setSlot] = useState<"face" | "hair">("face");
  const setHead = (patch: Partial<NonNullable<FigureElement["head"]>>) => set({ head: { ...(el.head ?? headFor(el.build)), ...patch } });
  const headTile = (parts: Record<string, string | null>): CharacterElement | null => {
    const all = { ...el.head, ...parts } as Record<string, string | null>;
    const box = characterBox({ kit: "peep", parts: all });
    if (!box) return null;
    return { ...el, type: "character", kit: "peep", parts: all, colors: { ...FIGURE_COLORS, ...el.colors }, castId: "", angle: 0, x: 0, y: 0, width: box[2] - box[0], height: box[3] - box[1], opacity: 100, guide: false } as unknown as CharacterElement;
  };
  const look = JSON.stringify([el.head, el.colors]);
  return (
    <>
      <SayButtons el={el} />
      <Group title="Pose">
        <p className="mb-2 text-sm font-medium text-zinc-700">Drag the yellow joints on the page, or start from one of these.</p>
        <div className="grid grid-cols-4 gap-1.5 @lg:grid-cols-8">
          {POSES.map((p) => (
            <Tile key={p.id} label={p.label} bare shape="aspect-[4/5]" onClick={() => update<FigureElement>([el.id], (e) => applyPose(e, p.id))}>
              <ElementSketch
                id={`${p.id}${el.build}`}
                pad={5}
                make={() => {
                  const f = newFigure(p.id, el.build, 300);
                  return { ...el, ...f, x: 0, y: 0, size: 300, angle: 0, opacity: 100, outfit: "mannequin", head: null, colors: {}, strokeWidth: 5, guide: false, scale: [1, 1] };
                }}
              />
            </Tile>
          ))}
        </div>
      </Group>
      <Group title="Body">
        <div className="space-y-2.5">
          <Segmented label="Build" value={el.build} options={BUILDS} onChange={(build) => update<FigureElement>([el.id], (e) => applyBuild(e, build))} />
          <Segmented<FigureElement["outfit"]>
            label="Outfit"
            value={el.outfit}
            onChange={(outfit) => set({ outfit, head: outfit === "mannequin" ? null : (el.head ?? headFor(el.build)) })}
            options={[
              { value: "clothes", label: "Clothes" },
              { value: "dress", label: "Dress" },
              { value: "hero", label: "Hero" },
              { value: "mannequin", label: "Plain" },
            ]}
          />
          <Segmented<FigureElement["view"]>
            label="Seen from"
            value={el.view}
            onChange={(view) => set({ view })}
            options={[
              { value: "front", label: "From the front" },
              { value: "side", label: "From the side" },
            ]}
          />
          <div>
            <p className="mb-1 text-sm font-semibold">Behind the body</p>
            <div className="grid grid-cols-2 gap-1.5">
              {LIMBS.map((l) => {
                const on = el.behind.includes(l.id);
                return (
                  <PaperButton key={l.id} active={on} onClick={() => set({ behind: on ? el.behind.filter((b) => b !== l.id) : [...el.behind, l.id] })} className="min-h-8 text-xs">
                    {l.label}
                  </PaperButton>
                );
              })}
            </div>
          </div>
        </div>
      </Group>
      {el.head && (
        <Group title="Head">
          <Segmented
            label="What to change"
            value={slot}
            onChange={setSlot}
            options={[
              { value: "face", label: "Feeling" },
              { value: "hair", label: "Hair" },
            ]}
            className="mb-2.5"
          />
          <div className="grid grid-cols-4 gap-1.5 @lg:grid-cols-8">
            {ready &&
              (slot === "face"
                ? EXPRESSIONS.map((e) => (
                    <Tile key={e.id} label={e.label} bare shape="aspect-square" active={el.head!.face === e.face} onClick={() => setHead({ face: e.face })}>
                      <ElementSketch id={`${e.id}${look}`} pad={2} focus={face} make={() => headTile({ face: e.face })} />
                    </Tile>
                  ))
                : (partChoices("peep", "hair") ?? []).map((c) => (
                    <Tile key={c.id} label={c.label} bare shape="aspect-square" active={el.head!.hair === c.id} onClick={() => setHead({ hair: c.id })}>
                      <ElementSketch id={`${c.id}${look}`} pad={3} make={() => headTile({ hair: c.id })} />
                    </Tile>
                  )))}
          </div>
        </Group>
      )}
      <Group title="Colours">
        <div className="space-y-2">
          {figureSlots(el).map((s) => (
            <ColorField key={s} label={s === "wood" ? "Body" : (SLOT_LABELS[s] ?? s)} value={el.colors[s] ?? FIGURE_COLORS[s] ?? DEFAULT_COLORS[s]} choices={choicesFor(s)} onChange={(c) => update<FigureElement>([el.id], (e) => ({ colors: { ...e.colors, [s]: c } }), `color-${s}`)} />
          ))}
        </div>
      </Group>
    </>
  );
}

// ---------------------------------------------------------------------------
// Head mock-ups
// ---------------------------------------------------------------------------

const degrees = (v: number) => `${Math.round(v)}°`;

export function MockEditor({ el }: { el: MockElement }) {
  const set = (patch: Partial<MockElement>, key?: string) => update<MockElement>([el.id], () => patch, key);
  return (
    <>
      <Group title="Turn the head">
        <div className="space-y-3">
          <Slider label="Left and right" value={el.yaw} min={-90} max={90} format={degrees} onChange={(yaw) => set({ yaw }, "yaw")} />
          <Slider label="Down and up" value={el.pitch} min={-45} max={45} format={degrees} onChange={(pitch) => set({ pitch }, "pitch")} />
          <div className="grid grid-cols-4 gap-1.5 @lg:grid-cols-8">
            {MOCK_ANGLES.map((a) => (
              <Tile key={a.label} label={a.label} bare shape="aspect-square" active={a.yaw === el.yaw && a.pitch === el.pitch} onClick={() => set({ yaw: a.yaw, pitch: a.pitch })}>
                <ElementSketch id={`${a.label}${el.build}`} make={() => ({ ...el, ...a, x: 0, y: 0, angle: 0, opacity: 100, strokeWidth: el.width / 70 })} />
              </Tile>
            ))}
          </div>
        </div>
      </Group>
      <Group>
        <div className="space-y-3">
          <Segmented label="Build" value={el.build} options={BUILDS} onChange={(build) => set({ build })} />
          <Switch label="Lines for the brow, nose and middle" checked={el.lines} onChange={(lines) => set({ lines })} />
        </div>
      </Group>
    </>
  );
}
