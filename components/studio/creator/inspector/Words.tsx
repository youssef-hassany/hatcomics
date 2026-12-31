"use client";

import { useRef } from "react";
import { AlignCenter, AlignLeft, AlignRight, Bold, UserRound } from "lucide-react";
import { BALLOONS, isSample } from "@/lib/studio/creator/balloons";
import { canSpeak, childrenOf, speakerBinding } from "@/lib/studio/creator/elements";
import { cssFamily, FONTS } from "@/lib/studio/creator/fonts";
import { TEXT_STYLES } from "@/lib/studio/creator/lettering";
import { changeFont, letterFor, letterSize, lineFor, makeText, restyleBalloon, restyleText } from "@/lib/studio/creator/make";
import { currentPage, removeSelected, update } from "@/lib/studio/creator/store";
import type { BalloonElement, FontId, TextAlign, TextEffect, TextElement, Warp } from "@/lib/studio/creator/types";
import { cn } from "@/components/ui/comic";
import { ColorField, focusRing, Group, PaperButton, Segmented, Slider, Switch } from "../controls";
import { SAMPLE, Tile } from "../drawers/parts";
import { ElementSketch } from "../Preview";

type Words = BalloonElement | TextElement;

/** What it says, with a button for bold words. */
function WordsField({ el }: { el: Words }) {
  const box = useRef<HTMLTextAreaElement>(null);
  const write = (text: string) => update<Words>([el.id], () => (el.type === "text" ? { text, originalText: text } : { text }), "text");
  const bold = () => {
    const t = box.current;
    if (!t) return;
    let [from, to] = [t.selectionStart, t.selectionEnd];
    if (from === to) [from, to] = [0, el.text.length];
    const words = el.text.slice(from, to);
    const plain = words.replaceAll("*", "");
    const next = words.includes("*") ? plain : plain.trim() ? `*${plain.trim()}*` : plain;
    write(el.text.slice(0, from) + next + el.text.slice(to));
  };
  return (
    <div className="relative">
      <textarea
        ref={box}
        value={el.text}
        dir="auto"
        rows={Math.min(5, Math.max(2, Math.ceil(el.text.length / 26)))}
        maxLength={2000}
        aria-label="Words"
        onChange={(e) => write(e.target.value)}
        onBlur={() => {
          if (el.type === "text" && !el.text.trim()) removeSelected();
        }}
        className="block w-full resize-y border-2 border-black bg-white px-2.5 py-2 pr-10 text-base font-semibold text-black focus:outline-none focus:ring-[3px] focus:ring-orange-500"
      />
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()} // keep the selected words selected
        onClick={bold}
        aria-label="Make the selected words bold"
        title="Make the selected words bold"
        className={cn("absolute right-1.5 top-1.5 cursor-pointer p-1 opacity-70 hover:opacity-100", focusRing)}
      >
        <Bold className="h-4 w-4" strokeWidth={3} />
      </button>
    </div>
  );
}

function FontField({ el }: { el: Words }) {
  const pick = (id: FontId) =>
    update<Words>(
      [el.id],
      (e) => {
        const font = changeFont(e, id);
        return { ...font, ...letterSize(e, font.fontSize) } as Partial<Words>;
      }
    );
  return (
    <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Font">
      {FONTS.map((f) => (
        <button
          key={f.id}
          type="button"
          aria-pressed={f.id === el.fontFamily}
          onClick={() => pick(f.id)}
          className={cn("h-9 cursor-pointer truncate border-2 border-black px-2 text-black", f.id === el.fontFamily ? "bg-yellow-300" : "bg-white hover:bg-yellow-100", focusRing)}
          style={{ fontFamily: cssFamily(f.id), fontWeight: f.weight[0], fontSize: 15 * Math.min(f.optical, 1.2), textTransform: f.caps ? "uppercase" : undefined }}
        >
          {f.label}
        </button>
      ))}
    </div>
  );
}

