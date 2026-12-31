"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, Search, X } from "lucide-react";
import { cn } from "@/components/ui/comic";
import { loadArt } from "@/lib/studio/creator/art";
import { BALLOONS } from "@/lib/studio/creator/balloons";
import { PROP_CATEGORIES, searchProps, type PropEntry } from "@/lib/studio/creator/catalog";
import { EFFECTS } from "@/lib/studio/creator/effects";
import { POSES } from "@/lib/studio/creator/figure";
import { TEXT_STYLES } from "@/lib/studio/creator/lettering";
import { buildItem, type LibraryItem } from "@/lib/studio/creator/library";
import { MOCK_ANGLES } from "@/lib/studio/creator/mock";
import { SCENES, TIMES } from "@/lib/studio/creator/scenes";
import { loadStarterArt, PREVIEW, starterFonts, starterPreview, STARTERS, type Starter } from "@/lib/studio/creator/starters";
import { addPhotos, addItem, inArabic, setDrawer, useCreator } from "@/lib/studio/creator/store";
import type { Build, Page, SceneTime } from "@/lib/studio/creator/types";
import { focusRing, PaperButton, Segmented } from "../controls";
import { ElementSketch, PageSketch } from "../Preview";
import { usePhone } from "../useLayout";
import { Grid, SAMPLE, Section, Tile, useAllElements } from "./parts";

const keyOf = (item: LibraryItem) => JSON.stringify(item);

/** Whether sample words come in English or in Arabic. */
const Language = ({ className }: { className?: string }) => (
  <Segmented
    label="Sample words"
    value={useCreator(inArabic) ? "ar" : "en"}
    onChange={(v) => useCreator.setState({ arabic: v === "ar" })}
    options={[
      { value: "en", label: "EN", title: "Words in English" },
      { value: "ar", label: "ع", title: "Words in Arabic" },
    ]}
    className={cn("w-20 shrink-0", className)}
  />
);

const LanguageRow = () => (
  <div className="mb-2.5 flex items-center justify-between gap-3 text-sm font-semibold">
    Sample words
    <Language />
  </div>
);

/** Tile with a drawing of the item itself. */
function ItemTile({ item, label, hint, shape, bare, pad, className }: { item: LibraryItem; label: string; hint?: string; shape?: string; bare?: boolean; pad?: number; className?: string }) {
  return (
    <Tile item={item} label={label} hint={hint} shape={shape} bare={bare} className={className}>
      <ElementSketch id={keyOf(item)} make={() => buildItem(item, SAMPLE, null)} pad={pad} />
    </Tile>
  );
}

// ---------------------------------------------------------------------------
// Ready-made panels
// ---------------------------------------------------------------------------

function StarterTile({ starter, ready }: { starter: Starter; ready: boolean }) {
  const [page, setPage] = useState<Page | null>(null);
  const arabic = useCreator(inArabic);
  const rtl = useCreator((s) => s.comic?.direction === "rtl");
  useEffect(() => {
    if (!ready) return;
    let live = true;
    void starterFonts(starter, arabic).then(() => live && setPage(starterPreview(starter, rtl, arabic)));
    return () => {
      live = false;
    };
  }, [ready, starter, rtl, arabic]);
  return (
    <Tile item={{ kind: "starter", id: starter.id }} label={starter.label} hint={starter.hint}>
      {page && <PageSketch page={page} crop={PREVIEW} />}
    </Tile>
  );
}