function LetterFields({ el }: { el: Words }) {
  const usual = letterFor(currentPage());
  const most = el.type === "text" ? usual * 16 : usual * 5;
  return (
    <div className="space-y-3">
      <Slider
        label="Size"
        // Small sizes need finer steps than big ones.
        value={Math.sqrt(el.fontSize / most)}
        min={Math.sqrt((usual * 0.4) / most)}
        max={1}
        step={0.005}
        format={() => String(Math.round(el.fontSize))}
        onChange={(v) => update<Words>([el.id], (e) => letterSize(e, v * v * most) as Partial<Words>, "size")}
      />
      <div className="flex items-center gap-3">
        <Segmented<TextAlign>
          label="Line up"
          value={el.textAlign}
          onChange={(textAlign) => update<Words>([el.id], () => ({ textAlign }))}
          options={[
            { value: "left", label: <AlignLeft className="h-4 w-4" />, title: "Left" },
            { value: "center", label: <AlignCenter className="h-4 w-4" />, title: "Centre" },
            { value: "right", label: <AlignRight className="h-4 w-4" />, title: "Right" },
          ]}
          className="w-28"
        />
        <Switch label="CAPITALS" checked={el.caps} onChange={(caps) => update<Words>([el.id], () => ({ caps }))} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Bubbles
// ---------------------------------------------------------------------------

export function BalloonEditor({ el }: { el: BalloonElement }) {
  const page = currentPage();
  const line = lineFor(page);
  const set = (patch: Partial<BalloonElement>, key?: string) => update<BalloonElement>([el.id], () => patch, key);
  const people = el.frameId ? childrenOf(page, el.frameId).filter(canSpeak) : [];
  const nextPerson = () => {
    const at = people.findIndex((p) => p.id === el.speaker?.elementId);
    const who = people[(at + 1) % people.length];
    set({ speaker: { elementId: who.id, ...speakerBinding(who) } });
  };
  return (
    <>
      <Group>
        <WordsField el={el} />
        <p className="mt-1.5 text-xs font-medium text-zinc-600">
          Stars make words bold: *like this*. {isSample(el.balloon, el.text) && "Or select the bubble and just type."}
        </p>
      </Group>
      <Group title="Kind of bubble">
        <div className="grid grid-cols-4 gap-1.5 @lg:grid-cols-8">
          {BALLOONS.map((b) => (
            <Tile key={b.id} label={b.label} hint={b.hint} bare active={b.id === el.balloon} onClick={() => update<BalloonElement>([el.id], (e) => restyleBalloon(currentPage(), e, b.id))} shape="aspect-[5/4]">
              <ElementSketch
                id={b.id}
                pad={5}
                make={() => ({
                  ...el,
                  balloon: b.id,
                  text: "",
                  angle: 0,
                  opacity: 100,
                  guide: false,
                  x: 0,
                  y: 0,
                  width: 130,
                  height: 84,
                  seed: 7,
                  strokeWidth: 5,
                  strokeColor: b.look?.strokeColor ?? "#111111",
                  strokeStyle: b.look?.strokeStyle ?? "solid",
                  backgroundColor: b.look?.backgroundColor ?? "#ffffff",
                  tail: b.tail ? { tip: [28, 116], width: 26, bend: 0.2 } : null,
                  speaker: null,
                })}
              />
            </Tile>
          ))}
        </div>
      </Group>
      {el.tail && (
        <Group title="Tail">
          <div className="space-y-3">
            {people.length > (el.speaker ? 1 : 0) && (
              <PaperButton className="w-full" onClick={nextPerson}>
                <UserRound className="h-4 w-4" aria-hidden="true" />
                {el.speaker ? "Point at someone else" : people.length === 1 ? "Point at the person in this panel" : "Point at someone in this panel"}
              </PaperButton>
            )}
            <Slider label="Curve" value={el.tail.bend} min={-1} max={1} step={0.05} format={(v) => `${Math.round(v * 100)}`} onChange={(bend) => set({ tail: { ...el.tail!, bend } }, "bend")} />
            <Slider label="Width" value={el.tail.width / el.fontSize} min={0.4} max={3} step={0.05} format={(v) => v.toFixed(1)} onChange={(v) => set({ tail: { ...el.tail!, width: v * el.fontSize } }, "tail")} />
          </div>
        </Group>
      )}
      <Group title="Lettering">
        <div className="space-y-3.5">
          <FontField el={el} />
          <LetterFields el={el} />
        </div>
      </Group>
      <Group title="Colours and line">
        <div className="space-y-2.5">
          <ColorField label="Bubble" none value={el.backgroundColor} onChange={(backgroundColor) => set({ backgroundColor }, "fill")} />
          <ColorField label="Words" value={el.textColor} onChange={(textColor) => set({ textColor }, "words")} />
          <ColorField label="Outline" none value={el.strokeColor} onChange={(strokeColor) => set({ strokeColor }, "line")} />
          <Slider label="Outline width" value={el.strokeWidth / line} min={0} max={4} step={0.1} format={(v) => v.toFixed(1)} onChange={(v) => set({ strokeWidth: v * line }, "width")} />
        </div>
      </Group>
      <Group>
        <Switch
          label="Fit the bubble to its words"
          hint="Off when you resize it by hand: then the words wrap inside your size."
          checked={el.autoResize}
          onChange={(autoResize) => set({ autoResize })}
        />
      </Group>
    </>
  );
}

// ---------------------------------------------------------------------------
// Sound effects and titles
// ---------------------------------------------------------------------------

const WARPS: { value: Warp; label: string; d: string }[] = [
  { value: "none", label: "Straight", d: "M2 4H26V12H2Z" },
  { value: "rise", label: "Rising", d: "M2 9L26 1V8L2 15Z" },
  { value: "arc", label: "Arched", d: "M2 8Q14 -3 26 8V15Q14 5 2 15Z" },
  { value: "bulge", label: "Big in the middle", d: "M2 6Q14 -3 26 6V10Q14 19 2 10Z" },
  { value: "wave", label: "Wavy", d: "M2 5Q8 -1 14 4T26 4V12Q20 17 14 12T2 13Z" },
  { value: "grow", label: "Getting bigger", d: "M2 6L26 1V15L2 10Z" },
  { value: "shrink", label: "Getting smaller", d: "M2 1L26 6V10L2 15Z" },
];

const NO_EFFECT: TextEffect = { outline: 0, outlineColor: "#111111", halo: 0, haloColor: "#ffffff", depth: 0, depthColor: "#111111", warp: "none", bend: 0.4, gradient: null };

export function TextEditor({ el }: { el: TextElement }) {
  const fx = el.effect ?? NO_EFFECT;
  const setFx = (patch: Partial<TextEffect>, key?: string) =>
    update<TextElement>(
      [el.id],
      (e) => {
        const effect = { ...(e.effect ?? NO_EFFECT), ...patch };
        // Nothing left to draw: back to plain text, which is lighter.
        return { effect: effect.outline || effect.halo || effect.depth || effect.gradient || effect.warp !== "none" ? effect : null };
      },
      key
    );
  const share = (v: number) => (v / el.fontSize) * 100;
  const size = (v: number) => (v * el.fontSize) / 100;
  return (
    <>
      <Group>
        <WordsField el={el} />
      </Group>
      <Group title="Style">
        <div className="grid grid-cols-3 gap-1.5 @lg:grid-cols-6">
          {TEXT_STYLES.map((s) => (
            <Tile key={s.id} label={s.label} bare shape="aspect-[3/2]" onClick={() => update<TextElement>([el.id], (e) => restyleText(e, s.id))}>
              <ElementSketch id={s.id} pad={5} make={() => makeText(SAMPLE, s.id, s.id === "plain" ? "Plain" : s.words[0])} />
            </Tile>
          ))}
        </div>
      </Group>
      <Group title="Bend">
        <div className="grid grid-cols-7 gap-1" role="group" aria-label="Bend the word">
          {WARPS.map((w) => (
            <button
              key={w.value}
              type="button"
              title={w.label}
              aria-label={w.label}
              aria-pressed={fx.warp === w.value}
              onClick={() => setFx({ warp: w.value, bend: fx.bend || 0.45 })}
              className={cn("flex h-8 cursor-pointer items-center justify-center border-2 border-black", fx.warp === w.value ? "bg-yellow-300" : "bg-white hover:bg-yellow-100", focusRing)}
            >
              <svg viewBox="0 0 28 16" className="w-6" aria-hidden="true">
                <path d={w.d} fill="#111" />
              </svg>
            </button>
          ))}
        </div>
        {fx.warp !== "none" && (
          <div className="mt-3">
            <Slider label="How much" value={fx.bend} min={0.05} max={1} step={0.05} format={(v) => `${Math.round(v * 100)}%`} onChange={(bend) => setFx({ bend }, "bend")} />
          </div>
        )}
      </Group>
      <Group title="Colours">
        <div className="space-y-2.5">
          <ColorField label="Letters" value={el.strokeColor} onChange={(strokeColor) => update<TextElement>([el.id], () => ({ strokeColor }), "color")} />
          <ColorField label="Fade to" none value={fx.gradient ?? "transparent"} onChange={(c) => setFx({ gradient: c === "transparent" ? null : c }, "fade")} />
          <ColorField label="Outline" value={fx.outlineColor} onChange={(outlineColor) => setFx({ outlineColor, outline: fx.outline || size(5) }, "outline")} />
          <Slider label="Outline width" value={share(fx.outline)} min={0} max={14} step={0.5} format={(v) => v.toFixed(1)} onChange={(v) => setFx({ outline: size(v) }, "ow")} />
          <ColorField label="Second outline" value={fx.haloColor} onChange={(haloColor) => setFx({ haloColor, halo: fx.halo || size(5) }, "halo")} />
          <Slider label="Second outline width" value={share(fx.halo)} min={0} max={14} step={0.5} format={(v) => v.toFixed(1)} onChange={(v) => setFx({ halo: size(v) }, "hw")} />
          <ColorField label="3D block" value={fx.depthColor} onChange={(depthColor) => setFx({ depthColor, depth: fx.depth || size(8) }, "depth")} />
          <Slider label="3D depth" value={share(fx.depth)} min={0} max={24} step={0.5} format={(v) => v.toFixed(1)} onChange={(v) => setFx({ depth: size(v) }, "dw")} />
        </div>
      </Group>
      <Group title="Lettering">
        <div className="space-y-3.5">
          <FontField el={el} />
          <LetterFields el={el} />
        </div>
      </Group>
    </>
  );
}