export function StartersDrawer() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    void loadStarterArt().then(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, []);
  return (
    <Section note="Each one fills a panel with a background, people and bubbles. Then change the words, faces and colours.">
      <LanguageRow />
      <Grid cols={2}>
        {STARTERS.map((s) => (
          <StarterTile key={s.id} starter={s} ready={ready} />
        ))}
      </Grid>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// Bubbles and sounds
// ---------------------------------------------------------------------------

export function BubblesDrawer() {
  const arabic = useCreator(inArabic);
  return (
    <Section note="The tail points at whoever is selected, or at the next person in the panel who hasn't spoken. Drag its yellow dot to point it somewhere else.">
      <LanguageRow />
      <Grid cols={2}>
        {BALLOONS.map((b) => (
          <ItemTile key={b.id} item={{ kind: "balloon", id: b.id, text: arabic ? b.arabic : undefined }} label={b.label} hint={b.hint} pad={10} className={b.id === "scary" ? "bg-zinc-200" : undefined} />
        ))}
      </Grid>
    </Section>
  );
}

export function SoundsDrawer() {
  const arabic = useCreator(inArabic);
  const [own, setOwn] = useState("");
  const styles = TEXT_STYLES.filter((s) => s.id !== "plain");
  return (
    <>
      <Section>
        <div className="flex gap-2">
          <input
            value={own}
            onChange={(e) => setOwn(e.target.value.slice(0, 40))}
            placeholder={arabic ? "كلمتك هنا" : "Your own word"}
            aria-label="Your own word"
            dir="auto"
            className="min-w-0 flex-1 border-2 border-black bg-white px-2.5 py-1.5 text-base font-semibold text-black placeholder-zinc-500 focus:outline-none focus:ring-[3px] focus:ring-orange-500"
          />
          <Language />
        </div>
      </Section>
      <Section>
        <Grid cols={2}>
          {styles.flatMap((s) => {
            const words = own.trim() ? [own.trim()] : arabic ? s.arabic : s.words.slice(0, 2);
            return words.map((text) => <ItemTile key={`${s.id}:${text}`} item={{ kind: "sound", style: s.id, text }} label={s.label} shape="aspect-[3/2]" pad={8} />);
          })}
        </Grid>
        <PaperButton className="mt-3 w-full" onClick={() => void addItem({ kind: "sound", style: "plain", text: own.trim() || (arabic ? "اكتب هنا" : "Your text") })}>
          Add plain text
        </PaperButton>
      </Section>
    </>
  );
}

// ---------------------------------------------------------------------------
// Backgrounds, props, effects
// ---------------------------------------------------------------------------

export function ScenesDrawer() {
  const [time, setTime] = useState<SceneTime>("day");
  return (
    <Section note="Fills the panel, behind everything else. Shuffle it afterwards for a different street or skyline.">
      <Segmented label="Time of day" value={time} onChange={setTime} options={TIMES.map((t) => ({ value: t.id, label: t.label }))} className="mb-3" />
      <Grid cols={2}>
        {SCENES.map((s, i) => {
          const item: LibraryItem = { kind: "scene", id: s.id, time };
          return (
            <Tile key={s.id} item={item} label={s.label} hint={s.hint}>
              <ElementSketch
                id={keyOf(item)}
                pad={0}
                make={() => {
                  const el = buildItem(item, SAMPLE, null);
                  return el && { ...el, width: 520, height: 390, seed: 11 + i, strokeWidth: 3 };
                }}
              />
            </Tile>
          );
        })}
      </Grid>
    </Section>
  );
}

const PropTile = ({ entry: [id, label, keys] }: { entry: PropEntry }) => <ItemTile item={{ kind: "prop", id }} label={label} hint={keys} shape="aspect-square" bare pad={6} />;

export function PropsDrawer() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(PROP_CATEGORIES[0].id);
  const found = useMemo(() => (query.trim() ? searchProps(query) : null), [query]);
  const category = PROP_CATEGORIES.find((c) => c.id === open)!;
  const list = found ?? category.items;
  useEffect(() => {
    if (!found) void loadArt(`props-${open}`);
  }, [open, found]);
  return (
    <>
      <Section>
        <label className="relative block">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-600" aria-hidden="true" />
          <span className="sr-only">Search drawings</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${PROP_CATEGORIES.reduce((n, c) => n + c.items.length, 0)} drawings`}
            className="w-full border-2 border-black bg-white py-1.5 pl-8 pr-8 text-base font-semibold text-black placeholder-zinc-500 focus:outline-none focus:ring-[3px] focus:ring-orange-500"
          />
          {query && (
            <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className={cn("absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer p-1", focusRing)}>
              <X className="h-4 w-4" />
            </button>
          )}
        </label>
        {!found && (
          <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label="Kind of drawing">
            {PROP_CATEGORIES.map((c) => (
              <PaperButton key={c.id} active={c.id === open} onClick={() => setOpen(c.id)} className="min-h-7 px-2 text-xs">
                {c.label}
              </PaperButton>
            ))}
          </div>
        )}
      </Section>
      <Section>
        {list.length ? (
          <Grid cols={4}>
            {list.slice(0, 120).map((entry) => (
              <PropTile key={entry[0]} entry={entry} />
            ))}
          </Grid>
        ) : (
          <p className="text-sm font-medium text-zinc-700">Nothing called “{query}”. Try a simpler word, like “car” or “tree”.</p>
        )}
      </Section>
    </>
  );
}

const DARK_TILES = ["snow"];

export function EffectsDrawer() {
  return (
    <Section note="Focus and speed lines aim at a point: drag the yellow cross on the page to move it.">
      <Grid cols={2}>
        {EFFECTS.filter((e) => e.id !== "grid").map((e) => {
          const item: LibraryItem = { kind: "effect", id: e.id };
          return (
            <Tile key={e.id} item={item} label={e.label} hint={e.hint} className={DARK_TILES.includes(e.id) ? "[&>span:first-child]:bg-sky-800" : undefined}>
              <ElementSketch
                id={e.id}
                pad={e.cover ? 0 : 10}
                make={() => {
                  const el = buildItem(item, SAMPLE, null);
                  return el && (e.cover ? { ...el, width: 520, height: 390, seed: 5 } : { ...el, seed: 5 });
                }}
              />
            </Tile>
          );
        })}
      </Grid>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// Photos
// ---------------------------------------------------------------------------

export function PhotosDrawer() {
  const input = useRef<HTMLInputElement>(null);
  const phone = usePhone();
  const elements = useAllElements();
  const photos = [...new Map(elements.flatMap((e) => (e.type === "image" ? [[e.fileId, e] as const] : []))).values()];
  return (
    <>
      <Section note="Turn a photo of your street, your friend or your own pencil sketch into comic art, or into blue lines to trace over. Photos stay on this device.">
        <button
          type="button"
          onClick={() => input.current?.click()}
          className={cn("flex w-full cursor-pointer flex-col items-center gap-2 border-2 border-dashed border-black bg-white px-3 py-7 text-center font-bold hover:bg-yellow-100", focusRing)}
        >
          <ImagePlus className="h-7 w-7" aria-hidden="true" />
          Choose photos
          <span className="text-sm font-medium text-zinc-700">or drop them on the page</span>
        </button>
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = "";
            void addPhotos(files);
            if (phone) setDrawer(null);
          }}
        />
      </Section>
      {photos.length > 0 && (
        <Section title="In this comic">
          <Grid cols={3}>
            {photos.map((p) => (
              <Tile key={p.fileId} item={{ kind: "image", fileId: p.fileId, width: p.width, height: p.height }} label="Add this photo again" bare shape="aspect-square">
                <ElementSketch id={p.fileId} make={() => ({ ...p, angle: 0, opacity: 100 })} pad={4} />
              </Tile>
            ))}
          </Grid>
        </Section>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Mock-ups to draw over
// ---------------------------------------------------------------------------

const BUILDS: { value: Build; label: string }[] = [
  { value: "man", label: "Man" },
  { value: "woman", label: "Woman" },
  { value: "child", label: "Child" },
];

export function MocksDrawer() {
  const [build, setBuild] = useState<Build>("man");
  return (
    <>
      <Section note="Blue pencil guides for drawing your own characters. Ink over them: they don't appear in the finished comic.">
        <Segmented label="Build" value={build} onChange={setBuild} options={BUILDS} />
      </Section>
      <Section title="Heads" note="Turn a head to any angle after adding it.">
        <Grid cols={3}>
          {MOCK_ANGLES.map((a) => (
            <ItemTile key={a.label} item={{ kind: "mock", build, yaw: a.yaw, pitch: a.pitch }} label={a.label} shape="aspect-[5/6]" />
          ))}
        </Grid>
      </Section>
      <Section title="Bodies" note="Drag the yellow joints to change the pose.">
        <Grid cols={3}>
          {POSES.map((p) => (
            <ItemTile key={p.id} item={{ kind: "figure", pose: p.id, build, outfit: "mannequin", guide: true }} label={p.label} shape="aspect-[5/6]" />
          ))}
        </Grid>
      </Section>
      <Section title="Perspective" note="Lines that meet at one point, for streets and rooms.">
        <Grid cols={2}>
          <Tile item={{ kind: "effect", id: "grid" }} label="Perspective grid">
            <ElementSketch
              id="grid"
              pad={0}
              make={() => {
                const el = buildItem({ kind: "effect", id: "grid" }, SAMPLE, null);
                return el && { ...el, width: 520, height: 390 };
              }}
            />
          </Tile>
        </Grid>
      </Section>
    </>
  );
}
